"""API integration tests for /api/v1/drafts and /api/v1/history endpoints."""

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.repositories.history_repository import HistoryRepository


def test_draft_crud_lifecycle(client: TestClient) -> None:
    """Verify full POST -> GET -> PATCH -> DELETE -> GET(404) lifecycle."""
    # Create
    create_resp = client.post(
        "/api/v1/drafts",
        json={
            "title": "Follow-up",
            "subject": "Meeting Notes",
            "body": "Thanks for meeting today.",
            "recipient": "alex@example.com",
            "tone": "professional",
        },
    )
    assert create_resp.status_code == 201
    created = create_resp.json()
    draft_id = created["id"]
    assert created["status"] == "draft"
    assert created["subject"] == "Meeting Notes"

    # Get by ID
    get_resp = client.get(f"/api/v1/drafts/{draft_id}")
    assert get_resp.status_code == 200
    assert get_resp.json()["body"] == "Thanks for meeting today."

    # Partial update (PATCH)
    patch_resp = client.patch(
        f"/api/v1/drafts/{draft_id}",
        json={"subject": "Updated Meeting Notes", "status": "ready"},
    )
    assert patch_resp.status_code == 200
    patched = patch_resp.json()
    assert patched["subject"] == "Updated Meeting Notes"
    assert patched["status"] == "ready"
    assert patched["body"] == "Thanks for meeting today."

    # Delete
    del_resp = client.delete(f"/api/v1/drafts/{draft_id}")
    assert del_resp.status_code == 204

    # Confirm 404 after deletion
    missing_resp = client.get(f"/api/v1/drafts/{draft_id}")
    assert missing_resp.status_code == 404
    assert missing_resp.json()["error_code"] == "NOT_FOUND"


def test_list_drafts_pagination_total_count(client: TestClient) -> None:
    """count must reflect total matching records before pagination."""
    for i in range(3):
        resp = client.post("/api/v1/drafts", json={"body": f"Draft body {i}"})
        assert resp.status_code == 201

    page_resp = client.get("/api/v1/drafts?skip=1&limit=1")
    assert page_resp.status_code == 200
    data = page_resp.json()
    assert len(data["items"]) == 1
    assert data["count"] == 3
    assert data["skip"] == 1
    assert data["limit"] == 1


def test_draft_validation_and_negative_cases(client: TestClient) -> None:
    """Reject whitespace-only body (422), empty PATCH (400), and bad query params."""
    # Whitespace-only body
    blank_resp = client.post("/api/v1/drafts", json={"body": "   \n\t  "})
    assert blank_resp.status_code == 422
    assert blank_resp.json()["error_code"] == "VALIDATION_ERROR"

    # Create valid draft for empty PATCH test
    created = client.post("/api/v1/drafts", json={"body": "Valid body"}).json()

    # Empty PATCH payload
    empty_patch = client.patch(f"/api/v1/drafts/{created['id']}", json={})
    assert empty_patch.status_code == 400
    assert empty_patch.json()["error_code"] == "BAD_REQUEST"

    # Missing draft on PATCH / DELETE
    assert client.patch("/api/v1/drafts/99999", json={"body": "x"}).status_code == 404
    assert client.delete("/api/v1/drafts/99999").status_code == 404

    # Invalid pagination bounds
    assert client.get("/api/v1/drafts?limit=0").status_code == 422
    assert client.get("/api/v1/drafts?limit=101").status_code == 422
    assert client.get("/api/v1/drafts?skip=-1").status_code == 422

    # Invalid draft_id path parameter (0, negative, non-integer)
    assert client.get("/api/v1/drafts/0").status_code == 422
    assert client.get("/api/v1/drafts/-5").status_code == 422
    assert client.get("/api/v1/drafts/not-an-int").status_code == 422

    # Explicit null for non-nullable fields on PATCH -> 422 (never 500)
    assert (
        client.patch(f"/api/v1/drafts/{created['id']}", json={"body": None}).status_code
        == 422
    )
    assert (
        client.patch(
            f"/api/v1/drafts/{created['id']}", json={"status": None}
        ).status_code
        == 422
    )

    # Malformed JSON payload -> 422
    malformed = client.post(
        "/api/v1/drafts",
        content="{bad json",
        headers={"Content-Type": "application/json"},
    )
    assert malformed.status_code == 422


def test_history_endpoint_and_internal_creation_only(
    client: TestClient, db_session: Session
) -> None:
    """GET /api/v1/history lists & filters entries; POST is not exposed."""
    # Public POST /api/v1/history must not exist
    post_resp = client.post("/api/v1/history", json={"operation": "generate"})
    assert post_resp.status_code == 405

    # Seed drafts & internal history via repository
    d1 = client.post("/api/v1/drafts", json={"body": "Draft A"}).json()
    d2 = client.post("/api/v1/drafts", json={"body": "Draft B"}).json()

    history_repo = HistoryRepository(db_session)
    history_repo.create(
        draft_id=d1["id"],
        operation="generate",
        input_text="Prompt A",
        output_text="Output A",
        model_used="test-model",
    )
    history_repo.create(
        draft_id=d1["id"],
        operation="rewrite",
        input_text="Output A",
        output_text="Output A v2",
        model_used="test-model",
    )
    history_repo.create(
        draft_id=d2["id"],
        operation="summarize",
        input_text="Draft B",
        output_text="Summary B",
        model_used="test-model",
    )

    # Unfiltered paginated query: total count = 3, page size = 2
    all_resp = client.get("/api/v1/history?skip=0&limit=2")
    assert all_resp.status_code == 200
    all_data = all_resp.json()
    assert len(all_data["items"]) == 2
    assert all_data["count"] == 3

    # Filtered by draft_id=d1: total count = 2, page size = 1
    filtered_resp = client.get(f"/api/v1/history?draft_id={d1['id']}&limit=1")
    assert filtered_resp.status_code == 200
    filtered_data = filtered_resp.json()
    assert len(filtered_data["items"]) == 1
    assert filtered_data["count"] == 2
    assert filtered_data["items"][0]["draft_id"] == d1["id"]

    # Deleting d1 preserves its history entries with draft_id = None
    assert client.delete(f"/api/v1/drafts/{d1['id']}").status_code == 204
    db_session.expire_all()
    after_delete = client.get("/api/v1/history").json()
    assert after_delete["count"] == 3
    null_draft_entries = [
        item for item in after_delete["items"] if item["draft_id"] is None
    ]
    assert len(null_draft_entries) == 2
