"""The Claude path must offer what the Gemini agents offer, and nothing more."""
from google.adk.tools import FunctionTool

from agents import claude_agent
from agents.order_agent import order_agent
from agents.orchestrator_agent import orchestrator_agent
from tools.faq_tool import read_faq
from tools.order_tool import get_customer_orders, lookup_order
from utils.request_context import clear_request_context, set_request_context


def test_every_adk_tool_is_exposed():
    options = claude_agent._options()
    for agent in (orchestrator_agent, *claude_agent.SPECIALISTS):
        for t in agent.tools:
            if isinstance(t, FunctionTool):
                assert f"mcp__custoflow__{t.func.__name__}" in options.allowed_tools
    assert set(options.agents) == {a.name for a in claude_agent.SPECIALISTS}
    assert options.agents["order_agent"].prompt == order_agent.instruction


def test_customer_text_cannot_reach_the_machine():
    options = claude_agent._options()
    assert options.tools == ["Agent"]
    assert options.setting_sources == []
    assert options.strict_mcp_config is True
    assert options.permission_mode == "dontAsk"


def test_model_cannot_choose_the_customer():
    assert claude_agent._schema(get_customer_orders)["properties"] == {}
    assert claude_agent._schema(lookup_order)["required"] == ["order_id"]


def test_prompts_state_the_signed_in_customer():
    set_request_context("s1", "u1", "cust_001")
    try:
        options = claude_agent._options()
    finally:
        clear_request_context()
    prompts = [options.system_prompt, *(agent.prompt for agent in options.agents.values())]
    assert all("signed in as cust_001" in prompt for prompt in prompts)


def test_nobody_is_asked_for_a_file_the_chat_cannot_take():
    options = claude_agent._options()
    prompts = [options.system_prompt, *(agent.prompt for agent in options.agents.values())]
    assert "text only" in options.system_prompt
    assert not any("upload" in prompt.lower() for prompt in prompts)
    assert "photo" not in str(read_faq()).lower()
