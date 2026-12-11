# Testing & Validation Report — TravelPilot AI

## 1. Automated Test Suites Executed

| Suite | Command | Result | Scope |
|---|---|---|---|
| Unit & Integration (Vitest + Supertest) | `npm test` | **16/16 Passed** | Zod schemas, budget arithmetic, mocked external APIs, stdio MCP protocol, Express auth/SQLite/security |
| MCP Inspector CLI Smoke Tests | `npm run test:inspector` | **8/8 Passed** | Live Open-Meteo & Wikipedia API calls, `tools/list`, `resources/list`, `resources/read`, invalid input rejection |
| End-to-End Browser (Playwright) | `npm run test:e2e` | **1/1 Passed** | Live Backend + Frontend login, MCP Developer Dashboard, navigation |
| Environment & API Preflight | `npm run doctor` | **12 PASS, 1 WARN** | Node v24.12.0, SQLite, ports, builds, live APIs (`WARN`: `GEMINI_API_KEY` not yet set in `.env`) |

## 2. Detailed Test Case Matrix

| Test ID | Feature | Input | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|
| TC-01 | MCP Initialization | `StdioClientTransport` -> `node mcp-server/dist/index.js` | Server connects & returns `travelpilot-mcp-server` | Connected cleanly (`INSP-01`, `mcp-protocol.test.ts`) | **Pass** |
| TC-02 | Tool Discovery | `tools/list` | 3 tools discovered | 3 tools (`search_destination`, `get_travel_weather`, `create_travel_itinerary`) | **Pass** |
| TC-03 | Destination Search (Live) | `{ destination: "Goa", countryCode: "IN", limit: 4 }` | Resolved coordinates + nearby places | `status="resolved"`, 4 Wikipedia places (`INSP-04`) | **Pass** |
| TC-04 | Invalid Destination | `{ destination: "" }` | Zod validation error | Rejected with ZodError (`mcp-tools.test.ts`) | **Pass** |
| TC-05 | Ambiguous Destination | `{ destination: "Springfield" }` | `status: "ambiguous"` + candidates | `status="ambiguous"`, 8 candidates (`INSP-05`) | **Pass** |
| TC-06 | Weather Retrieval (Live) | Goa coords + 3-day window | `forecastStatus: "available"`, 3 days | `forecastStatus="available"`, 3 days (`INSP-06`) | **Pass** |
| TC-07 | Invalid Coordinates | `{ latitude: 95, longitude: 73.8 }` | Validation rejection | Rejected (`mcp-tools.test.ts`) | **Pass** |
| TC-08 | Out-of-Horizon Dates | 40 days ahead | `forecastStatus: "unavailable"` | `forecastStatus="unavailable"` (`mcp-tools.test.ts`) | **Pass** |
| TC-09 | Itinerary Generation (Live) | Goa, 3d, 2 travelers, 20000 INR | `status: "generated"`, 3 days | `status="generated"`, 3 days (`INSP-07`) | **Pass** |
| TC-10 | Negative Budget | `{ budget: -500 }` | Rejected cleanly | `isError: true` (`INSP-08`, `mcp-protocol.test.ts`) | **Pass** |
| TC-11 | Budget Arithmetic | Tight & normal budgets | Sum of categories == `totalEstimatedExpenses` | Exact match (`19000==19000` in `INSP-07`, `1425==1425` in unit test) | **Pass** |
| TC-12 | Invalid Travelers | `{ travelers: 25 }` | Validation rejection | Rejected (`mcp-tools.test.ts`) | **Pass** |
| TC-13 | Resource Discovery | `resources/list` | 3 resources listed | `travel://guide`, `travel://budget-methodology`, `ui://travel/itinerary.html` | **Pass** |
| TC-14 | UI Resource Read | `resources/read ui://travel/itinerary.html` | `text/html;profile=mcp-app` HTML | 215,502 bytes returned (`INSP-03`) | **Pass** |
| TC-15 | Tool-to-UI Metadata | `create_travel_itinerary` metadata | `_meta.ui.resourceUri === "ui://travel/itinerary.html"` | Verified in `INSP-01` & `mcp-protocol.test.ts` | **Pass** |
| TC-16 | Missing Gemini Key | `POST /api/chat` without key | HTTP 503 `MISSING_KEY` | HTTP 503 `MISSING_KEY` (`backend-api.test.ts`) | **Pass** |
| TC-17 | Invalid Auth | `GET /api/trips` & bad login | HTTP 401 | HTTP 401 (`backend-api.test.ts`) | **Pass** |
| TC-18 | Trip Persistence & Isolation | Create, owner check, rename, delete | Persisted in SQLite, isolated by `owner_id` | Verified (`backend-api.test.ts`) | **Pass** |
| TC-19 | External API Timeout | Mocked `AbortError` | Graceful timeout error | Rejected with `/timed out/i` (`mcp-tools.test.ts`) | **Pass** |
| TC-20 | Frontend E2E Flow | Login -> Home -> MCP Dev -> About | All pages render without error | Passed in 1.6s (`tests/e2e/app.spec.ts`) | **Pass** |
| TC-21 | Live Gemini Function Calling | `POST /api/chat` with real `GEMINI_API_KEY` | Gemini invokes MCP tools & responds | Pending user's `GEMINI_API_KEY` in `.env` | **Blocked (Credential)** |
| TC-22 | VS Code MCP App Rendering | `.vscode/mcp.json` in VS Code Chat | Interactive `ui://travel/itinerary.html` renders | Configured in `.vscode/mcp.json`; requires interactive VS Code host session | **Blocked (External Host UI)** |
