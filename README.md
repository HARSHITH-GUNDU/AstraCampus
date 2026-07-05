# AstraCampus AI — Your Academic Operating System

AstraCampus AI is a full-stack **Academic Operating System** for students. It pairs a
polished React dashboard with an autonomous **multi-agent system** (a Coordinator that
routes to three specialist agents) powered by **Google Gemini**, all grounded on the
student's real data through a **Model Context Protocol (MCP) tool server**.

Instead of another static planner, AstraCampus reasons over your actual coursework:
it drafts personalized weekly study plans, summarizes uploaded syllabi/PDFs, generates
quiz flashcards, and coaches you on your progress — and it logs every agent action for
full transparency.

---

## Table of Contents
- [The Problem](#the-problem)
- [Why Agents](#why-agents)
- [Architecture](#architecture)
- [How It Maps to the Course Concepts](#how-it-maps-to-the-course-concepts)
- [Security](#security)
- [Setup & Running Locally](#setup--running-locally)
- [Running with Docker](#running-with-docker)
- [Project Structure](#project-structure)
- [API Overview](#api-overview)

---

## The Problem

Students juggle deadlines, readings, and exams across many courses with little
personalized guidance. Generic to-do apps don't understand *what* a student is
studying, and manually building study plans or revision material is tedious. AstraCampus
turns a student's coursework into an intelligent, always-on academic assistant.

## Why Agents

The work naturally decomposes into distinct skills — planning, summarizing, quizzing,
coaching — each needing different context and reasoning. A **multi-agent** design lets a
**Coordinator** classify intent and delegate to the right specialist, keeping each agent
focused, testable, and independently improvable. Every agent grounds its reasoning on the
student's live data (fetched through MCP tools) rather than generic advice, and records an
audit trail of its actions.

## Architecture

```
       +---------------------------------------------+
       |             Vite + React Client             |
       +----------------------+----------------------+
                              | REST (JWT-authenticated)
                              v
       +----------------------+----------------------+
       |            Node.js / Express API            |
       +----------------------+----------------------+
                              |
                              v
              +---------------+---------------+
              |     Coordinator Agent (LLM)   |   intent classification
              +-------+-------+-------+-------+
                      |       |       |
      +---------------+       |       +---------------+
      |                       |                       |
      v                       v                       v
+-----+-----+           +-----+-----+           +-----+-----+
| Academic  |           | Study     |           | Progress  |
| Planner   |           | Assistant |           | Coach     |
+-----+-----+           +-----+-----+           +-----+-----+
      |                       |                       |
      |   Google Gemini (reasoning) + MCP (data)      |
      +---------------+-------+-----------------------+
                      | JSON-RPC 2.0 (tools/call)
                      v
       +--------------+----------------------+
       |     MCP Tool Server (5 tools)       |  <-- only DB access point
       +--------------+----------------------+
                      |
                      v
                +-----+-----+
                | SQLite DB |
                +-----------+
```

**Agents** (`backend_node/agents/agents.js`)
1. **Coordinator Agent** — classifies each request (LLM, with keyword fallback) and routes to a specialist.
2. **Academic Planner Agent** — drafts a personalized weekly study schedule from open tasks.
3. **Study Assistant Agent** — summarizes uploaded PDFs and generates quiz flashcards.
4. **Progress Coach Agent** — reviews completion metrics and gives prioritized next actions.

**MCP tool layer** (`backend_node/mcp/mcpServer.js`) — a JSON-RPC 2.0 server implementing
`initialize`, `tools/list`, and `tools/call` with input schemas and structured error codes.
It is the *only* component that reads/writes the database on behalf of agents, creating a
clean, auditable boundary between reasoning and data access. It is also exposed over
authenticated HTTP at `POST /api/v1/mcp/proxy`.

**LLM layer** (`backend_node/llm.js`) — centralizes Google Gemini access. If no
`GEMINI_API_KEY` is configured, agents automatically degrade to deterministic offline
responses so the app remains fully runnable for demos and CI.

## How It Maps to the Course Concepts

| Concept | Where | How it's demonstrated |
| --- | --- | --- |
| **Multi-agent system** | `backend_node/agents/agents.js` | Coordinator + 3 specialist agents with LLM-based routing, each grounded on real data. |
| **MCP Server** | `backend_node/mcp/mcpServer.js` | JSON-RPC 2.0 MCP surface (`initialize`/`tools/list`/`tools/call`) with schemas; sole DB access boundary; exposed over HTTP. |
| **Security features** | `backend_node/server.js` | JWT auth + bcrypt password hashing, secrets loaded only from env, per-tenant `student_id` injection on tool calls. |
| **Deployability** | `docker-compose.yml`, `*/Dockerfile` | One-command containerized deploy of backend + frontend with a persistent volume. |

## Security

- **JWT authentication** on every protected route; tokens signed with a secret read from `JWT_SECRET`.
- **Password hashing** with `bcrypt` (never stored in plaintext).
- **No secrets in code** — `JWT_SECRET` and `GEMINI_API_KEY` come exclusively from environment
  variables (see `backend_node/.env.example`). The repo ships no real keys.
- **Tenant isolation** — the MCP HTTP proxy overrides `student_id` from the verified JWT, so a
  client can never invoke a tool on another student's data.
- **Input validation** at the MCP boundary — required arguments are checked before any DB access.

## Setup & Running Locally

Prerequisites: **Node.js 20+**.

### 1. Backend

```bash
cd backend_node
npm install
cp .env.example .env      # then edit .env
npm run start             # http://localhost:8000
```

Set your values in `backend_node/.env`:

```env
JWT_SECRET=your-long-random-secret
GEMINI_API_KEY=your-gemini-key   # optional — omit to run in offline demo mode
GEMINI_MODEL=gemini-2.0-flash
PORT=8000
```

> Get a free Gemini key at https://aistudio.google.com/app/apikey. Without a key the
> agents still work using deterministic fallback responses.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev               # http://localhost:3000
```

Open http://localhost:3000, register an account, and start chatting with the Coordinator
(e.g. "generate a study plan", "check my progress", "make me a quiz").

## Running with Docker

From the repo root, provide secrets via a root `.env` (Compose reads it automatically):

```env
JWT_SECRET=your-long-random-secret
GEMINI_API_KEY=your-gemini-key
```

Then:

```bash
docker-compose up --build
```

- Frontend: http://localhost:3000
- Backend API: http://localhost:8000

The SQLite database is persisted in the `astra_data` Docker volume.

## Project Structure

```
AstraCampus/
├── backend_node/
│   ├── agents/agents.js      # Coordinator + 3 specialist agents
│   ├── mcp/mcpServer.js      # JSON-RPC 2.0 MCP tool server (sole DB access)
│   ├── llm.js                # Gemini access layer w/ offline fallback
│   ├── db.js                 # SQLite schema + connection
│   ├── server.js             # Express API, JWT auth, PDF parsing
│   ├── .env.example          # environment template (no secrets)
│   └── Dockerfile
├── frontend/                 # Vite + React + Tailwind dashboard
├── docker-compose.yml
└── README.md
```

## API Overview

| Method | Endpoint | Description |
| --- | --- | --- |
| POST | `/api/v1/auth/register` | Create a student account |
| POST | `/api/v1/auth/login` | Obtain a JWT |
| GET | `/api/v1/auth/me` | Current student profile |
| GET | `/api/v1/dashboard/metrics` | KPIs (completion rate, hours, GPA) |
| GET/POST/PUT | `/api/v1/dashboard/tasks` | Manage academic tasks |
| GET | `/api/v1/dashboard/activities` | Agent audit log |
| POST | `/api/v1/dashboard/chat` | Talk to the Coordinator (multi-agent routing) |
| POST | `/api/v1/study/upload-pdf` | Upload + parse + summarize a PDF |
| POST | `/api/v1/study/generate-quiz` | Generate quiz flashcards |
| POST | `/api/v1/mcp/proxy` | Authenticated JSON-RPC MCP endpoint |
