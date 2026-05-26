"""Expression Framework Generator — generates personalized writing frameworks via DeepSeek."""
from __future__ import annotations

from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.services.deepseek import deepseek_client
from app.core.config import settings

router = APIRouter(prefix="/api/frameworks", tags=["frameworks"])


class FrameworkRequest(BaseModel):
    idea: str = Field(..., min_length=1, description="User's initial idea or topic")
    anchor_ids: list[str] = Field(default_factory=list)


class Framework(BaseModel):
    name: str
    description: str
    structure: str
    tone: str
    suitability: str


class FrameworkResponse(BaseModel):
    idea: str
    frameworks: list[Framework]


@router.post("/generate", response_model=FrameworkResponse)
async def generate_frameworks(req: FrameworkRequest) -> FrameworkResponse:
    prompt = f"""你是一位写作框架设计专家。用户想要表达以下想法：

「{req.idea}」

请为该想法推荐3-5种个性化的表达框架。每种框架需包含：
1. 框架名称
2. 框架描述
3. 结构大纲
4. 语气风格
5. 适用性说明

请以JSON数组格式返回，每个元素包含字段：name, description, structure, tone, suitability。
只返回JSON数组，不要有其他文字。"""

    resp = deepseek_client.chat.completions.create(
        model=settings.deepseek_model,
        messages=[{"role": "user", "content": prompt}],
        max_tokens=settings.deepseek_max_tokens_chapter,
        temperature=0.7,
    )

    raw = resp.choices[0].message.content or "[]"
    # Strip markdown code fences if present
    raw = raw.strip()
    if raw.startswith("```"):
        raw = raw.split("\n", 1)[-1]
        if raw.endswith("```"):
            raw = raw[:-3]
        raw = raw.strip()

    import json
    frameworks = json.loads(raw)
    return FrameworkResponse(idea=req.idea, frameworks=frameworks)
