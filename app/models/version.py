from __future__ import annotations

from datetime import datetime

from sqlalchemy import ForeignKey, String, Text, Integer
from sqlalchemy.orm import Mapped, mapped_column

from app.db.database import Base
from app.models.base import generate_uuid, utcnow


class WritingVersion(Base):
    __tablename__ = "writing_versions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=generate_uuid)
    writing_id: Mapped[str] = mapped_column(String(36), ForeignKey("writings.id"), nullable=False, index=True)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    version_number: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    change_summary: Mapped[str] = mapped_column(String(500), default="")
    created_at: Mapped[datetime] = mapped_column(default=utcnow)
