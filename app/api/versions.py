"""Version Management — automatic version snapshots and diff for writings."""
from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.writing import Writing
from app.models.version import WritingVersion

router = APIRouter(prefix="/api/versions", tags=["versions"])


class VersionResponse(BaseModel):
    id: str
    writing_id: str
    content: str
    version_number: int
    change_summary: str
    created_at: str

    model_config = {"from_attributes": True}

    @field_validator("created_at", mode="before")
    @classmethod
    def coerce_datetime(cls, v: object) -> str:
        if isinstance(v, datetime):
            return v.isoformat()
        return str(v) if v is not None else ""


class DiffResponse(BaseModel):
    version_a: VersionResponse
    version_b: VersionResponse
    diff_summary: str


@router.get("/writings/{writing_id}", response_model=list[VersionResponse])
def list_versions(writing_id: str, db: Session = Depends(get_db)) -> list[WritingVersion]:
    writing = db.query(Writing).filter(Writing.id == writing_id).first()
    if not writing:
        raise HTTPException(status_code=404, detail="Writing not found")
    return (
        db.query(WritingVersion)
        .filter(WritingVersion.writing_id == writing_id)
        .order_by(WritingVersion.version_number.desc())
        .all()
    )


@router.post("/writings/{writing_id}", response_model=VersionResponse, status_code=201)
def create_version(writing_id: str, db: Session = Depends(get_db)) -> WritingVersion:
    writing = db.query(Writing).filter(Writing.id == writing_id).first()
    if not writing:
        raise HTTPException(status_code=404, detail="Writing not found")

    # Get next version number
    last = (
        db.query(WritingVersion)
        .filter(WritingVersion.writing_id == writing_id)
        .order_by(WritingVersion.version_number.desc())
        .first()
    )
    next_num = (last.version_number + 1) if last else 1

    version = WritingVersion(
        writing_id=writing_id,
        content=writing.content,
        version_number=next_num,
        change_summary=f"版本 {next_num} — 自动保存",
    )
    db.add(version)
    db.flush()
    return version


@router.get("/{version_id}", response_model=VersionResponse)
def get_version(version_id: str, db: Session = Depends(get_db)) -> WritingVersion:
    version = db.query(WritingVersion).filter(WritingVersion.id == version_id).first()
    if not version:
        raise HTTPException(status_code=404, detail="Version not found")
    return version


@router.get("/{version_a_id}/diff/{version_b_id}", response_model=DiffResponse)
def diff_versions(version_a_id: str, version_b_id: str, db: Session = Depends(get_db)) -> DiffResponse:
    va = db.query(WritingVersion).filter(WritingVersion.id == version_a_id).first()
    vb = db.query(WritingVersion).filter(WritingVersion.id == version_b_id).first()
    if not va or not vb:
        raise HTTPException(status_code=404, detail="Version not found")

    # Simple diff: compare length and character changes
    added = len(vb.content) - len(va.content)
    if added > 0:
        summary = f"版本 {vb.version_number} 比版本 {va.version_number} 增加了约 {added} 个字符"
    elif added < 0:
        summary = f"版本 {vb.version_number} 比版本 {va.version_number} 减少了约 {-added} 个字符"
    else:
        # Check if content actually changed
        if va.content == vb.content:
            summary = f"版本 {vb.version_number} 与版本 {va.version_number} 内容相同"
        else:
            summary = f"版本 {vb.version_number} 与版本 {va.version_number} 长度相同但内容有变化"

    return DiffResponse(version_a=va, version_b=vb, diff_summary=summary)


@router.post("/writings/{writing_id}/rollback/{version_id}", response_model=VersionResponse)
def rollback_to_version(writing_id: str, version_id: str, db: Session = Depends(get_db)) -> WritingVersion:
    writing = db.query(Writing).filter(Writing.id == writing_id).first()
    if not writing:
        raise HTTPException(status_code=404, detail="Writing not found")
    version = db.query(WritingVersion).filter(
        WritingVersion.id == version_id,
        WritingVersion.writing_id == writing_id,
    ).first()
    if not version:
        raise HTTPException(status_code=404, detail="Version not found")

    # Restore writing content from version
    writing.content = version.content

    # Create a new version to record the rollback
    last = (
        db.query(WritingVersion)
        .filter(WritingVersion.writing_id == writing_id)
        .order_by(WritingVersion.version_number.desc())
        .first()
    )
    next_num = (last.version_number + 1) if last else 1

    rollback = WritingVersion(
        writing_id=writing_id,
        content=version.content,
        version_number=next_num,
        change_summary=f"回滚至版本 {version.version_number}",
    )
    db.add(rollback)
    db.flush()
    return rollback
