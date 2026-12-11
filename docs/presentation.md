# Presentation Outline (12 Slides) — TravelPilot AI

## Slide 1: Project Title & Team Members
- **Title:** TravelPilot AI — An Intelligent MCP-Powered Travel Agent
- **Subtitle:** Grounded, Budget-Conscious, Weather-Aware Travel Planning via Model Context Protocol
- **Team Members:** 4 Capstone Roles (MCP Server & Architecture, AI & Backend, Frontend & MCP UI, Security & Testing)

## Slide 2: Problem Statement
- Fragmented manual travel planning across maps, weather sites, and blogs.
- Difficulty balancing limited budgets and adapting to weather changes.
- Standard AI chatbots hallucinate prices, places, and forecasts.

## Slide 3: Existing Travel Planning Challenges
- No unified tool protocol for LLM grounding.
- Unverified attraction claims and missing source attribution.
- Lack of transparent budget math and weather-aware fallback plans.

## Slide 4: Proposed AI Travel Solution
- TravelPilot AI separates **LLM reasoning** (Gemini) from **grounded tool execution** (MCP Server).
- Real-time Open-Meteo + Wikipedia GeoSearch integration.
- Explicit separation of verified facts vs. planning estimates.

## Slide 5: Technology Stack
- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Recharts, Framer Motion.
- **Backend:** Node.js, Express, Zod, SQLite (`better-sqlite3`).
- **AI & MCP:** `@google/genai`, `@modelcontextprotocol/sdk`, `@modelcontextprotocol/ext-apps`, `@modelcontextprotocol/inspector`.

## Slide 6: MCP Architecture
- Show Mermaid Host–Client–Server diagram (`React -> Express Host -> StdioClientTransport -> travelpilot-mcp-server -> External APIs`).
- Highlight that the same MCP Server serves Express, MCP Inspector, and VS Code.

## Slide 7: MCP Tools
- `search_destination`: Geocoding + ambiguity detection + Wikipedia GeoSearch.
- `get_travel_weather`: 16-day forecast + indoor/outdoor advisories + out-of-range handling.
- `create_travel_itinerary`: Day-by-day schedule + exact budget breakdown + feasibility warnings.

## Slide 8: MCP Inspector Demonstration
- Independent verification using `@modelcontextprotocol/inspector`.
- `tools/list`, `tools/call`, invalid input rejection, `resources/list`, `resources/read`.

## Slide 9: MCP UI Resource & Frontend
- `ui://travel/itinerary.html` (`text/html;profile=mcp-app`) linked via `_meta.ui.resourceUri`.
- Interactive budget regeneration via `app.callServerTool`.
- 8-page React dashboard with Recharts budget chart and MCP Developer monitor.

## Slide 10: Security & Error Handling
- Constant-time `APP_API_KEY` login, HTTP-only SQLite sessions, owner-scoped trips.
- Zod schemas, Helmet, CORS, rate limiting, external host allowlist, secret redaction.

## Slide 11: Testing & Results
- 16 Vitest unit & integration tests passing.
- 8 MCP Inspector CLI smoke tests passing (`docs/inspector-test-results.md`).
- Playwright E2E browser verification + `npm run doctor` health check.

## Slide 12: Conclusion & Future Scope
- Genuine end-to-end MCP implementation ready for live demo.
- Future: multi-city routing, `.ics` export, remote Streamable HTTP + OAuth 2.1.
