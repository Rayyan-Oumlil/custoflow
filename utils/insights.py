"""What customers ask about, and whether the chats helped. Counted from the stored chats, without AI."""
import re
from collections import Counter
from typing import Dict, List

from utils import supabase_client

# First match wins, so the specific topics come before delivery
TOPICS = {
    "address": r"\badd?ress",
    "payment": r"\bcharged\b|\bpayments?\b|\bpaid\b|\bcard\b|\binvoice|\bfactur|\bpaiement|\bcarte\b|\bdébit",
    "damaged": r"damag|broken|\bleak|defect|\bstick|doesn'?t work|not working|won'?t|endommag|cassé|\bbris|défectueu|\bfuit|marche pas|fonctionne pas",
    "return": r"\breturn|refund|money back|send (it|them) back|\bretour|rembours|renvoyer",
    "delivery": r"\bwhere|\btrack|deliver|\barriv|\bship|parcel|\boù\b|\bsuivi|livrais|livré|\bcolis|expédi|reçoi",
    "person": r"\bperson\b|\bhuman\b|\bagent\b|\bhumain|une personne|conseiller",
}


def topic_of(messages: List[str]) -> str:
    """The topic of the first message that has one."""
    for text in messages:
        for topic, pattern in TOPICS.items():
            if re.search(pattern, text, re.IGNORECASE):
                return topic
    return "other"


def rate(session: Dict, helped: bool) -> None:
    """One rating per conversation: a second one replaces the first."""
    supabase_client.supabase.table("feedback").upsert({
        "feedback_id": f"rating_{session['session_id']}", "session_id": session["session_id"],
        "user_id": session["user_id"], "feedback_type": "rating", "rating": 5 if helped else 1,
    }, on_conflict="workspace,feedback_id").execute()


def overview() -> Dict:
    db = supabase_client.supabase
    asked: Dict[str, List[str]] = {}
    for row in db.table("messages").select("session_id,content").eq("role", "user").order("id").execute().data:
        asked.setdefault(row["session_id"], []).append(row["content"])
    handed_over = {row["session_id"] for row in db.table("tickets").select("session_id").execute().data}
    ratings = [row["rating"] for row in db.table("feedback").select("rating").execute().data if row["rating"]]

    topics = {session: topic_of(texts) for session, texts in asked.items()}
    chats = Counter(topics.values())
    to_person = Counter(topic for session, topic in topics.items() if session in handed_over)
    return {
        "topics": [{"topic": topic, "chats": count, "to_person": to_person[topic]} for topic, count in chats.most_common()],
        "ratings": len(ratings),
        "helped": sum(rating >= 4 for rating in ratings),
    }
