"""Cognitive Anchors CRUD API — 认知锚点 CRUD + 认知地图关联分析."""
from __future__ import annotations

from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field, field_validator
from sqlalchemy.orm import Session

from app.db.database import get_db
from app.models.anchor import CognitiveAnchor
from app.services.deepseek import deepseek_client
from app.core.config import settings

router = APIRouter(prefix="/api/anchors", tags=["anchors"])


# --- Schemas ---

class AnchorCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=255)
    content: str = Field(..., min_length=1)
    keywords: list[str] = Field(default_factory=list)
    emotional_tags: list[str] = Field(default_factory=list)


class AnchorUpdate(BaseModel):
    title: str | None = Field(None, min_length=1, max_length=255)
    content: str | None = None
    keywords: list[str] | None = None
    emotional_tags: list[str] | None = None


class AnchorResponse(BaseModel):
    id: str
    title: str
    content: str
    keywords: list[str]
    emotional_tags: list[str]
    created_at: str
    updated_at: str

    model_config = {"from_attributes": True}

    @field_validator("created_at", "updated_at", mode="before")
    @classmethod
    def coerce_datetime(cls, v: object) -> str:
        if isinstance(v, datetime):
            return v.isoformat()
        return str(v) if v is not None else ""


# --- Endpoints ---

@router.get("", response_model=list[AnchorResponse])
def list_anchors(db: Session = Depends(get_db)) -> list[CognitiveAnchor]:
    return db.query(CognitiveAnchor).order_by(CognitiveAnchor.updated_at.desc()).all()


@router.post("", response_model=AnchorResponse, status_code=201)
def create_anchor(payload: AnchorCreate, db: Session = Depends(get_db)) -> CognitiveAnchor:
    anchor = CognitiveAnchor(
        title=payload.title,
        content=payload.content,
        keywords=payload.keywords,
        emotional_tags=payload.emotional_tags,
    )
    db.add(anchor)
    db.flush()
    return anchor


@router.get("/{anchor_id}", response_model=AnchorResponse)
def get_anchor(anchor_id: str, db: Session = Depends(get_db)) -> CognitiveAnchor:
    anchor = db.query(CognitiveAnchor).filter(CognitiveAnchor.id == anchor_id).first()
    if not anchor:
        raise HTTPException(status_code=404, detail="Anchor not found")
    return anchor


@router.put("/{anchor_id}", response_model=AnchorResponse)
def update_anchor(anchor_id: str, payload: AnchorUpdate, db: Session = Depends(get_db)) -> CognitiveAnchor:
    anchor = db.query(CognitiveAnchor).filter(CognitiveAnchor.id == anchor_id).first()
    if not anchor:
        raise HTTPException(status_code=404, detail="Anchor not found")
    update_data = payload.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(anchor, key, value)
    db.flush()
    return anchor


@router.delete("/{anchor_id}", status_code=204)
def delete_anchor(anchor_id: str, db: Session = Depends(get_db)) -> None:
    anchor = db.query(CognitiveAnchor).filter(CognitiveAnchor.id == anchor_id).first()
    if not anchor:
        raise HTTPException(status_code=404, detail="Anchor not found")
    db.delete(anchor)
    db.flush()


# --- 认知地图 (Cognitive Map) ---
# 认知地图：分析锚点之间的关联关系，构建个人认知体系可视化数据

class MapNode(BaseModel):
    """地图节点 — 单个锚点"""
    id: str
    title: str
    keywords: list[str]
    emotional_tags: list[str]
    content_preview: str = ""  # 内容摘要（前100字符）

class MapEdge(BaseModel):
    """地图边 — 两个锚点之间的关联"""
    source: str
    target: str
    weight: float  # 关联强度 0-1
    relation: str  # 关联描述（如 "共享关键词 + 情感共鸣"）

class MapResponse(BaseModel):
    """认知地图响应"""
    nodes: list[MapNode]
    edges: list[MapEdge]
    graph_density: float  # 图密度
    cluster_count: int  # 聚类数（粗略估计）


def _jaccard_similarity(set_a: set, set_b: set) -> float:
    """Jaccard 相似度 — 两个集合的交集与并集之比"""
    if not set_a or not set_b:
        return 0.0
    union = set_a | set_b
    if not union:
        return 0.0
    return len(set_a & set_b) / len(union)


@router.get("/map", response_model=MapResponse)
async def get_cognitive_map(
    db: Session = Depends(get_db),
    min_weight: float = Query(0.15, ge=0, le=1, description="最小关联强度阈值（Minimum edge weight to include）"),
    deep_analysis: bool = Query(False, description="启用 DeepSeek 语义深度分析（Enable DeepSeek semantic analysis）"),
) -> MapResponse:
    """认知地图 — 返回锚点节点与关联边数据，用于前端可视化认知体系结构"""
    anchors = db.query(CognitiveAnchor).order_by(CognitiveAnchor.updated_at.desc()).all()
    if not anchors:
        return MapResponse(nodes=[], edges=[], graph_density=0, cluster_count=0)

    # 1️⃣ 构建节点
    nodes = [
        MapNode(
            id=a.id,
            title=a.title,
            keywords=[kw for kw in (a.keywords or []) if kw],
            emotional_tags=[et for et in (a.emotional_tags or []) if et],
            content_preview=a.content[:100].replace("\n", " ") if a.content else "",
        )
        for a in anchors
    ]

    # 2️⃣ 内建相似度算法：计算每对锚点之间的关联强度
    edges: list[MapEdge] = []
    for i in range(len(nodes)):
        for j in range(i + 1, len(nodes)):
            a_kw = set(k.lower() for k in nodes[i].keywords)
            b_kw = set(k.lower() for k in nodes[j].keywords)
            a_et = set(t.lower() for t in nodes[i].emotional_tags)
            b_et = set(t.lower() for t in nodes[j].emotional_tags)

            kw_sim = _jaccard_similarity(a_kw, b_kw)
            et_sim = _jaccard_similarity(a_et, b_et)

            # 综合权重：关键词相似度 0.6 + 情感标签相似度 0.4
            weight = round(kw_sim * 0.6 + et_sim * 0.4, 3)

            if weight >= min_weight:
                # 生成关联描述
                parts: list[str] = []
                if kw_sim > 0:
                    parts.append(f"共享关键词 ({', '.join(a_kw & b_kw) or '—'})" if a_kw & b_kw else "关键词相关")
                if et_sim > 0:
                    parts.append(f"情感共鸣 ({', '.join(a_et & b_et) or '—'})" if a_et & b_et else "情感相关")
                relation = " + ".join(parts) if parts else "弱关联"

                edges.append(MapEdge(
                    source=nodes[i].id,
                    target=nodes[j].id,
                    weight=weight,
                    relation=relation,
                ))

    # 3️⃣ DeepSeek 深度语义关联（可选，增强边缘权重）
    if deep_analysis and len(anchors) >= 2:
        # 取权重最高的前5条边做深度分析（节省 token）
        top_edges = sorted(edges, key=lambda e: e.weight, reverse=True)[:5]
        if top_edges:
            anchor_map = {a.id: a for a in anchors}
            edge_descs: list[str] = []
            for e in top_edges:
                src = anchor_map.get(e.source)
                tgt = anchor_map.get(e.target)
                if src and tgt:
                    edge_descs.append(
                        f"锚点A: 「{src.title}」— {src.content[:200]}\n"
                        f"锚点B: 「{tgt.title}」— {tgt.content[:200]}"
                    )

            analysis_prompt = (
                "你是一位认知体系分析专家。以下是多对认知锚点，请分析每对之间的语义关联：\n\n"
                + "\n\n---\n\n".join(edge_descs)
                + "\n\n请以JSON数组返回，每个元素包含：anchor_a_id（锚点A标题）, anchor_b_id（锚点B标题）, "
                "deep_weight（0-1之间的深度语义关联分数）, deep_relation（关联关系的简短中文描述）。"
                "\n只返回JSON数组，不要有其他文字。"
            )

            try:
                resp = deepseek_client.chat.completions.create(
                    model=settings.deepseek_model,
                    messages=[{"role": "user", "content": analysis_prompt}],
                    max_tokens=1000,
                    temperature=0.3,
                )
                raw = resp.choices[0].message.content or "[]"
                raw = raw.strip()
                if raw.startswith("```"):
                    raw = raw.split("\n", 1)[-1]
                    if raw.endswith("```"):
                        raw = raw[:-3]
                    raw = raw.strip()

                import json
                deep_rel = json.loads(raw)
                # 融合 DeepSeek 分析结果到已有边
                for rel_item in deep_rel:
                    deep_w = rel_item.get("deep_weight", 0)
                    deep_rel_text = rel_item.get("deep_relation", "")
                    # 找到对应边（通过标题匹配）
                    for e in edges:
                        src_node = next((n for n in nodes if n.id == e.source), None)
                        tgt_node = next((n for n in nodes if n.id == e.target), None)
                        title_a = rel_item.get("anchor_a_id", "")
                        title_b = rel_item.get("anchor_b_id", "")
                        if src_node and tgt_node:
                            if (src_node.title == title_a and tgt_node.title == title_b) or \
                               (src_node.title == title_b and tgt_node.title == title_a):
                                # 融合权重：原权重 0.7 + AI权重 0.3
                                e.weight = round(e.weight * 0.7 + deep_w * 0.3, 3)
                                if deep_rel_text:
                                    e.relation = f"{e.relation} · {deep_rel_text}"
                                break
            except Exception:
                pass  # DeepSeek 不可用时静默降级

    # 4️⃣ 计算图统计
    n = len(nodes)
    max_edges = n * (n - 1) / 2  # 完全图的最大边数
    graph_density = round(len(edges) / max_edges, 3) if max_edges > 0 else 0

    # 粗略聚类：基于连通分量
    cluster_count = _estimate_clusters(edges, n)

    return MapResponse(
        nodes=nodes,
        edges=edges,
        graph_density=graph_density,
        cluster_count=cluster_count,
    )


def _estimate_clusters(edges: list[MapEdge], node_count: int) -> int:
    """粗略估计认知聚类数 — 基于并查集连通分量（Union-Find Connected Components）"""
    if not edges:
        return node_count

    parent = {}
    for e in edges:
        if e.source not in parent:
            parent[e.source] = e.source
        if e.target not in parent:
            parent[e.target] = e.target

    def find(x):
        while parent.get(x, x) != x:
            parent[x] = parent[parent.get(x, x)]
            x = parent.get(x, x)
        return x

    def union(x, y):
        rx, ry = find(x), find(y)
        if rx != ry:
            parent[rx] = ry

    for e in edges:
        union(e.source, e.target)

    roots = set(find(nid) for nid in parent)
    # 未连接的节点算独立聚类
    isolated = node_count - len(parent)
    return len(roots) + max(isolated, 0)
