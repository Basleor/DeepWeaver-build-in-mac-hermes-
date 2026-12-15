"""DeepSeek (OpenAI-compatible) client access.

The client is created lazily so the application can start and serve its
offline core features (anchors, writings, versions, cognitive map) without
an API key. AI-assisted endpoints call :func:`complete_chat`, which raises
:class:`AIUnavailableError` when no key is configured and
:class:`AIProviderError` when the provider request fails.
"""

from __future__ import annotations

from openai import APIError, OpenAI

from app.core.config import settings


class AIUnavailableError(RuntimeError):
    """Raised when AI features are used without a configured API key."""


class AIProviderError(RuntimeError):
    """Raised when the AI provider request fails."""


_client: OpenAI | None = None
_client_key: str | None = None


def get_deepseek_client() -> OpenAI:
    """Return a cached client, or raise if no API key is configured."""
    global _client, _client_key
    api_key = settings.deepseek_api_key.strip()
    if not api_key:
        raise AIUnavailableError(
            "DEEPSEEK_API_KEY is not configured; AI features are unavailable. "
            "Copy .env.example to .env and set DEEPSEEK_API_KEY to enable them."
        )
    if _client is None or _client_key != api_key:
        _client = OpenAI(api_key=api_key, base_url=settings.deepseek_base_url)
        _client_key = api_key
    return _client


def complete_chat(
    messages: list[dict[str, str]],
    *,
    max_tokens: int,
    temperature: float,
) -> str:
    """Run one chat completion and return the message content."""
    client = get_deepseek_client()
    try:
        resp = client.chat.completions.create(
            model=settings.deepseek_model,
            messages=messages,  # type: ignore[arg-type]
            max_tokens=max_tokens,
            temperature=temperature,
        )
    except APIError as exc:
        raise AIProviderError(f"AI provider request failed: {exc}") from exc
    return resp.choices[0].message.content or ""
