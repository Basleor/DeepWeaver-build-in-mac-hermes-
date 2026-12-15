from __future__ import annotations

import uuid
from datetime import datetime, timezone

from sqlalchemy import String, func
from sqlalchemy.orm import Mapped, mapped_column


def generate_uuid() -> str:
    return str(uuid.uuid4())


def utcnow() -> datetime:
    """Current UTC time as a naive datetime (columns store naive UTC)."""
    return datetime.now(timezone.utc).replace(tzinfo=None)
