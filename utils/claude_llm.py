"""Shared Claude settings, and a one-shot call for features outside the chat agents.

Claude runs through the Claude Agent SDK, which signs in with CLAUDE_CODE_OAUTH_TOKEN
(from `claude setup-token`), ANTHROPIC_API_KEY, or the local Claude Code login.
"""
import asyncio
import base64
import tempfile
from concurrent.futures import ThreadPoolExecutor
from typing import Optional

from claude_agent_sdk import ClaudeAgentOptions, ResultMessage, query

from config.settings import settings


def locked_options(**overrides) -> ClaudeAgentOptions:
    """Customer text reaches these calls: no built-in shell/file/web tools, and no
    settings, plugins or MCP servers from the machine."""
    options = dict(
        model=settings.claude_model,
        tools=[],
        strict_mcp_config=True,
        setting_sources=[],
        permission_mode="dontAsk",
        cwd=tempfile.gettempdir(),
    )
    return ClaudeAgentOptions(**{**options, **overrides})


class AiLimitReached(RuntimeError):
    """The Claude plan is used up for now. Retrying at once cannot help."""


def result_text(event: ResultMessage) -> str:
    if event.is_error and event.api_error_status == 429:
        raise AiLimitReached(event.result)
    if event.is_error or not event.result:
        raise RuntimeError(f"Claude request failed ({event.subtype}): {event.result}")
    return event.result


async def _ask(prompt: str, image: Optional[tuple[bytes, str]]) -> str:
    content = [{"type": "text", "text": prompt}]
    if image:
        data, media_type = image
        source = {"type": "base64", "media_type": media_type, "data": base64.b64encode(data).decode()}
        content.insert(0, {"type": "image", "source": source})

    async def messages():
        yield {"type": "user", "message": {"role": "user", "content": content}, "parent_tool_use_id": None}

    reply = None
    async for event in query(prompt=messages(), options=locked_options(max_turns=1)):
        if isinstance(event, ResultMessage):
            reply = result_text(event)
    if reply is None:
        raise RuntimeError("Claude returned no reply")
    return reply


def ask_claude(prompt: str, image: Optional[tuple[bytes, str]] = None) -> str:
    """Blocking call, usable from sync code even when an event loop is already running."""
    with ThreadPoolExecutor(max_workers=1) as pool:
        return pool.submit(asyncio.run, _ask(prompt, image)).result(timeout=90)
