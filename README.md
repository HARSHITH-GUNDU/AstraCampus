# AstraCampus AI: Academic Operating System

AstraCampus AI is a full-stack Academic Operating System that helps students manage their academic journey through an autonomous, Google ADK-powered Multi-Agent system integrated with a Model Context Protocol (MCP) server.

## AI Agent Architecture

AstraCampus AI operates utilizing four distinct collaborative agents orchestrated by a centralized Coordinator Agent:

1. **Coordinator Agent**: Dispatches and logs user inputs, invoking specialized agents depending on task context.
2. **Academic Planner Agent**: Automatically drafts study calendars, allocations, and workloads.
3. **Study Assistant Agent**: Generates quiz card decks and processes PDF syllabus summaries.
4. **Progress Coach Agent**: Reviews performance KPIs, GPA, and workload metrics to recommend actionable advice.

```
       +---------------------------------------------+
       |             Vite React Client               |
       +----------------------+----------------------+
                              | REST / WebSocket Proxy
                              v
       +----------------------+----------------------+
       |           Node.js Express / FastAPI         |
       +----------------------+----------------------+
                              |
                              v
              +---------------+---------------+
              |   Coordinator Agent (ADK)     |
              +-------+-------+-------+-------+
                      |       |       |
      +---------------+       |       +---------------+
      |                       |                       |
      v                       v                       v
+-----+-----+           +-----+-----+           +-----+-----+
| Planner   |           | Study     |           | Progress  |
| Agent     |           | Assistant |           | Coach     |
+-----+-----+           +-----+-----+           +-----+-----+
      |                       |                       |
      +---------------+-------+-----------------------+
                      | MCP Protocol RPC Call
                      v
       +--------------+----------------------+
       |              MCP Server              |
       +--------------+---------------+------+
                      |               |
                      v               v
                +-----+-----+   +-----+-----+
                | SQLite DB |   | PDF Store |
                +-----------+   +-----------+
```

## Security Features

- **JWT Authentication Flow**: Full tokenization for endpoint accessibility.
- **MCP Server Encapsulation**: Dynamic input validation for cross-agent database writes.
- **Environment Separation**: Absolute segregation of API keys, tokens, and database resources.

## Running Locally

### Backend Setup (Node.js)
1. Move to backend folder: `cd backend_node`
2. Sync packages: `npm install`
3. Launch Node Server: `npm run start`

### Backend Setup (Python Alternate)
1. Move to backend folder: `cd backend`
2. Create and run venv: `python -m venv venv; source venv/bin/activate` (or activate script for Windows PowerShell)
3. Install packages: `pip install -r requirements.txt`
4. Set Gemini Key inside `.env` configuration file
5. Start app: `uvicorn app.main:app --reload`

### Frontend Setup
1. Move to frontend folder: `cd frontend`
2. Sync packages: `npm install`
3. Launch development server: `npm run dev`

### Production Run using Docker
Orchestrate both containers concurrently:
```bash
docker-compose up --build
```
This serves AstraCampus AI client on `http://localhost:3000` with the backend routed at `http://localhost:8000`.
