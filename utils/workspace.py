"""Which visitor's private copy of the demo data this request works on.

The site gives each browser a random ID and sends it as X-Visitor-Id. Every
database call carries it, and Postgres only returns rows of that workspace
(row-level security, scripts/workspaces.sql), so no query can forget the filter.
"""
from contextvars import ContextVar
from typing import Optional
from uuid import UUID

_workspace: ContextVar[Optional[str]] = ContextVar("cf_workspace", default=None)


def set_workspace(visitor_id: str) -> str:
    """Raises ValueError unless visitor_id is a UUID, so the shared template can never be selected."""
    workspace = str(UUID(visitor_id))
    _workspace.set(workspace)
    return workspace


def current_workspace() -> Optional[str]:
    return _workspace.get()
