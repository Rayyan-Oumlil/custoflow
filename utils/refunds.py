"""Where a return stands: requested, approved, refunded, or refused."""
from datetime import datetime, timezone
from typing import Dict, List, Optional

from utils import supabase_client

NEXT = {"pending": ("approved", "rejected"), "approved": ("processed",)}
SHOWN = "refund_id,order_id,customer_id,amount,reason,status,created_at,updated_at"


def all_refunds() -> List[Dict]:
    if not supabase_client.SUPABASE_ENABLED:
        return []
    return supabase_client.supabase.table("refunds").select(SHOWN).order("created_at", desc=True).execute().data or []


def of_order(order_id: str) -> Optional[Dict]:
    """The latest return of an order."""
    return next((refund for refund in all_refunds() if refund["order_id"] == str(order_id)), None)


def with_refunds(orders: List[Dict]) -> List[Dict]:
    latest = {refund["order_id"]: refund for refund in reversed(all_refunds())}
    return [{**order, "refund": latest[order["order_id"]]} if order.get("order_id") in latest else order for order in orders]


def move(refund_id: str, status: str) -> Dict:
    """Raises LookupError when it does not exist, ValueError when the step is not allowed."""
    refund = next((r for r in all_refunds() if r["refund_id"] == refund_id), None)
    if not refund:
        raise LookupError(f"Refund {refund_id} not found")
    if status not in NEXT.get(refund["status"], ()):
        raise ValueError(f"A return that is {refund['status']} cannot become {status}")
    # The status is part of the filter, so two clicks at once cannot both move it
    moved = supabase_client.supabase.table("refunds").update({"status": status, "updated_at": datetime.now(timezone.utc).isoformat()}) \
        .eq("refund_id", refund_id).eq("status", refund["status"]).execute().data
    if not moved:
        raise ValueError("Someone just changed this return")
    return moved[0]
