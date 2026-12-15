"""Writing CRUD + AI Guardian mode — originality scoring and contamination detection."""
from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.writing import Writing
from app.services.deepseek import AIProviderError, AIUnavailableError, complete_chat
from app.core.config import settings

router = APIRouter(prefix="/api/writing", tags=["writing"])


# --- Schemas ---

class WritingCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    content: str = Field(default="")
    anchor_ids: list[str] = Field(default_factory=list)


class WritingUpdate(BaseModel):
    title: str | None = Field(None, min_length=1, max_length=255)
    content: str | None = None
    anchor_ids: list[str] | None = None


class WritingResponse(BaseModel):
    id: str
    title: str
    content: str
    anchor_ids: list[str]
    created_at: str
    updated_at: str

    model_config = {"from_attributes": True}

    @field_validator("created_at", "updated_at", mode="before")
    @classmethod
    def coerce_datetime(cls, v: object) -> str:
        if isinstance(v, datetime):
            return v.isoformat()
        return str(v) if v is not None else ""


# --- Guard schemas ---

class GuardRequest(BaseModel):
    content: str = Field(..., min_length=1)
    anchor_ids: list[str] = Field(default_factory=list)


class Suggestion(BaseModel):
    type: str  # grammar, structure, expression
    original: str
    suggested: str
    reason: str


class ContaminationFlag(BaseModel):
    text: str
    source_hint: str
    confidence: float  # 0-1


class GuardResponse(BaseModel):
    originality_score: float  # 0-100
    suggestions: list[Suggestion]
    contamination_flags: list[ContaminationFlag]


# --- Writing CRUD ---

@router.get("", response_model=list[WritingResponse])
def list_writings(db: Session = Depends(get_db)) -> list[Writing]:
    return db.query(Writing).order_by(Writing.updated_at.desc()).all()


@router.post("", response_model=WritingResponse, status_code=201)
def create_writing(payload: WritingCreate, db: Session = Depends(get_db)) -> Writing:
    writing = Writing(
        title=payload.title,
        content=payload.content,
        anchor_ids=payload.anchor_ids,
    )
    db.add(writing)
    db.flush()
    return writing


@router.get("/{writing_id}", response_model=WritingResponse)
def get_writing(writing_id: str, db: Session = Depends(get_db)) -> Writing:
    writing = db.query(Writing).filter(Writing.id == writing_id).first()
    if not writing:
        raise HTTPException(status_code=404, detail="Writing not found")
    return writing


@router.put("/{writing_id}", response_model=WritingResponse)
def update_writing(writing_id: str, payload: WritingUpdate, db: Session = Depends(get_db)) -> Writing:
    writing = db.query(Writing).filter(Writing.id == writing_id).first()
    if not writing:
        raise HTTPException(status_code=404, detail="Writing not found")
    update_data = payload.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(writing, key, value)
    db.flush()
    return writing


@router.delete("/{writing_id}", status_code=204)
def delete_writing(writing_id: str, db: Session = Depends(get_db)) -> None:
    writing = db.query(Writing).filter(Writing.id == writing_id).first()
    if not writing:
        raise HTTPException(status_code=404, detail="Writing not found")
    db.delete(writing)
    db.flush()


# --- AI Guardian ---

@router.post("/guard", response_model=GuardResponse)
async def guard_writing(req: GuardRequest) -> GuardResponse:
    prompt = f"""你是一位AI写作守护助手。请对以下文本进行分析，完成三项任务：

文本内容：
'''
{req.content}
'''

1. **原创性评估**：给该文本打分（0-100），评估其表达的独特性和个人化程度。与常见的AI生成表达方式相比，该文本有多"像作者本人的声音"。

2. **写作建议**：提供最多3条优化建议。每条建议需包含：
   - type: 建议类型（grammar=语法优化, structure=结构调整, expression=表达增强）
   - original: 原文片段
   - suggested: 建议修改后的版本
   - reason: 修改理由
   注意：只优化表达方式，不修改核心观点和内容。如果没有需要优化的地方，返回空数组。

3. **污染检测**：检测文本中可能受外部观点过度影响的段落。标记那些听起来像通用AI生成内容、套话或缺乏个人特质的段落。
   每个标记包含：text（问题段落）、source_hint（可能的外部影响来源提示）、confidence（置信度0-1）。
   如果没有可疑段落，返回空数组。

请严格以JSON格式返回：
{{"originality_score": 85, "suggestions": [...], "contamination_flags": [...]}}
只返回JSON对象，不要有其他文字。"""

    try:
        raw = complete_chat(
            [{"role": "user", "content": prompt}],
            max_tokens=settings.deepseek_max_tokens_chapter,
            temperature=0.4,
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
    return GuardResponse(
        originality_score=data.get("originality_score", 0),
        suggestions=data.get("suggestions", []),
        contamination_flags=data.get("contamination_flags", []),
    )
