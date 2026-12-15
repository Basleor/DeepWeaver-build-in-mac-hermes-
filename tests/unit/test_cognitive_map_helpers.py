"""Unit tests for the cognitive-map similarity helpers."""

from __future__ import annotations

from app.api.anchors import MapEdge, _estimate_clusters, _jaccard_similarity


def test_jaccard_identical_sets() -> None:
    assert _jaccard_similarity({"a", "b"}, {"a", "b"}) == 1.0


def test_jaccard_disjoint_sets() -> None:
    assert _jaccard_similarity({"a"}, {"b"}) == 0.0


def test_jaccard_partial_overlap() -> None:
    assert _jaccard_similarity({"a", "b"}, {"b", "c"}) == 1 / 3


def test_jaccard_empty_set() -> None:
    assert _jaccard_similarity(set(), {"a"}) == 0.0
    assert _jaccard_similarity(set(), set()) == 0.0


def _edge(source: str, target: str) -> MapEdge:
    return MapEdge(source=source, target=target, weight=0.5, relation="test")


def test_estimate_clusters_no_edges() -> None:
    assert _estimate_clusters([], 3) == 3


def test_estimate_clusters_connected_pair_plus_isolated() -> None:
    assert _estimate_clusters([_edge("a", "b")], 3) == 2


def test_estimate_clusters_all_connected() -> None:
    edges = [_edge("a", "b"), _edge("b", "c")]
    assert _estimate_clusters(edges, 3) == 1
