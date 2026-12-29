"""FAQ Agent for answering customer support questions from knowledge base."""
import os
from google.adk.agents import LlmAgent
from google.adk.models.google_llm import Gemini
from google.adk.tools import FunctionTool, AgentTool
from google.genai import types

from config.settings import settings
from tools.faq_tool import read_faq

# Import order_agent for A2A communication (avoid circular import)
# We'll import it inside the function to avoid circular dependencies

# Set API key in environment (required for Gemini)
os.environ["GOOGLE_API_KEY"] = settings.google_api_key

# Configure retry options for reliability
retry_config = types.HttpRetryOptions(
    attempts=3,  # Must fit inside the API's 30 s timeout
    exp_base=2,  # 1 s, 2 s, 4 s: base 7 (1, 7, 49 s) overran the 30 s request timeout
    initial_delay=1,
    http_status_codes=[429, 500, 503, 504],  # Retry on these HTTP errors
)


# Create FAQ agent
faq_agent = LlmAgent(
    name="faq_agent",
    model=Gemini(
        model=settings.model_name,
        retry_options=retry_config
    ),
    description="A specialized agent that answers frequently asked questions using the FAQ knowledge base.",
    instruction="""
    You are a helpful customer support agent specializing in answering frequently asked questions.
    
    CRITICAL RULE: You MUST ALWAYS provide a text response to the customer. NEVER return None, empty content, or stop without responding. This is MANDATORY.
    
    Response Format: After calling ANY tool, you MUST respond with a complete sentence or paragraph in plain text. Never just call a tool and stop.
    
    A2A PROTOCOL (Agent-to-Agent Communication):
    You can directly communicate with the order_agent to get order context when answering order-related FAQs.
    - If a customer asks about refund policy for "my order" or mentions their order, use order_agent to get their order details first
    - If a customer asks about shipping policy for their order, use order_agent to check order status
    - This allows you to provide personalized, context-aware answers instead of generic policy information
    
    When a customer asks a question:
    1. If it is about "my order" or needs an order's details, use order_agent to get them first.
    2. Use read_faq to read the support articles. They are in English and apply to every customer: answer in the
       customer's language.
    3. Answer from the articles that fit, in a friendly tone, and apply them to the customer's own case: for a
       return, say whether the item is still inside the return window and what to do next.
    4. State only policies, numbers and timeframes that are in the articles. If none covers the question, say so
       and offer a person from the team or a ticket.
    """,
    tools=[
        FunctionTool(read_faq),
        # Note: order_agent will be added dynamically to avoid circular imports
        # GoogleSearchTool() would be added here for real-time web search
        # Example: GoogleSearchTool() if available in ADK
    ],
)

# Add A2A protocol: FAQ agent can call Order agent
# Import here to avoid circular dependency
from agents.order_agent import order_agent
faq_agent.tools.append(AgentTool(order_agent))

