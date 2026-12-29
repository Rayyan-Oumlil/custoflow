"""Ticket Creation and Status Lookup Tool"""
from typing import Dict, Optional
from datetime import datetime
import uuid
import contextvars
import json
from pathlib import Path
import threading

# Ticket storage file
TICKETS_FILE = Path(__file__).parent.parent / "data" / "tickets.json"

# Global context storage for ticket creation (session_id, user_id)
# Key: request_id (unique per request), Value: dict with session_id and user_id
_ticket_contexts = {}
_context_lock = threading.Lock()


# Ticket Storage with Persistence
def load_tickets() -> Dict[str, Dict]:
    """Load tickets from JSON file."""
    if TICKETS_FILE.exists():
        try:
            with open(TICKETS_FILE, "r", encoding="utf-8") as f:
                data = json.load(f)
                # Convert list to dict if needed (for backward compatibility)
                if isinstance(data, list):
                    return {t["ticket_id"]: t for t in data}
                elif isinstance(data, dict):
                    return data
        except Exception as e:
            print(f"Error loading tickets: {e}")
    return {}


def save_tickets(tickets: Dict[str, Dict]):
    """Save tickets to JSON file."""
    try:
        TICKETS_FILE.parent.mkdir(parents=True, exist_ok=True)
        # Simple write with flush (atomic write not needed for test environment)
        with open(TICKETS_FILE, "w", encoding="utf-8") as f:
            json.dump(tickets, f, indent=2, ensure_ascii=False)
            f.flush()
            try:
                import os
                os.fsync(f.fileno()) # Force write to disk if available
            except (AttributeError, OSError):
                pass # os.fsync not available on all systems
    except Exception as e:
        print(f"Error saving tickets: {e}")


# Private aliases for backward compatibility
_load_tickets = load_tickets
_save_tickets = save_tickets


# Load tickets on module import
_TICKETS = load_tickets()


def create_ticket(issue: str, customer_id: Optional[str] = None, priority: str = "normal", session_id: Optional[str] = None, user_id: Optional[str] = None) -> Dict[str, any]:
    """
    Create an escalation ticket for customer support.

    This tool creates a support ticket when an issue needs to be escalated
    to a human agent. Tickets are assigned unique IDs and tracked for resolution.

    Args:
        issue: One short sentence (at most 100 characters) in the customer's language that names the
            problem and the order number, for example "Damaged parcel, order 48213". It is the title of
            the request in the staff inbox: no customer ID, no price, no tracking number, no history
        customer_id: Optional customer ID (if available)
        priority: Ticket priority - "low", "normal", "high", or "urgent"
        session_id: Optional session ID to link ticket to conversation
        user_id: Optional user ID to link ticket to user

    Returns:
        Dictionary with status and ticket information:
        - Success: {"status": "success", "ticket_id": "...", "message": "..."}
        - Error: {"status": "error", "error_message": "..."}
    """
    if not issue or not issue.strip():
        return {
            "status": "error",
            "error_message": "Issue description cannot be empty"
        }
    if priority.lower() not in ("low", "normal", "high", "urgent"):
        priority = "normal"
    priority = priority.lower()

    # Only this request's own context: never another session's
    from utils.request_context import get_request_context
    ctx = get_request_context()
    session_id = session_id or ctx.get("session_id")
    user_id = user_id or ctx.get("user_id")
    customer_id = customer_id or ctx.get("customer_id")

    from utils import supabase_client
    try:
        if supabase_client.SUPABASE_ENABLED:
            result = supabase_client.create_ticket(issue.strip(), customer_id, priority, session_id, user_id)
        else:
            result = _create_json_ticket(issue.strip(), customer_id, priority, session_id, user_id)
    except Exception as e:
        print(f"[TICKET] Error creating ticket: {e}")
        return {
            "status": "error",
            "error_message": f"Error creating ticket: {str(e)}"
        }

    if result.get("status") == "success" and not result.get("existing") and session_id and user_id:
        _summarize_in_background(user_id, session_id, result["ticket_id"], issue)
    return result


def _create_json_ticket(issue: str, customer_id: Optional[str], priority: str,
                        session_id: Optional[str], user_id: Optional[str]) -> Dict[str, any]:
    global _TICKETS
    _TICKETS = load_tickets()
    active = [
        t for t in _TICKETS.values()
        if session_id and t.get("session_id") == session_id and t.get("status", "").lower() not in ("closed", "resolved")
    ]
    if active:
        ticket_id = active[0]["ticket_id"]
        return {
            "status": "success",
            "ticket_id": ticket_id,
            "message": f"Ticket {ticket_id} already exists for this session. Only one active ticket per session is allowed.",
            "existing": True
        }
    ticket_id = f"TICKET-{uuid.uuid4().hex[:8].upper()}"
    _TICKETS[ticket_id] = {
        "ticket_id": ticket_id,
        "customer_id": customer_id or "unknown",
        "issue": issue,
        "priority": priority,
        "status": "open",
        "created_at": datetime.now().isoformat(),
        **({"session_id": session_id} if session_id else {}),
        **({"user_id": user_id} if user_id else {}),
    }
    save_tickets(_TICKETS)
    return {
        "status": "success",
        "ticket_id": ticket_id,
        "message": f"Ticket {ticket_id} has been created."
    }


def _summarize_in_background(user_id: str, session_id: str, ticket_id: str, issue: str) -> None:
    """The summary is for staff and takes another AI call: the customer must not wait for it."""
    def run():
        from utils.conversation_summarizer import ConversationSummarizer
        result = ConversationSummarizer().generate_summary(
            user_id=user_id, session_id=session_id, ticket_id=ticket_id,
            summary_length="short", ticket_issue=issue,
        )
        if result.get("status") != "success":
            print(f"[SUMMARY] No summary for ticket {ticket_id}: {result.get('error_message')}")

    # A new thread starts with an empty context: copy it, or the summary has no workspace
    threading.Thread(target=contextvars.copy_context().run, args=(run,), daemon=True).start()


def get_ticket_status(ticket_id: str) -> Dict[str, any]:
    """
    Get the status of an existing ticket.

    Args:
        ticket_id: The ticket ID to look up

    Returns:
        Dictionary with ticket status information
    """
    try:
        global _TICKETS
        import time

        ticket_id = str(ticket_id).strip()

        from utils import supabase_client
        if supabase_client.SUPABASE_ENABLED:
            ticket = next((t for t in supabase_client.get_tickets() if t.get("ticket_id") == ticket_id), None)
            if ticket:
                return {"status": "success", "ticket": ticket}
            return {"status": "error", "error_message": f"Ticket {ticket_id} not found"}

        ticket = _TICKETS.get(ticket_id)
        if ticket:
            return {
                "status": "success",
                "ticket": ticket
            }

        # Reload from file to get latest (important in parallel test environments)
        # Try multiple times in case file is being written (common in parallel test environments)
        max_retries = 5
        for attempt in range(max_retries):
            _TICKETS = load_tickets() # Reload to get latest

            # Check in-memory cache after reload
            ticket = _TICKETS.get(ticket_id)
            if ticket:
                return {
                    "status": "success",
                    "ticket": ticket
                }

            # If not found and not last attempt, wait a bit for file to be written
            if attempt < max_retries - 1:
                time.sleep(0.05) # 50ms delay (increased for parallel test environments)

        # Ticket not found after retries
        return {
            "status": "error",
            "error_message": f"Ticket {ticket_id} not found"
        }

    except Exception as e:
        return {
            "status": "error",
            "error_message": f"Error looking up ticket: {str(e)}"
        }


def get_all_tickets() -> Dict[str, Dict]:
    """Get all tickets (from the database, or the JSON file when there is none)."""
    from utils import supabase_client
    if supabase_client.SUPABASE_ENABLED:
        return {t["ticket_id"]: t for t in supabase_client.get_tickets()}
    global _TICKETS
    _TICKETS = load_tickets()
    return _TICKETS


def set_ticket_context(session_id: Optional[str] = None, user_id: Optional[str] = None, request_id: Optional[str] = None):
    """
    Set context for ticket creation.
    This allows tools to access session_id and user_id without passing them explicitly.

    Args:
        session_id: Session identifier
        user_id: User identifier
        request_id: Optional unique request identifier (if None, uses session_id as key)
    """
    key = request_id or session_id or "default"
    with _context_lock:
        _ticket_contexts[key] = {
            "session_id": session_id,
            "user_id": user_id
        }


def get_ticket_context(request_id: Optional[str] = None, session_id: Optional[str] = None) -> Dict:
    """
    Get context for ticket creation.

    Args:
        request_id: Optional request identifier
        session_id: Optional session identifier (used as fallback key)

    Returns:
        Dict with session_id and user_id, or empty dict
    """
    if not request_id and not session_id:
        from utils.request_context import get_request_context
        return get_request_context()
    key = request_id or session_id
    with _context_lock:
        return _ticket_contexts.get(key, {})


def clear_ticket_context(request_id: Optional[str] = None, session_id: Optional[str] = None):
    """
    Clear context for ticket creation.

    Args:
        request_id: Optional request identifier
        session_id: Optional session identifier (used as fallback key)
    """
    key = request_id or session_id or "default"
    with _context_lock:
        if key in _ticket_contexts:
            del _ticket_contexts[key]

