# CustoFlow

[![Live demo](https://img.shields.io/badge/live%20demo-custoflow.rayyanoumlil.com-2ea44f)](https://custoflow.rayyanoumlil.com)
[![Python](https://img.shields.io/badge/Python-3.12+-blue.svg)](https://www.python.org/)
[![Next.js](https://img.shields.io/badge/web-Next.js-black)](frontend/)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Kaggle capstone](https://img.shields.io/badge/started%20as-Kaggle%20capstone-orange.svg)](#history)

A customer support desk for an online store: an AI assistant answers customers and looks up their orders, and hands over to the support team when a person is needed. It runs in English and French.

**[Try it](https://custoflow.rayyanoumlil.com)**: pick one of the made-up customers, no sign-up. You get your own copy of the data, so you can also play the support team.

![The customer chat: the order card with its return tracker, under the assistant's answer](assets/app-chat.webp)

## What it does

**For the customer**

- Asks in plain language: where is my order, I want a return, change my address, talk to a person.
- Sees an order card with shipping steps and, after a refund request, a return tracker.
- Attaches a photo of a damaged item. It is described once and the assistant works from that description.
- Rates the answer, and can ask for a person if it did not help.

**For the support team**

- An inbox of requests with priority, order, return and customer details.
- "Suggest a reply" drafts an answer from the order and the store policies. The employee edits and sends it: nothing goes out on its own.
- Approve or decline returns and mark them refunded; the customer sees the new state.
- A dashboard: questions per day, what customers ask about, how many chats were passed to a person, and how many were rated helpful.

![The staff inbox](assets/app-inbox.webp)

![The dashboard](assets/app-dashboard.webp)

## How it works

```mermaid
flowchart LR
    B([Browser]) --> W[Next.js on Vercel<br/>server-side proxy]
    W -->|access key| A[FastAPI]
    A --> O[Orchestrator]
    O --> F[FAQ agent]
    O --> R[Order agent]
    O --> S[Sentiment agent]
    O --> E[Escalation agent]
    F & R & S & E --> T[Python tools]
    T --> DB[(Postgres + PostgREST<br/>one private copy per visitor)]
    A --> C[Claude: photo description<br/>and reply drafts]
```

- **Model:** the live demo runs Claude (Haiku 5.5) through the Claude Agent SDK: [agents/claude_agent.py](agents/claude_agent.py).
- **Gemini option:** the agents' instructions and tools are Google ADK definitions, shared by both providers. With `LLM_PROVIDER` unset the chat runs on Gemini through ADK, as in the first version. Photos and reply drafts always use Claude.
- **The model cannot pick the customer:** tools read the signed-in customer from the request, never from the model's arguments, and get no shell, file or web access.
- **Support articles:** the FAQ agent reads all of them ([knowledge/faq.json](knowledge/faq.json)) and answers in the customer's language.
- **Isolation:** each visitor's rows are separated in the database with row-level security ([db/workspaces.sql](db/workspaces.sql)).
- **Limits:** a daily cap on AI answers for all visitors together, and the model is not called once a person has taken over a chat.

## Run it locally

You need Python 3.12+, Node.js, a Postgres database behind PostgREST (a [Supabase](https://supabase.com) project works), and Claude access (`claude setup-token` or an API key) or a Google AI Studio key.

```bash
git clone https://github.com/Rayyan-Oumlil/custoflow.git
cd custoflow
pip install -r requirements.txt
psql "$DATABASE_URL" -f db/schema.sql -f db/workspaces.sql
python scripts/seed_demo_data.py | psql "$DATABASE_URL"
```

`.env` for the API:

```bash
LLM_PROVIDER=claude
CLAUDE_CODE_OAUTH_TOKEN=...      # or ANTHROPIC_API_KEY
ACCESS_KEY=a_long_random_string  # required with claude: only your frontend can call the API
ADMIN_API_KEY=another_one
SUPABASE_URL=...
SUPABASE_KEY=...
# GOOGLE_API_KEY=...             # only for the Gemini provider
```

`frontend/.env.local`:

```bash
PUBLIC_API_PROXY=true
API_ORIGIN=http://localhost:8000
API_ACCESS_KEY=same_value_as_ACCESS_KEY
API_ADMIN_KEY=same_value_as_ADMIN_API_KEY
```

Then, in two terminals:

```bash
python -m api.server                               # API on :8000, docs at /docs
cd frontend && npm install && npm run dev          # site on :3000
```

| Variable | Default | What it does |
| --- | --- | --- |
| `CLAUDE_MODEL` | `claude-haiku-5-5` | Model used when `LLM_PROVIDER=claude` |
| `CHAT_DAILY_LIMIT` | `500` | AI answers per day, all visitors together |
| `SESSION_DB_URL` | local SQLite file | Where ADK sessions are stored (Gemini); `memory` for none |
| `CORS_ORIGINS` | `*` | Allowed frontend origins |
| `SITE_PASSWORD` | unset | Frontend only: puts the whole site behind a password |

Pushing to `main` deploys the frontend on Vercel. The API is deployed by hand.

## Tests

```bash
python -m pytest tests/                              # some integration tests need internet and a Google key
docker compose -f tests/stack.yml run --rm tests     # per-visitor isolation on a throwaway database
cd frontend && npm test
```

For the second command, create `data/seed.sql` first (`python scripts/seed_demo_data.py > data/seed.sql`); [tests/stack.yml](tests/stack.yml) explains the image it uses.

## Also in the code, not in the live site

Speech-to-text and text-to-speech (Google Cloud) and document analysis (Gemini) exist as API endpoints. The current interface does not use them.

## Project layout

| Folder | Contents |
| --- | --- |
| [agents/](agents/) | Orchestrator and specialist agents |
| [tools/](tools/) | What the agents can do: orders, refunds, tickets, articles |
| [api/](api/) | FastAPI server |
| [frontend/](frontend/) | Next.js site: chat, inbox, orders, dashboard |
| [db/](db/) | Schema and per-visitor isolation |
| [tests/](tests/) | Python tests |

## History

CustoFlow started in November 2025 as a capstone project for the [Kaggle 5-Day AI Agents Intensive](https://www.kaggle.com/competitions/agents-intensive-capstone-project) course (Kaggle and Google), built with Google's Agent Development Kit and Gemini 2.5 Flash Lite. The [demo video](https://www.youtube.com/watch?v=7a5Hf1wC0zk) shows that first version. The live app has since moved to Claude and a new interface.

## License

MIT, see [LICENSE](LICENSE).
