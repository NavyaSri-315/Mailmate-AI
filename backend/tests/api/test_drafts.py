"""API integration tests for authenticated /api/v1/drafts and /api/v1/history."""

from typing import Dict

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.db.models.user import User
from app.repositories.history_repository import HistoryRepository


def test_draft_crud_lifecycle(
    client: TestClient, auth_headers: Dict[str, str]
) -> None:
    """Verify full POST -> GET -> PATCH -> DELETE -> GET(404) lifecycle."""
    create_resp = client.post(
        "/api/v1/drafts",
        headers=auth_headers,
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

    get_resp = client.get(f"/api/v1/drafts/{draft_id}", headers=auth_headers)
    assert get_resp.status_code == 200
    assert get_resp.json()["body"] == "Thanks for meeting today."

    patch_resp = client.patch(
        f"/api/v1/drafts/{draft_id}",
        headers=auth_headers,
        json={"subject": "Updated Meeting Notes", "status": "ready"},
    )
    assert patch_resp.status_code == 200
    patched = patch_resp.json()
    assert patched["subject"] == "Updated Meeting Notes"
    assert patched["status"] == "ready"
    assert patched["body"] == "Thanks for meeting today."

    del_resp = client.delete(f"/api/v1/drafts/{draft_id}", headers=auth_headers)
    assert del_resp.status_code == 204

    missing_resp = client.get(f"/api/v1/drafts/{draft_id}", headers=auth_headers)
    assert missing_resp.status_code == 404
    assert missing_resp.json()["error_code"] == "NOT_FOUND"


def test_list_drafts_pagination_total_count(
    client: TestClient, auth_headers: Dict[str, str]
) -> None:
    """count must reflect total matching records before pagination."""
    for i in range(3):
        resp = client.post(
            "/api/v1/drafts",
            headers=auth_headers,
            json={"body": f"Draft body {i}"},
        )
        assert resp.status_code == 201

    page_resp = client.get("/api/v1/drafts?skip=1&limit=1", headers=auth_headers)
    assert page_resp.status_code == 200
    data = page_resp.json()
    assert len(data["items"]) == 1
    assert data["count"] == 3
    assert data["skip"] == 1
    assert data["limit"] == 1


def test_draft_validation_and_negative_cases(
    client: TestClient, auth_headers: Dict[str, str]
) -> None:
    """Reject whitespace-only body (422), empty PATCH (400), and bad query params."""
    blank_resp = client.post(
        "/api/v1/drafts",
        headers=auth_headers,
        json={"body": "   \n\t  "},
    )
    assert blank_resp.status_code == 422
    assert blank_resp.json()["error_code"] == "VALIDATION_ERROR"

    created = client.post(
        "/api/v1/drafts", headers=auth_headers, json={"body": "Valid body"}
    ).json()

    empty_patch = client.patch(
        f"/api/v1/drafts/{created['id']}", headers=auth_headers, json={}
    )
    assert empty_patch.status_code == 400
    assert empty_patch.json()["error_code"] == "BAD_REQUEST"

    assert (
        client.patch(
            "/api/v1/drafts/99999", headers=auth_headers, json={"body": "x"}
        ).status_code
        == 404
    )
    assert client.delete("/api/v1/drafts/99999", headers=auth_headers).status_code == 404

    assert client.get("/api/v1/drafts?limit=0", headers=auth_headers).status_code == 422
    assert client.get("/api/v1/drafts?limit=101", headers=auth_headers).status_code == 422
    assert client.get("/api/v1/drafts?skip=-1", headers=auth_headers).status_code == 422

    assert client.get("/api/v1/drafts/0", headers=auth_headers).status_code == 422
    assert client.get("/api/v1/drafts/-5", headers=auth_headers).status_code == 422
    assert client.get("/api/v1/drafts/not-an-int", headers=auth_headers).status_code == 422

    assert (
        client.patch(
            f"/api/v1/drafts/{created['id']}",
            headers=auth_headers,
            json={"body": None},
        ).status_code
        == 422
    )
    assert (
        client.patch(
            f"/api/v1/drafts/{created['id']}",
            headers=auth_headers,
            json={"status": None},
        ).status_code
        == 422
    )

    malformed = client.post(
        "/api/v1/drafts",
        content="{bad json",
        headers={**auth_headers, "Content-Type": "application/json"},
    )
    assert malformed.status_code == 422


def test_history_endpoint_and_internal_creation_only(
    client: TestClient,
    db_session: Session,
    test_user: User,
    auth_headers: Dict[str, str],
) -> None:
    """GET /api/v1/history lists & filters entries; POST is not exposed."""
    post_resp = client.post(
        "/api/v1/history", headers=auth_headers, json={"operation": "generate"}
    )
    assert post_resp.status_code == 405

    d1 = client.post(
        "/api/v1/drafts", headers=auth_headers, json={"body": "Draft A"}
    ).json()
    d2 = client.post(
        "/api/v1/drafts", headers=auth_headers, json={"body": "Draft B"}
    ).json()

    history_repo = HistoryRepository(db_session)
    history_repo.create(
        user_id=test_user.id,
        draft_id=d1["id"],
        operation="generate",
        input_text="Prompt A",
        output_text="Output A",
        model_used="test-model",
    )
    history_repo.create(
        user_id=test_user.id,
        draft_id=d1["id"],
        operation="rewrite",
        input_text="Output A",
        output_text="Output A v2",
        model_used="test-model",
    )
    history_repo.create(
        user_id=test_user.id,
        draft_id=d2["id"],
        operation="summarize",
        input_text="Draft B",
        output_text="Summary B",
        model_used="test-model",
    )

    all_resp = client.get("/api/v1/history?skip=0&limit=2", headers=auth_headers)
    assert all_resp.status_code == 200
    all_data = all_resp.json()
    assert len(all_data["items"]) == 2
    assert all_data["count"] == 3

    filtered_resp = client.get(
        f"/api/v1/history?draft_id={d1['id']}&limit=1", headers=auth_headers
    )
    assert filtered_resp.status_code == 200
    filtered_data = filtered_resp.json()
    assert len(filtered_data["items"]) == 1
    assert filtered_data["count"] == 2
    assert filtered_data["items"][0]["draft_id"] == d1["id"]

    target_history_id = all_data["items"][0]["id"]
    history_id_resp = client.get(
        f"/api/v1/history?history_id={target_history_id}", headers=auth_headers
    )
    assert history_id_resp.status_code == 200
    history_id_data = history_id_resp.json()
    assert history_id_data["count"] == 1
    assert len(history_id_data["items"]) == 1
    assert history_id_data["items"][0]["id"] == target_history_id

    assert (
        client.delete(f"/api/v1/drafts/{d1['id']}", headers=auth_headers).status_code
        == 204
    )
    db_session.expire_all()
    after_delete = client.get("/api/v1/history", headers=auth_headers).json()
    assert after_delete["count"] == 3
    null_draft_entries = [
        item for item in after_delete["items"] if item["draft_id"] is None
    ]
    assert len(null_draft_entries) == 2


def test_delete_individual_history_entry_and_missing_returns_404(
    client: TestClient,
    db_session: Session,
    test_user: User,
    auth_headers: Dict[str, str],
) -> None:
    """DELETE /api/v1/history/{id} removes only that entry and returns 404 when missing."""
    history_repo = HistoryRepository(db_session)
    h1 = history_repo.create(
        user_id=test_user.id,
        operation="generate",
        input_text="Prompt 1",
        output_text="Output 1",
        model_used="test-model",
    )
    h2 = history_repo.create(
        user_id=test_user.id,
        operation="summarize",
        input_text="Email 2",
        output_text="Summary 2",
        model_used="test-model",
    )

    del_resp = client.delete(f"/api/v1/history/{h1.id}", headers=auth_headers)
    assert del_resp.status_code == 204

    remaining = client.get("/api/v1/history", headers=auth_headers).json()
    assert remaining["count"] == 1
    assert [item["id"] for item in remaining["items"]] == [h2.id]

    assert client.delete(f"/api/v1/history/{h1.id}", headers=auth_headers).status_code == 404
    assert client.delete("/api/v1/history/99999", headers=auth_headers).status_code == 404
    assert client.delete("/api/v1/history/0", headers=auth_headers).status_code == 422


def test_save_summary_as_draft_lifecycle(
    client: TestClient, auth_headers: Dict[str, str]
) -> None:
    """Summary drafts save cleanly via POST /api/v1/drafts and support CRUD."""
    summary_body = (
        "Summary:\nBudget approved.\n\n"
        "Key Points:\n- Q4 budget finalized\n\n"
        "Action Items:\n- Send invoice"
    )
    created = client.post(
        "/api/v1/drafts",
        headers=auth_headers,
        json={
            "title": "Email Summary",
            "subject": "Email Summary",
            "body": summary_body,
            "category": "summary",
            "status": "draft",
        },
    )
    assert created.status_code == 201
    draft_data = created.json()
    assert draft_data["category"] == "summary"
    assert "Action Items:" in draft_data["body"]

    listed = client.get("/api/v1/drafts", headers=auth_headers).json()
    assert listed["count"] == 1
    assert listed["items"][0]["id"] == draft_data["id"]

    updated = client.patch(
        f"/api/v1/drafts/{draft_data['id']}",
        headers=auth_headers,
        json={"subject": "Summary: Q4 Budget"},
    )
    assert updated.status_code == 200
    assert updated.json()["subject"] == "Summary: Q4 Budget"

    assert (
        client.delete(
            f"/api/v1/drafts/{draft_data['id']}", headers=auth_headers
        ).status_code
        == 204
    )
