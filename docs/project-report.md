# Project Report — TravelPilot AI: An Intelligent MCP-Powered Travel Agent

## 1. Abstract
TravelPilot AI is a full-stack, locally runnable intelligent travel planning application built on the **Model Context Protocol (MCP)**. It connects a React/TypeScript web dashboard and an Express/Node.js MCP Host to a standalone stdio MCP Server (`travelpilot-mcp-server`) and Google Gemini function calling (`@google/genai`). By grounding all destination resolution, nearby landmarks, and multi-day weather forecasts in real external APIs (Open-Meteo Geocoding, Open-Meteo Forecast, and Wikipedia GeoSearch), TravelPilot AI eliminates hallucinated travel facts and provides transparent, budget-conscious, weather-aware itineraries.

## 2. Introduction
Modern AI assistants often suffer from two limitations when applied to travel planning: stale or fabricated factual claims (invented weather, non-existent places, guessed prices) and tight coupling between prompts and ad-hoc backend functions. MCP solves this by standardizing how LLM hosts discover tools, validate schemas, invoke external capabilities, and render interactive UI resources (`ui://`).

## 3. Problem Statement
Traditional travel planning requires switching between search engines, weather websites, maps, and spreadsheets. Budget-conscious travelers struggle to balance accommodation, food, transport, and activities while adapting to weather risks.

## 4. Existing System
Existing solutions fall into two categories: (a) fragmented manual portals that require manual synthesis, and (b) plain LLM chatbots that generate plausible-sounding but ungrounded itineraries without live API verification or standardized tool protocols.

## 5. Proposed System
TravelPilot AI introduces a genuine **MCP Host–Client–Server** pipeline:
- **MCP Server (`travelpilot-mcp-server`)**: Standalone Node.js stdio server exposing `search_destination`, `get_travel_weather`, `create_travel_itinerary`, and three MCP resources (`travel://guide`, `travel://budget-methodology`, `ui://travel/itinerary.html`).
- **Express Backend / MCP Host**: Authenticates users, manages an embedded `Client` (`StdioClientTransport`), converts MCP JSON schemas into Gemini `FunctionDeclaration`s, executes Gemini's tool-calling loop, and persists trips and sanitized logs in SQLite.
- **React Frontend**: Provides 8 dedicated views including AI Travel Chat, Structured Trip Planner, Recharts Budget Visualization, Saved Trips, and an MCP Developer Dashboard.

## 6. Objectives
See [project-objectives.md](file:///Users/ashishkhandelwal/.gemini/antigravity/scratch/TravelPilot-AI/docs/project-objectives.md).

## 7. Technology Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Lucide Icons, Recharts, Framer Motion.
- **Backend:** Node.js v24, Express 4, TypeScript, Zod, SQLite (`better-sqlite3`).
- **AI:** Google Gemini Developer API (`@google/genai`), configurable `GEMINI_MODEL`.
- **MCP:** `@modelcontextprotocol/sdk`, `@modelcontextprotocol/ext-apps`, `@modelcontextprotocol/inspector`.
- **Testing:** Vitest, Supertest, Playwright, MCP Inspector CLI.

## 8. System Architecture & 9. Data Flow
Detailed in [architecture.md](file:///Users/ashishkhandelwal/.gemini/antigravity/scratch/TravelPilot-AI/docs/architecture.md) and [mcp-workflow.md](file:///Users/ashishkhandelwal/.gemini/antigravity/scratch/TravelPilot-AI/docs/mcp-workflow.md).

## 10. MCP Tools
1. `search_destination`: Resolves destinations via Open-Meteo Geocoding, detects ambiguous cities, and retrieves nearby documented places via Wikipedia GeoSearch (10 km radius).
2. `get_travel_weather`: Fetches 16-day Open-Meteo forecasts, classifies indoor/outdoor/mixed activity suitability, and explicitly reports `unavailable` for out-of-horizon dates.
3. `create_travel_itinerary`: Combines destination, nearby places, weather, and style-weighted budget math into a day-by-day schedule with exact category summation and budget warnings.

## 11. MCP Resources & Interactive MCP App
- `travel://guide` (`text/markdown`)
- `travel://budget-methodology` (`text/markdown`)
- `ui://travel/itinerary.html` (`text/html;profile=mcp-app`), bundled via Vite + `vite-plugin-singlefile` using `@modelcontextprotocol/ext-apps` (`App`, `ontoolresult`, `callServerTool`) and linked to `create_travel_itinerary` via `_meta.ui.resourceUri`.

## 12. MCP Inspector
Configured via `npm run inspector` (GUI) and `npm run test:inspector` (CLI smoke tests), independently launching `node mcp-server/dist/index.js` over stdio.

## 13. Implementation Details & 14. Security
Security controls are documented in [security.md](file:///Users/ashishkhandelwal/.gemini/antigravity/scratch/TravelPilot-AI/docs/security.md) (constant-time `APP_API_KEY` verification, HTTP-only SQLite sessions, owner-scoped trip CRUD, Zod validation, Helmet, CORS, rate limiting, host allowlist, secret redaction).

## 15. Testing & 16. Results
Unit tests, MCP protocol integration tests, Supertest API tests, MCP Inspector CLI smoke tests, and Playwright E2E tests are documented in [testing-report.md](file:///Users/ashishkhandelwal/.gemini/antigravity/scratch/TravelPilot-AI/docs/testing-report.md) and [inspector-test-results.md](file:///Users/ashishkhandelwal/.gemini/antigravity/scratch/TravelPilot-AI/docs/inspector-test-results.md).

## 17. Limitations
- Planning assistant only (no live flight/hotel booking or market prices).
- Weather forecasts limited to Open-Meteo's 16-day window.
- Gemini AI Chat requires a valid `GEMINI_API_KEY` in `.env`.
- Local stdio MCP trust model is intended for localhost/single-user host execution.

## 18. Future Scope
- Multi-city route optimization and transit-time estimation.
- Optional OAuth 2.1 + Streamable HTTP transport for remote multi-tenant MCP hosting.
- Offline itinerary caching and calendar (`.ics`) export.

## 19. Conclusion
TravelPilot AI successfully demonstrates how Model Context Protocol bridges LLM reasoning with verifiable real-world APIs, interactive host UI resources, and production-grade security practices.

## 20. References
1. Model Context Protocol Specification — https://modelcontextprotocol.io
2. MCP TypeScript SDK & Ext-Apps — https://github.com/modelcontextprotocol
3. Open-Meteo Geocoding & Forecast APIs — https://open-meteo.com/en/docs
4. Wikipedia GeoSearch API — https://www.mediawiki.org/wiki/API:Geosearch
5. Google Gemini API (`@google/genai`) — https://ai.google.dev/gemini-api/docs
