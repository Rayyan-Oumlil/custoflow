"""Two visitors never see each other's data. Needs a real database:

    docker compose -f tests/stack.yml run --rm tests
"""
import base64
import io
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from api import server
from utils import photos, reply_draft, supabase_client
from utils.workspace import set_workspace

pytestmark = pytest.mark.skipif(not supabase_client.SUPABASE_ENABLED, reason="needs a database (tests/stack.yml)")


@pytest.fixture(scope="module")
def client():
    return TestClient(server.app)


def visitor():
    return {"X-Visitor-Id": str(uuid4())}


@pytest.fixture
def replies(monkeypatch):
    """What the AI receives, with a canned answer: no model is called."""
    seen = []

    async def run_claude(message, history, note=""):
        seen.append({"message": message, "history": history, "note": note})
        return "Canned reply", "order_agent"

    from agents import claude_agent
    monkeypatch.setattr(claude_agent, "run_claude", run_claude)
    monkeypatch.setattr(server.settings, "llm_provider", "claude")
    return seen


def chat(client, headers, message, session="session_maya_track"):
    reply = client.post("/chat", headers=headers, json={
        "message": message, "user_id": "user_cust_001", "session_id": session, "customer_id": "cust_001"})
    assert reply.status_code == 200, reply.text
    return reply.json()


def texts(client, headers, session="session_maya_track"):
    history = client.get(f"/history/user_cust_001?session_id={session}", headers=headers).json()
    return [m["content"] for m in history]


def test_a_new_visitor_starts_with_the_demo_data(client):
    headers = visitor()
    assert client.get("/orders", headers=headers).json()["count"] == 13
    assert client.get("/tickets", headers=headers).json()["count"] == 7
    assert len(texts(client, headers)) == 4


def test_a_message_is_only_visible_to_its_visitor(client, replies):
    first, second = visitor(), visitor()
    chat(client, first, "private words of the first visitor")
    assert "private words of the first visitor" in texts(client, first)
    assert len(texts(client, second)) == 4


def test_a_cancelled_order_stays_with_its_visitor(client):
    from tools.order_modification_tool import cancel_order
    first, second = visitor(), visitor()
    client.get("/orders", headers=first)
    set_workspace(first["X-Visitor-Id"])
    assert cancel_order("48377")["status"] == "success"
    assert client.get("/orders/48377", headers=first).json()["order"]["status"] == "cancelled"
    assert client.get("/orders/48377", headers=second).json()["order"]["status"] == "processing"


@pytest.mark.parametrize("value", [None, "", "seed", "legacy", "1; drop table orders"])
def test_the_template_cannot_be_opened(client, value):
    headers = {} if value is None else {"X-Visitor-Id": value}
    assert client.get("/orders", headers=headers).status_code == 400


def test_without_a_workspace_the_database_returns_nothing():
    from supabase import create_client
    bare = create_client(supabase_client.SUPABASE_URL, supabase_client.SUPABASE_KEY)
    assert bare.table("messages").select("*").execute().data == []


def test_the_message_is_kept_when_the_ai_fails(client, replies, monkeypatch):
    from agents import claude_agent

    working = claude_agent.run_claude

    async def fail(*args):
        raise RuntimeError("model down")

    monkeypatch.setattr(claude_agent, "run_claude", fail)
    headers = visitor()
    reply = client.post("/chat", headers=headers, json={
        "message": "do not lose this", "user_id": "user_cust_001", "session_id": "session_maya_track"})
    assert reply.status_code == 500
    assert texts(client, headers)[-1] == "do not lose this"

    monkeypatch.setattr(claude_agent, "run_claude", working)
    chat(client, headers, "do not lose this")
    assert texts(client, headers)[-2:] == ["do not lose this", "Canned reply"]
    assert texts(client, headers).count("do not lose this") == 1


def test_the_ai_keeps_helping_until_a_person_replies(client, replies, monkeypatch):
    from tools import ticket_tool
    monkeypatch.setattr(ticket_tool, "_summarize_in_background", lambda *args: None)
    headers = visitor()
    client.get("/orders", headers=headers)
    set_workspace(headers["X-Visitor-Id"])
    ticket = ticket_tool.create_ticket("Wants a person", "cust_001", session_id="session_maya_track", user_id="user_cust_001")
    assert ticket["status"] == "success"
    again = ticket_tool.create_ticket("Again", "cust_001", session_id="session_maya_track", user_id="user_cust_001")
    assert again["ticket_id"] == ticket["ticket_id"]

    assert chat(client, headers, "Merci, et ma livraison ?")["response"] == "Canned reply"
    assert ticket["ticket_id"] in replies[-1]["note"]

    sent = client.post(f"/tickets/{ticket['ticket_id']}/message", headers=headers, json={"message": "Hi, this is Alex"})
    assert sent.status_code == 200, sent.text
    asked = len(replies)
    assert chat(client, headers, "Bonjour Alex")["agent_used"] == "waiting_for_person"
    assert len(replies) == asked
    assert texts(client, headers)[-2:] == ["Hi, this is Alex", "Bonjour Alex"]

    client.put(f"/tickets/{ticket['ticket_id']}/status", headers=headers, json={"status": "resolved"})
    assert chat(client, headers, "One more thing")["response"] == "Canned reply"


def test_a_refund_request_is_recorded(client):
    from tools.order_modification_tool import request_refund
    headers = visitor()
    client.get("/orders", headers=headers)
    set_workspace(headers["X-Visitor-Id"])
    assert request_refund("47102", "Changed my mind")["status"] == "success"
    assert supabase_client.supabase.table("refunds").select("order_id").eq("customer_id", "cust_001").execute().data == [{"order_id": "47102"}]
    order = client.get("/orders/47102", headers=headers).json()["order"]
    assert "Changed my mind" in str(order["notes"])


def test_a_summary_can_be_saved_twice(client):
    headers = visitor()
    client.get("/orders", headers=headers)
    set_workspace(headers["X-Visitor-Id"])
    from utils.supabase_client import get_session_summaries, save_conversation_summary
    for text in ("first", "second"):
        save_conversation_summary(
            summary_key="k", user_id="u", session_id="session_maya_track", summary=text, key_points={},
            sentiment={}, action_items=[], next_steps=[], summary_length="medium", ticket_id=None)
    assert [s["summary"] for s in get_session_summaries("session_maya_track")] == ["second"]


def test_cancelling_a_request_keeps_the_chat_open(client, replies):
    from tools.ticket_modification_tool import cancel_ticket
    headers = visitor()
    client.get("/orders", headers=headers)
    set_workspace(headers["X-Visitor-Id"])
    daniel = next(t for t in supabase_client.get_tickets() if t["customer_id"] == "cust_002")
    assert cancel_ticket(daniel["ticket_id"])["status"] == "success"
    assert supabase_client.get_session(daniel["session_id"])["is_active"] is True


def test_a_long_chat_shows_its_newest_messages(client):
    headers = visitor()
    client.get("/orders", headers=headers)
    set_workspace(headers["X-Visitor-Id"])
    for number in range(55):
        supabase_client.add_message("user_cust_001", "session_maya_track", "user", f"message {number}")
    shown = texts(client, headers)
    assert len(shown) == 50 and shown[-1] == "message 54"


def test_writing_in_an_existing_chat_keeps_its_name(client, replies):
    headers = visitor()
    chat(client, headers, "Hello again")
    sessions = client.get("/sessions/by-customer/cust_001", headers=headers).json()
    assert "Maya Tremblay · Where are my headphones?" in [s["name"] for s in sessions]


def photo_url():
    out = io.BytesIO()
    Image.new("RGB", (60, 40), "red").save(out, "PNG")
    return "data:image/png;base64," + base64.b64encode(out.getvalue()).decode()


def test_a_photo_reaches_the_ai_as_text_and_only_its_visitor(client, replies, monkeypatch):
    asked = []
    monkeypatch.setattr(photos, "ask_claude", lambda prompt, image: asked.append(image) or "A cracked screen.")
    headers = visitor()
    body = {"message": "It arrived like this", "user_id": "user_cust_001", "session_id": "session_maya_track",
            "customer_id": "cust_001", "photo": photo_url()}
    assert client.post("/chat", headers=headers, json=body).status_code == 200
    assert "A cracked screen." in replies[-1]["message"]

    history = client.get("/history/x?session_id=session_maya_track", headers=headers).json()
    sent = next(m for m in history if m["content"] == "It arrived like this")
    assert sent["metadata"]["photo_shows"] == "A cracked screen."
    shown = client.get(f"/attachments/{sent['metadata']['photo']}", headers=headers)
    assert shown.headers["content-type"] == "image/jpeg" and shown.content[:2] == b"\xff\xd8"
    assert client.get(f"/attachments/{sent['metadata']['photo']}", headers=visitor()).status_code == 404

    chat(client, headers, "And now?")
    assert "A cracked screen." in str(replies[-1]["history"]) and len(asked) == 1
    assert client.post("/chat", headers=headers, json={**body, "photo": "data:image/png;base64,AAAA"}).status_code == 400


def test_a_photo_is_kept_when_the_ai_fails(client, replies, monkeypatch):
    def fail(*args):
        raise RuntimeError("model down")

    headers = visitor()
    body = {"message": "Look", "user_id": "user_cust_001", "session_id": "session_maya_track", "photo": photo_url()}
    monkeypatch.setattr(photos, "ask_claude", fail)
    assert client.post("/chat", headers=headers, json=body).status_code == 500
    monkeypatch.setattr(photos, "ask_claude", lambda *args: "A box.")
    assert client.post("/chat", headers=headers, json=body).status_code == 200
    set_workspace(headers["X-Visitor-Id"])
    assert len(supabase_client.supabase.table("attachments").select("attachment_id").execute().data) == 1


def test_a_return_moves_step_by_step_and_the_agent_sees_it(client):
    from tools.order_modification_tool import request_refund
    from tools.order_tool import get_customer_orders, lookup_order
    headers = visitor()
    seeded = {r["order_id"]: r for r in client.get("/refunds", headers=headers).json()}
    assert seeded["47688"]["status"] == "pending"
    url = f"/refunds/{seeded['47688']['refund_id']}/status"
    assert client.put(url, headers=headers, json={"status": "processed"}).status_code == 409
    assert client.put(url, headers=headers, json={"status": "approved"}).status_code == 200
    assert client.put("/refunds/nope/status", headers=headers, json={"status": "approved"}).status_code == 404
    set_workspace(headers["X-Visitor-Id"])
    assert lookup_order("47688")["order"]["refund"]["status"] == "approved"
    assert get_customer_orders("cust_006")["orders"][0]["refund"]["status"] == "approved"
    assert request_refund("47688", "again")["status"] == "error"
    assert client.put(url, headers=headers, json={"status": "processed"}).status_code == 200
    assert client.get("/orders/47688", headers=headers).json()["order"]["refund"]["status"] == "processed"


def test_staff_get_a_draft_that_is_not_sent(client, monkeypatch):
    prompts = []
    monkeypatch.setattr(reply_draft, "ask_claude", lambda prompt: prompts.append(prompt) or " Hello Thomas ")
    headers = visitor()
    ticket = next(t for t in client.get("/tickets", headers=headers).json()["tickets"] if t["customer_id"] == "cust_006")
    before = texts(client, headers, "session_thomas_refund")
    assert client.post(f"/tickets/{ticket['ticket_id']}/draft", headers=headers).json() == {"draft": "Hello Thomas"}
    assert "47688" in prompts[0] and "leaks from the bottom" in prompts[0] and "30 days of delivery" in prompts[0]
    assert texts(client, headers, "session_thomas_refund") == before
    assert client.post("/tickets/nope/draft", headers=headers).status_code == 404


def test_a_conversation_has_one_rating_and_counts_in_the_overview(client):
    headers = visitor()
    before = client.get("/analytics/insights", headers=headers).json()
    for helped in (True, False):
        body = {"session_id": "session_maya_track", "helped": helped}
        assert client.post("/ratings", headers=headers, json=body).status_code == 200
    after = client.get("/analytics/insights", headers=headers).json()
    assert (after["ratings"], after["helped"]) == (before["ratings"] + 1, before["helped"])
    topics = {row["topic"]: row for row in after["topics"]}
    assert sum(row["chats"] for row in after["topics"]) == 14
    assert topics["payment"] == {"topic": "payment", "chats": 1, "to_person": 1}
    assert client.post("/ratings", headers=headers, json={"session_id": "nope", "helped": True}).status_code == 404
