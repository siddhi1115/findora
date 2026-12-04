"""End-to-end API tests for authentication, privacy, matching and recovery."""

from __future__ import annotations

from datetime import datetime, timedelta
from uuid import uuid4

import pytest

from conftest import auth_headers, login


def _register(client, name: str = "Test Claimant") -> tuple[str, dict]:
    email = f"tester_{uuid4().hex[:10]}@findora.edu"
    response = client.post(
        "/api/auth/register",
        json={
            "name": name,
            "email": email,
            "password": "Test@1234",
            "department": "Computer Science",
        },
    )
    assert response.status_code == 201, response.text
    payload = response.json()
    return payload["access_token"], payload["user"]


def _active_found_reports(client, token: str) -> list[dict]:
    response = client.get(
        "/api/reports",
        params={"item_type": "found", "status": "active", "page_size": 50},
        headers=auth_headers(token),
    )
    assert response.status_code == 200, response.text
    return response.json()["items"]


def test_health_and_public_metadata(client):
    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.json()["status"] == "ok"

    root = client.get("/")
    assert root.status_code == 200
    assert root.json()["app"] == "FINDORA"

    docs = client.get("/docs")
    assert docs.status_code == 200


def test_authentication_and_role_guards(client, admin_token, student_token):
    admin_me = client.get("/api/auth/me", headers=auth_headers(admin_token))
    assert admin_me.status_code == 200
    assert admin_me.json()["role"] == "admin"

    student_me = client.get("/api/auth/me", headers=auth_headers(student_token))
    assert student_me.json()["role"] == "student"

    bad_login = client.post(
        "/api/auth/login", json={"email": "student@findora.edu", "password": "wrong-password"}
    )
    assert bad_login.status_code == 401

    forbidden = client.get("/api/admin/stats", headers=auth_headers(student_token))
    assert forbidden.status_code == 403

    allowed = client.get("/api/admin/stats", headers=auth_headers(admin_token))
    assert allowed.status_code == 200
    assert "pending_claims" in allowed.json()


def test_student_payloads_never_expose_claim_answers(client, student_token):
    headers = auth_headers(student_token)
    reports = client.get(
        "/api/reports", params={"page_size": 50}, headers=headers
    ).json()["items"]
    assert reports, "seed data should include reports"

    for report in reports:
        assert "ownership_answer" not in report
        assert "claims" not in report
        assert "claim_count" in report and "has_claimed" in report

    # A seeded FOUND report has claims; students still only see aggregate state.
    found_with_claims = next((r for r in reports if r["claim_count"] > 0), None)
    assert found_with_claims is not None
    detail = client.get(f"/api/reports/{found_with_claims['id']}", headers=headers)
    assert detail.status_code == 200
    assert "ownership_answer" not in detail.json()


def test_matching_is_lost_to_found_only_with_required_weights(client, student_token):
    headers = auth_headers(student_token)
    lost = client.get(
        "/api/reports", params={"item_type": "lost", "page_size": 50}, headers=headers
    ).json()["items"]
    assert lost

    report_id = lost[0]["id"]
    response = client.get(f"/api/reports/{report_id}/matches", headers=headers)
    assert response.status_code == 200
    data = response.json()

    weights = data["weights"]
    assert weights == {"image": 0.4, "text": 0.3, "location": 0.2, "time": 0.1}
    assert data["items"], "expected at least one candidate match"

    for match in data["items"]:
        assert match["other_report"]["item_type"] == "found"
        assert match["lost_report_id"] == report_id
        expected = (
            0.4 * match["image_score"]
            + 0.3 * match["text_score"]
            + 0.2 * match["location_score"]
            + 0.1 * match["time_score"]
        )
        assert match["total_score"] == pytest.approx(expected, abs=0.02)
        assert "fallback" in match["engine"].lower() or "clip" in match["engine"].lower()

    # The mirror view from the FOUND report must only show LOST reports.
    found_id = data["items"][0]["found_report_id"]
    mirror = client.get(f"/api/reports/{found_id}/matches", headers=headers).json()
    assert all(item["other_report"]["item_type"] == "lost" for item in mirror["items"])


def test_report_creation_multipart_and_recompute(client, student_token, admin_token):
    headers = auth_headers(student_token)
    occurred = (datetime.now() - timedelta(hours=2)).strftime("%Y-%m-%dT%H:%M:%S")
    payload = {
        "item_type": "lost",
        "name": "Test Silver Laptop with Sticker",
        "category": "Laptop",
        "description": "Silver test laptop with a blue hexagonal sticker, lost during an API test run.",
        "location": "CSE Block",
        "occurred_at": occurred,
    }
    created = client.post("/api/reports", data=payload, headers=headers)
    assert created.status_code == 201, created.text
    report = created.json()
    assert report["item_type"] == "lost"
    assert report["reporter_id"] == client.get("/api/auth/me", headers=headers).json()["id"]
    assert "fallback" in report["embedding_engine"].lower() or "clip" in report["embedding_engine"].lower()

    filtered = client.get(
        "/api/reports", params={"search": "Test Silver Laptop"}, headers=headers
    ).json()
    assert any(item["id"] == report["id"] for item in filtered["items"])

    recompute = client.post(
        f"/api/admin/reports/{report['id']}/recompute", headers=auth_headers(admin_token)
    )
    assert recompute.status_code == 200
    assert recompute.json()["report_id"] == report["id"]


def test_claim_privacy_approval_and_recovery(client, admin_token, student_token):
    claimant_token, claimant = _register(client, "Claim Lifecycle Tester")
    headers = auth_headers(claimant_token)

    found_reports = _active_found_reports(client, claimant_token)
    candidates = [r for r in found_reports if r["reporter_id"] != claimant["id"]]
    assert candidates, "expected an active found report to claim"
    target = candidates[0]

    evidence = (
        "The lock screen shows a photo of a mountain, and the case has a scratch "
        "near the charging port plus my phone number ending in 3210."
    )
    submitted = client.post(
        f"/api/reports/{target['id']}/claims",
        json={"ownership_answer": evidence, "contact_phone": "+91 90000 00000"},
        headers=headers,
    )
    assert submitted.status_code == 201, submitted.text
    claim = submitted.json()
    assert claim["status"] == "pending"
    assert claim["ownership_answer"] == evidence

    duplicate = client.post(
        f"/api/reports/{target['id']}/claims",
        json={"ownership_answer": evidence},
        headers=headers,
    )
    assert duplicate.status_code == 409

    # Another student must not see the evidence or the claim.
    other_token, _ = _register(client, "Unrelated Student")
    other_headers = auth_headers(other_token)
    other_view = client.get(f"/api/reports/{target['id']}", headers=other_headers).json()
    assert "ownership_answer" not in other_view
    assert other_view["has_claimed"] is False
    other_claims = client.get("/api/claims/mine", headers=other_headers).json()
    assert all(item["id"] != claim["id"] for item in other_claims)

    # Only admins can read the private detail or decide.
    assert client.get("/api/admin/claims", headers=headers).status_code == 403
    assert client.get(f"/api/admin/claims/{claim['id']}", headers=headers).status_code == 403

    admin_headers = auth_headers(admin_token)
    private_view = client.get(f"/api/admin/claims/{claim['id']}", headers=admin_headers)
    assert private_view.status_code == 200
    assert private_view.json()["ownership_answer"] == evidence

    approved = client.post(
        f"/api/admin/claims/{claim['id']}/approve",
        json={"admin_note": "Evidence matched the physical item."},
        headers=admin_headers,
    )
    assert approved.status_code == 200, approved.text
    assert approved.json()["status"] == "approved"

    report_after = client.get(f"/api/reports/{target['id']}", headers=headers).json()
    assert report_after["status"] == "claimed"

    mine = client.get("/api/claims/mine", headers=headers).json()
    decided = next(item for item in mine if item["id"] == claim["id"])
    assert decided["status"] == "approved"
    assert decided["admin_note"] == "Evidence matched the physical item."

    recovered = client.post(
        f"/api/admin/reports/{target['id']}/confirm-recovery", headers=admin_headers
    )
    assert recovered.status_code == 200
    assert recovered.json()["status"] == "recovered"
    assert recovered.json()["id"] == target["id"]

    final = client.get(f"/api/admin/claims/{claim['id']}", headers=admin_headers).json()
    assert final["recovered_at"] is not None

    notifications = client.get("/api/notifications", headers=headers).json()
    titles = " ".join(item["title"] for item in notifications["items"]).lower()
    assert "approved" in titles or "recovery" in titles


def test_claim_rejection_keeps_report_open_and_shares_note(client, admin_token):
    claimant_token, _ = _register(client, "Rejected Claim Tester")
    headers = auth_headers(claimant_token)
    candidates = [
        r for r in _active_found_reports(client, claimant_token) if r["status"] == "active"
    ]
    assert candidates
    target = candidates[0]

    submitted = client.post(
        f"/api/reports/{target['id']}/claims",
        json={
            "ownership_answer": "I think this is mine because I lost something similar last week.",
        },
        headers=headers,
    )
    assert submitted.status_code == 201, submitted.text
    claim_id = submitted.json()["id"]

    rejected = client.post(
        f"/api/admin/claims/{claim_id}/reject",
        json={"admin_note": "Insufficient identifying detail. Please add a serial number."},
        headers=auth_headers(admin_token),
    )
    assert rejected.status_code == 200, rejected.text
    assert rejected.json()["status"] == "rejected"

    report = client.get(f"/api/reports/{target['id']}", headers=headers).json()
    assert report["status"] == "active"

    mine = client.get("/api/claims/mine", headers=headers).json()
    decided = next(item for item in mine if item["id"] == claim_id)
    assert decided["status"] == "rejected"
    assert "serial number" in decided["admin_note"]


def test_ai_assistance_is_labelled_and_never_approves(client, student_token):
    headers = auth_headers(student_token)
    status = client.get("/api/system/status").json()
    assert status["app"] == "FINDORA"
    assert status["weights"] == {"image": 0.4, "text": 0.3, "location": 0.2, "time": 0.1}
    assert "ownership approval is always performed by an administrator" in status["message"]

    response = client.post(
        "/api/ai/verification-questions",
        json={
            "report_name": "Black iPhone with blue case",
            "category": "Phone",
            "description": "Black phone in a blue case with a mountain wallpaper.",
        },
        headers=headers,
    )
    assert response.status_code == 200
    payload = response.json()
    assert len(payload["questions"]) >= 2
    assert payload["disclaimer"]
    assert "cannot approve" in payload["disclaimer"].lower() or "admin" in payload["disclaimer"].lower()

    suggestion = client.post(
        "/api/ai/suggest-description",
        json={
            "item_type": "found",
            "name": "Blue water bottle",
            "category": "Water Bottle",
            "location": "Library",
        },
        headers=headers,
    )
    assert suggestion.status_code == 200
    assert suggestion.json()["source"]
