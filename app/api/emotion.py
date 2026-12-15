"""Deep Emotion Mining — helps users explore unexpressed emotional layers via DeepSeek."""
from __future__ import annotations

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services.deepseek import AIProviderError, AIUnavailableError, complete_chat
from app.core.config import settings

router = APIRouter(prefix="/api/emotion", tags=["emotion"])


class EmotionRequest(BaseModel):
    keywords: str = Field(..., min_length=1, description="Keywords or sentence to explore emotionally")
    anchor_ids: list[str] = Field(default_factory=list)


class Question(BaseModel):
    question: str
    dimension: str  # e.g. memory, value, fear, hope
    guidance: str


class EmotionDimension(BaseModel):
    name: str
    intensity: int  # 1-10
    description: str


class EmotionResponse(BaseModel):
    keywords: str
    guiding_questions: list[Question]
    emotion_dimensions: list[EmotionDimension]


@router.post("/mine", response_model=EmotionResponse)
async def mine_emotion(req: EmotionRequest) -> EmotionResponse:
    prompt = f"""你是一位深层心理感受的引导专家。用户输入了关键词或句子：

「{req.keywords}」

请你完成两项任务：

1. 生成3-5个引导性问题，帮助用户探索与这些关键词相关的未表达的情感层面。
   每个问题需包含：question（问题文本）、dimension（探索维度，如：记忆、价值观、恐惧、希望、遗憾、渴望）、guidance（简短引导说明）。

2. 识别与该关键词相关的3-5个情感维度，评估其强度。
   每个维度包含：name（情感名称）、intensity（1-10的强度分数）、description（简短描述）。

请严格以JSON格式返回，格式如下：
{{"guiding_questions": [{{"question": "...", "dimension": "...", "guidance": "..."}}], "emotion_dimensions": [{{"name": "...", "intensity": 5, "description": "..."}}]}}
只返回JSON对象，不要有其他文字。"""

    try:
        raw = complete_chat(
            [{"role": "user", "content": prompt}],
            max_tokens=settings.deepseek_max_tokens_chapter,
            temperature=0.8,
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
    return EmotionResponse(
        keywords=req.keywords,
        guiding_questions=data.get("guiding_questions", []),
        emotion_dimensions=data.get("emotion_dimensions", []),
    )
