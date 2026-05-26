from __future__ import annotations

from contextlib import asynccontextmanager
from typing import AsyncGenerator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.health import router as health_router
from app.api.anchors import router as anchors_router
from app.api.frameworks import router as frameworks_router
from app.api.emotion import router as emotion_router
from app.api.writing import router as writing_router
from app.api.style import router as style_router
from app.api.versions import router as versions_router
from app.db.database import engine
from app.models import Base


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(
    title="DeepWeaver API",
    description="深构者 — AI 写作守护工具",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router)
app.include_router(anchors_router)
app.include_router(frameworks_router)
app.include_router(emotion_router)
app.include_router(writing_router)
app.include_router(style_router)
app.include_router(versions_router)
