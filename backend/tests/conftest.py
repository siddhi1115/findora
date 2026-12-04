"""Shared pytest fixtures for the FINDORA API test suite.

The suite runs against an isolated SQLite database and upload folder so it never
touches the local demo database. Environment variables are set before the app is
imported because configuration is resolved at import time.
"""

from __future__ import annotations

import os
import shutil
from pathlib import Path

import pytest

TEST_ROOT = Path(__file__).resolve().parent
TEST_DB = TEST_ROOT / "test_findora.db"
TEST_UPLOADS = TEST_ROOT / "test_uploads"

os.environ["DATABASE_URL"] = f"sqlite:///{TEST_DB.as_posix()}"
os.environ["UPLOAD_DIR"] = str(TEST_UPLOADS)
os.environ["SEED_DEMO_DATA"] = "true"
os.environ["SECRET_KEY"] = "findora-test-secret-key"
os.environ["CORS_ORIGIN_REGEX"] = r"https://.*\.vercel\.app"
os.environ["ALLOW_MODEL_DOWNLOAD"] = "false"
os.environ["EMBEDDING_BACKEND"] = "auto"

from fastapi.testclient import TestClient  # noqa: E402

from app.database import engine  # noqa: E402
from app.main import app  # noqa: E402


@pytest.fixture(scope="session")
def client():
    TEST_DB.unlink(missing_ok=True)
    shutil.rmtree(TEST_UPLOADS, ignore_errors=True)
    with TestClient(app) as test_client:
        yield test_client
    engine.dispose()
    TEST_DB.unlink(missing_ok=True)
    shutil.rmtree(TEST_UPLOADS, ignore_errors=True)


def login(client: TestClient, email: str, password: str) -> str:
    response = client.post("/api/auth/login", json={"email": email, "password": password})
    assert response.status_code == 200, response.text
    return response.json()["access_token"]


def auth_headers(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture(scope="session")
def admin_token(client):
    return login(client, "admin@findora.edu", "Admin@123")


@pytest.fixture(scope="session")
def student_token(client):
    return login(client, "student@findora.edu", "Student@123")
