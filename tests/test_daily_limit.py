"""The shared daily cap refuses AI work before any model is called."""
import pytest
from fastapi.testclient import TestClient

from api import server
from utils.rate_limiter import RateLimiter


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setattr(server, "daily_limiter", RateLimiter(max_requests=0, window_seconds=86400))
    return TestClient(server.app)


def test_chat_is_refused_once_the_daily_limit_is_reached(client):
    reply = client.post("/chat", json={"message": "hello", "user_id": "limit_user"})
    assert reply.status_code == 429
    assert reply.json()["detail"] == server.DAILY_LIMIT_MESSAGE


def test_document_analysis_counts_towards_the_same_limit(client):
    reply = client.post("/documents/analyze", files={"file": ("a.png", b"x", "image/png")})
    assert reply.status_code == 429
