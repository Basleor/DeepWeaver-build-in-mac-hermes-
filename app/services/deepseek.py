from __future__ import annotations

from openai import OpenAI

from app.core.config import settings

deepseek_client = OpenAI(
    api_key=settings.deepseek_api_key,
    base_url=settings.deepseek_base_url,
)


def get_deepseek_client() -> OpenAI:
    return deepseek_client
