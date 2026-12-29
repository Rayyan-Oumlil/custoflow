"""Who answers the customer: the AI, or the person who took over the conversation."""
from typing import Dict, List, Optional

from utils import supabase_client


def open_ticket(session_id: str) -> Optional[Dict]:
    tickets = supabase_client.get_tickets(session_id=session_id)
    return next((t for t in tickets if t.get("status") not in ("closed", "resolved")), None)


def person_took_over(history: List[Dict], ticket: Optional[Dict]) -> bool:
    """While a ticket is open, the first reply from staff moves the conversation to them."""
    return bool(ticket) and any((m.get("metadata") or {}).get("is_human_agent") for m in history)


def ticket_note(ticket: Optional[Dict]) -> str:
    if not ticket:
        return ""
    return (
        f"\n\nTicket {ticket['ticket_id']} is already open for this conversation ({ticket.get('issue')}). "
        "A person from the team will answer in this chat. Keep helping with other questions, "
        "and do not open a second ticket."
    )
