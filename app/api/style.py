"""Expression Style Analysis — analyzes user's writing style from anchors and writings."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.anchor import CognitiveAnchor
from app.models.writing import Writing
from app.services.deepseek import AIProviderError, AIUnavailableError, complete_chat
from app.core.config import settings

router = APIRouter(prefix="/api/style", tags=["style"])


class VocabularyPreference(BaseModel):
    word: str
    frequency: str  # high/medium/low
    category: str  # formal/colloquial/literary/technical


class SentencePattern(BaseModel):
    pattern: str
    description: str
    usage_frequency: str


class RhetoricalDevice(BaseModel):
    device: str
    description: str
    examples: list[str]


class EmotionalSpectrum(BaseModel):
    dominant_emotion: str
    secondary_emotions: list[str]
    emotional_range: str  # wide/moderate/narrow


class EvolutionPoint(BaseModel):
    period: str
    observation: str


class StyleReport(BaseModel):
    vocabulary_preferences: list[VocabularyPreference]
    sentence_patterns: list[SentencePattern]
    rhetorical_devices: list[RhetoricalDevice]
    emotional_spectrum: EmotionalSpectrum
    evolution_timeline: list[EvolutionPoint]
    overall_style_summary: str


@router.get("/analyze", response_model=StyleReport)
async def analyze_style(db: Session = Depends(get_db)) -> StyleReport:
    anchors = db.query(CognitiveAnchor).order_by(CognitiveAnchor.created_at).all()
    writings = db.query(Writing).order_by(Writing.created_at).all()

    # Build a corpus summary for the AI
    corpus_parts: list[str] = []
    for a in anchors:
        corpus_parts.append(f"[锚点] {a.title}: {a.content[:500]}")
    for w in writings:
        corpus_parts.append(f"[写作] {w.title}: {w.content[:500]}")

    corpus = "\n\n".join(corpus_parts) if corpus_parts else "暂无写作内容"

    prompt = f"""你是一位写作风格分析专家。请基于以下用户的全部写作内容，分析其表达风格特质：

用户写作语料：
'''
{corpus}
'''

请从以下5个维度进行分析：

1. **词汇偏好**（vocabulary_preferences）：列出3-5个高频或代表性词汇。
   每个包含：word（词汇）、frequency（频率：high/medium/low）、category（类别：formal/colloquial/literary/technical）

2. **句式结构**（sentence_patterns）：描述2-4种常用句式模式。
   每个包含：pattern（句式名称）、description（描述）、usage_frequency（使用频率：high/medium/low）

3. **修辞手法**（rhetorical_devices）：列出2-3种常用修辞方式。
   每个包含：device（修辞名称）、description（描述）、examples（语料中的例子列表）

4. **情感光谱**（emotional_spectrum）：分析情感倾向。
   包含：dominant_emotion（主导情感）、secondary_emotions（次要情感列表）、emotional_range（情感广度：wide/moderate/narrow）

5. **表达进化**（evolution_timeline）：如果语料足够，分析表达风格的变化。
   每个时间点包含：period（时间段描述）、observation（风格观察）

还需要一个 overall_style_summary（整体风格总结，2-3句话）。

如果语料不足，可以返回合理的默认值。请严格以JSON格式返回，只返回JSON对象，不要有其他文字。"""

    try:
        raw = complete_chat(
            [{"role": "user", "content": prompt}],
            max_tokens=settings.deepseek_max_tokens_chapter,
            temperature=0.6,
        ) or "{}"
    except AIUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except AIProviderError as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc
    raw = raw.strip()
    if raw.startswith("```"):
        raw = raw.split("\n", 1)[-1]
        if raw.endswith("```"):
            raw = raw[:-3]
        raw = raw.strip()

    import json
    try:
        data = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise HTTPException(status_code=502, detail="AI provider returned invalid JSON") from exc
    return StyleReport(
        vocabulary_preferences=data.get("vocabulary_preferences", []),
        sentence_patterns=data.get("sentence_patterns", []),
        rhetorical_devices=data.get("rhetorical_devices", []),
        emotional_spectrum=data.get("emotional_spectrum", {
            "dominant_emotion": "neutral",
            "secondary_emotions": [],
            "emotional_range": "moderate",
        }),
        evolution_timeline=data.get("evolution_timeline", []),
        overall_style_summary=data.get("overall_style_summary", "暂未积累足够的写作数据进行分析。"),
    )
