# Team Roles — TravelPilot AI

This project is structured into four clear, modular engineering ownership areas adaptable to a 4-member capstone team:

## 1. MCP Server & Architecture Lead
- **Scope:** `mcp-server/`, `docs/architecture.md`, `docs/mcp-workflow.md`, `.vscode/mcp.json`
- **Responsibilities:**
  - Design and implement `travelpilot-mcp-server` using `@modelcontextprotocol/sdk` over stdio.
  - Integrate Open-Meteo Geocoding, Open-Meteo Forecast, and Wikipedia GeoSearch APIs.
  - Implement Zod input schemas, `search_destination`, `get_travel_weather`, `create_travel_itinerary`, and MCP resources.
  - Verify standalone server behavior using `@modelcontextprotocol/inspector`.

## 2. AI Integration & Backend Lead
- **Scope:** `backend/src/ai/`, `backend/src/mcp/`, `backend/src/routes/`, `docs/api-documentation.md`
- **Responsibilities:**
  - Build the Express MCP Host and `McpClientService` (`StdioClientTransport`).
  - Implement Google Gemini (`@google/genai`) function-calling loop with schema conversion, multi-turn tool responses, and iteration caps.
  - Expose authenticated REST endpoints for chat, trip planning, MCP inspection, and saved trips.

## 3. Frontend & MCP UI Resources Lead
- **Scope:** `frontend/`, `mcp-app/`, `docs/presentation.md`
- **Responsibilities:**
  - Build the React + Vite + Tailwind CSS dashboard (Auth, Home, AI Chat, Trip Planner, Itinerary Results, MCP Developer Dashboard, Saved Trips, About).
  - Integrate Recharts budget charts and Framer Motion transitions.
  - Build the interactive `ui://travel/itinerary.html` MCP App using `@modelcontextprotocol/ext-apps` and `vite-plugin-singlefile`.

## 4. Security, Database & Testing Lead
- **Scope:** `backend/src/middleware/`, `backend/src/database/`, `tests/`, `scripts/`, `docs/security.md`, `docs/testing-report.md`
- **Responsibilities:**
  - Design SQLite schema (`trips`, `mcp_logs`, `api_cache`) with parameterized queries and owner checks.
  - Implement API-key authentication, HTTP-only signed session cookies, CORS, Helmet headers, rate limiting, and secret redaction.
  - Author Vitest unit/integration tests, Supertest API tests, Playwright E2E tests, and Inspector smoke tests.
