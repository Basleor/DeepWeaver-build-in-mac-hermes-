"""Integration tests for the offline core API (no AI key required)."""

from __future__ import annotations

from fastapi.testclient import TestClient


def _create_anchor(client: TestClient, title: str, keywords: list[str]) -> dict:
    resp = client.post(
        "/api/anchors",
        json={
            "title": title,
            "content": f"Content of {title}",
            "keywords": keywords,
            "emotional_tags": ["calm"],
        },
    )
    assert resp.status_code == 201, resp.text
    return resp.json()


def test_health(client: TestClient) -> None:
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok", "version": "0.1.0"}


def test_anchor_crud_lifecycle(client: TestClient) -> None:
    created = _create_anchor(client, "First anchor", ["writing"])
    anchor_id = created["id"]

    listed = client.get("/api/anchors")
    assert listed.status_code == 200
    assert [a["id"] for a in listed.json()] == [anchor_id]

    updated = client.put(
        f"/api/anchors/{anchor_id}", json={"title": "Renamed anchor"}
    )
    assert updated.status_code == 200
    assert updated.json()["title"] == "Renamed anchor"

    deleted = client.delete(f"/api/anchors/{anchor_id}")
    assert deleted.status_code == 204
    assert client.get(f"/api/anchors/{anchor_id}").status_code == 404


def test_cognitive_map_endpoint_is_reachable(client: TestClient) -> None:
    """Regression test: /api/anchors/map must not be shadowed by /{anchor_id}."""
    _create_anchor(client, "Anchor A", ["writing", "voice"])
    _create_anchor(client, "Anchor B", ["writing", "memory"])

    resp = client.get("/api/anchors/map")
    assert resp.status_code == 200, resp.text
    data = resp.json()
    assert len(data["nodes"]) == 2
    assert len(data["edges"]) == 1
    assert data["edges"][0]["weight"] > 0
    assert data["cluster_count"] == 1


def test_writing_versions_diff_and_rollback(client: TestClient) -> None:
    created = client.post(
        "/api/writing", json={"title": "Draft", "content": "first version"}
    )
    assert created.status_code == 201, created.text
    writing_id = created.json()["id"]

    v1 = client.post(f"/api/versions/writings/{writing_id}")
    assert v1.status_code == 201, v1.text
    assert v1.json()["version_number"] == 1

    updated = client.put(
        f"/api/writing/{writing_id}",
        json={"content": "first version, now longer"},
    )
    assert updated.status_code == 200

    v2 = client.post(f"/api/versions/writings/{writing_id}")
    assert v2.status_code == 201
    assert v2.json()["version_number"] == 2

    diff = client.get(f"/api/versions/{v1.json()['id']}/diff/{v2.json()['id']}")
    assert diff.status_code == 200
    assert "增加" in diff.json()["diff_summary"]

    rollback = client.post(
        f"/api/versions/writings/{writing_id}/rollback/{v1.json()['id']}"
    )
    assert rollback.status_code == 200, rollback.text
    assert rollback.json()["version_number"] == 3

    restored = client.get(f"/api/writing/{writing_id}")
    assert restored.json()["content"] == "first version"


def test_ai_endpoints_return_503_without_api_key(client: TestClient) -> None:
    guard = client.post("/api/writing/guard", json={"content": "some draft text"})
    assert guard.status_code == 503
    assert "DEEPSEEK_API_KEY" in guard.json()["detail"]

    frameworks = client.post("/api/frameworks/generate", json={"idea": "an idea"})
    assert frameworks.status_code == 503

    emotion = client.post("/api/emotion/mine", json={"keywords": "homesick"})
    assert emotion.status_code == 503

    style = client.get("/api/style/analyze")
    assert style.status_code == 503
