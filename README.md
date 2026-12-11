# TravelPilot AI — An Intelligent MCP-Powered Travel Agent

TravelPilot AI is a full-stack capstone application implementing a genuine **MCP Host–Client–Server** architecture with Google Gemini function calling, real external APIs (Open-Meteo Geocoding, Open-Meteo Forecast, Wikipedia GeoSearch), an interactive `ui://` MCP App, SQLite persistence, and official MCP Inspector integration.

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Initialize data/ and .env with a secure random APP_API_KEY
npm run setup

# 3. (Optional for AI Chat/Planner) Add your Google AI Studio key in .env
# GEMINI_API_KEY=your_key_here
# GEMINI_MODEL=gemini-2.5-flash

# 4. Build MCP App & MCP Server and verify environment health
npm run build:mcp
npm run doctor

# 5. Launch Backend (port 3001) + Frontend (port 5173)
npm run dev
```

Open `http://localhost:5173` and sign in with `APP_API_KEY` from `.env`.

## Available Scripts
- `npm run setup` — Creates `data/` and `.env` with a cryptographically random `APP_API_KEY` (never overwrites existing secrets).
- `npm run dev` — Builds MCP artifacts and starts Express backend + Vite React frontend.
- `npm run build` — Builds `mcp-app`, `mcp-server`, `backend`, and `frontend`.
- `npm run start` — Starts the compiled production Express server.
- `npm run mcp:server` — Runs the standalone stdio MCP server (`node mcp-server/dist/index.js`).
- `npm run inspector` — Launches the official `@modelcontextprotocol/inspector` GUI connected to `travelpilot-mcp-server`.
- `npm run test` — Runs Vitest unit & integration tests (Supertest + MCP stdio protocol).
- `npm run test:inspector` — Runs official MCP Inspector CLI smoke tests and updates `docs/inspector-test-results.md`.
- `npm run test:e2e` — Runs Playwright end-to-end browser tests.
- `npm run doctor` — Runs preflight checks for Node, `.env`, builds, ports, SQLite, and external APIs.

## Connecting to VS Code (External MCP Host)
1. Ensure the MCP server is built: `npm run build:mcp`.
2. Open the `TravelPilot-AI` folder in VS Code.
3. Open `.vscode/mcp.json` (pre-configured with stdio transport pointing to `mcp-server/dist/index.js`).
4. Click **Start** above `"travelpilot-mcp-server"` in `.vscode/mcp.json` (or open the Command Palette -> `MCP: List Servers`).
5. In VS Code Chat (Agent mode, requiring GitHub Copilot / compatible MCP-enabled chat extension), ask:
   *"Create a 3-day Goa itinerary starting tomorrow for 2 travelers with a 20000 INR budget."*
6. VS Code will invoke `create_travel_itinerary` and render the linked `ui://travel/itinerary.html` MCP App resource (requires a VS Code build with MCP Apps / `chat.mcp.apps` support enabled).

## Documentation
All academic, architectural, security, testing, presentation, and viva documents are in `docs/`.
