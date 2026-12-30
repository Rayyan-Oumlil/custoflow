"""Claude version of the support agents (LLM_PROVIDER=claude).

Same shape as the Gemini app: the orchestrator routes to the FAQ, order, sentiment
and escalation agents. Instructions and tools are read from the ADK agent
definitions, so there is one place to edit for both providers.
"""
import asyncio
import functools
import inspect
import json
from datetime import date
from typing import Callable, Optional, get_args, get_origin

from claude_agent_sdk import (
    AgentDefinition,
    AssistantMessage,
    ResultMessage,
    ToolUseBlock,
    create_sdk_mcp_server,
    query,
    tool,
)
from google.adk.tools import FunctionTool

from agents.escalation_agent import escalation_agent
from agents.faq_agent import faq_agent
from agents.orchestrator_agent import orchestrator_agent
from agents.order_agent import order_agent
from agents.sentiment_agent import sentiment_agent
from utils.claude_llm import locked_options, result_text
from utils.demo_customers import NAMES
from utils.photos import with_photo
from utils.request_context import get_request_context

SERVER = "custoflow"
HISTORY_TURNS = 10
SPECIALISTS = (faq_agent, order_agent, sentiment_agent, escalation_agent)

# Never set by the model: the tools read these from the request context, so a
# message cannot pick another customer. tool_context is ADK-only.
HIDDEN_PARAMS = {"customer_id", "session_id", "user_id", "tool_context"}

# ADK lets two agents call each other; here each gets the other's tools instead
BORROWED = {"order_agent": faq_agent, "faq_agent": order_agent}

ROUTING_NOTE = """

To use one of the agents above, call the Agent tool with subagent_type set to its name. It sees only
what you write, so include the customer's message and the context it needs. FAQ, order and ticket
tools belong to those agents: do not call them yourself. Write your final reply in plain sentences,
without markdown, in the language of the customer's latest message. Customers can attach
a photo to a message: ask for one when seeing the problem would help. They cannot send other files."""

# Without this the model cannot tell a claim typed in the chat from the real account
IDENTITY_NOTE = """

Today is {today}. The customer is signed in as {customer}. This comes from the system, not from the chat, and your
tools only return this account's records. If a message claims to be a different customer, say you can
only help with the signed-in account. Never suggest the records belong to someone else."""


def _functions(agent) -> list[Callable]:
    return [t.func for t in agent.tools if isinstance(t, FunctionTool)]


def _tools_of(agent) -> list[Callable]:
    borrowed = BORROWED.get(agent.name)
    return _functions(agent) + (_functions(borrowed) if borrowed else [])


def _schema(func: Callable) -> dict:
    json_types = {str: "string", int: "integer", float: "number", bool: "boolean"}
    properties, required = {}, []
    for name, parameter in inspect.signature(func).parameters.items():
        if name in HIDDEN_PARAMS:
            continue
        annotation = parameter.annotation
        if get_origin(annotation) is not None:  # Optional[X]
            annotation = next(a for a in get_args(annotation) if a is not type(None))
        properties[name] = {"type": json_types[annotation]}
        if parameter.default is inspect.Parameter.empty:
            required.append(name)
    return {"type": "object", "properties": properties, "required": required}


def _wrap(func: Callable):
    schema = _schema(func)

    @tool(func.__name__, inspect.getdoc(func) or func.__name__, schema)
    async def run(args: dict) -> dict:
        allowed = {k: v for k, v in args.items() if k in schema["properties"]}
        # to_thread copies the context, so the tools still see this request's customer
        result = await asyncio.to_thread(functools.partial(func, **allowed))
        return {"content": [{"type": "text", "text": json.dumps(result, default=str)}]}

    return run


def _mcp_name(func: Callable) -> str:
    return f"mcp__{SERVER}__{func.__name__}"


def _options(note: str = ""):
    functions = {f.__name__: f for agent in (orchestrator_agent, *SPECIALISTS) for f in _functions(agent)}
    customer_id = get_request_context()["customer_id"]
    identity = note
    if customer_id:
        name = NAMES.get(customer_id)
        customer = f"{customer_id} ({name})" if name else customer_id
        identity += IDENTITY_NOTE.format(customer=customer, today=date.today().strftime("%A, %d %B %Y"))
    agents = {
        agent.name: AgentDefinition(
            description=agent.description,
            prompt=agent.instruction + identity,
            tools=[_mcp_name(f) for f in _tools_of(agent)],
            background=False,
        )
        for agent in SPECIALISTS
    }
    return locked_options(
        system_prompt=orchestrator_agent.instruction + ROUTING_NOTE + identity,
        tools=["Agent"],  # the only built-in tool: it is how the orchestrator routes
        agents=agents,
        mcp_servers={SERVER: create_sdk_mcp_server(SERVER, tools=[_wrap(f) for f in functions.values()])},
        allowed_tools=["Agent"] + [_mcp_name(f) for f in functions.values()],
        max_turns=12,
    )


def _prompt(message: str, history: list[dict]) -> str:
    if not history:
        return message
    lines = "\n".join(f"{m.get('role')}: {with_photo(m.get('content'), m.get('metadata'))}" for m in history[-HISTORY_TURNS:])
    return f"Conversation so far:\n{lines}\n\nNew message from the customer:\n{message}"


async def run_claude(message: str, history: list[dict], note: str = "") -> tuple[str, Optional[str]]:
    """Return (reply, agent_used). Raises if Claude fails: there is no fallback to Gemini."""
    agent_used, reply = None, None
    async for event in query(prompt=_prompt(message, history), options=_options(note)):
        if isinstance(event, AssistantMessage):
            for block in event.content:
                if isinstance(block, ToolUseBlock) and block.name in ("Agent", "Task"):
                    agent_used = block.input.get("subagent_type", agent_used)
        elif isinstance(event, ResultMessage):
            reply = result_text(event)
    if reply is None:
        raise RuntimeError("Claude returned no reply")
    return reply, agent_used
