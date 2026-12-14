# MCP APP CAPSTONE PROJECT REPORT

**Model Context Protocol (MCP) Application Development | Capstone Evaluation (100 Marks Total)**

---

## Project Information & Repository Metadata

| Attribute | Details |
|---|---|
| **Project Title** | TravelPilot AI — An Intelligent MCP-Powered Travel Agent |
| **Runtime / SDK Chosen** | Node.js (v24 / TypeScript) with `@modelcontextprotocol/sdk` & `@modelcontextprotocol/ext-apps` |
| **MCP Host Tested On** | Official MCP Inspector (`@modelcontextprotocol/inspector`), TravelPilot Express Backend (`McpClientService`), VS Code (`.vscode/mcp.json`) |
| **Group Number** | [Enter Group No.] |
| **Academic Year & Semester** | 2026–2027 / Final Year |
| **GitHub Repository URL** | [Paste Public/Shared Repo Link] |
| **Live / Demo Video Link** | [Paste Link or N/A] |
| **Faculty Evaluator Name** | [Enter Faculty Name] |
| **Submission Date** | 14/12/2026 |

---

## Group Member Details

| Sr. No. | Roll No. | Student Full Name | Branch (Computer / IT / EXTC) | Primary Ownership Area |
|---|---|---|---|---|
| 1 | [Enter Roll No.] | [Enter Full Name] | [Computer / IT / EXTC] | MCP Server & Tools (`mcp-server/`) |
| 2 | [Enter Roll No.] | [Enter Full Name] | [Computer / IT / EXTC] | UI Resources & Frontend (`mcp-app/`, `frontend/`) |
| 3 | [Enter Roll No.] | [Enter Full Name] | [Computer / IT / EXTC] | Security, Auth, SQLite & Error Handling (`backend/`) |
| 4 | [Enter Roll No.] | [Enter Full Name] | [Computer / IT / EXTC] | Testing, Gemini Integration & Host Verification (`tests/`, `scripts/`) |

> **Note:** Each member owns a clear part of the system and is prepared to demonstrate and defend their technical understanding during the live demo and individual viva.

---

## Section 1: Problem Identification & Project Planning
*Rubric Criterion 1 — 5 Marks | Workflow Steps 1 & 2*

### 1.1 Problem Statement
Travelers planning short or multi-day trips often rely on generic AI chatbots that hallucinate attractions, overlook weather risks, or ignore real budget constraints. Without structured tool access, LLMs cannot reliably resolve ambiguous city names (such as *Springfield* or regional names like *Goa*), verify day-by-day weather advisories, or perform exact category-wise budget arithmetic. TravelPilot AI solves this by implementing a **Model Context Protocol (MCP)** Host–Client–Server architecture where an AI assistant invokes validated, deterministic MCP tools backed by structured destination and weather datasets, renders interactive UI resources (`ui://travel/itinerary.html`), and persists saved trips in SQLite.

### 1.2 Objectives & Target Users
- **Objective 1 (Structured Destination & Weather Intelligence):** Provide deterministic destination resolution (including ambiguity detection and nearby documented places) and 16-day window weather forecasting with `outdoor`, `mixed`, and `indoor` activity advisories.
- **Objective 2 (Budget-Aware Itinerary Generation & Persistence):** Generate day-by-day travel itineraries with exact category-level budget breakdowns (accommodation, transportation, food, activities, emergency reserve) and allow users to save, rename, download, and print trips in SQLite.
- **Objective 3 (Genuine MCP Integration & UI Resources):** Implement a standalone stdio MCP server (`travelpilot-mcp-server`) with Zod-validated tools, `ui://` MCP App resources, direct MCP Inspector integration, and Gemini function calling without LangChain.
- **Target Users:** Solo travelers, families, students, and budget-conscious tourists planning 1–14 day trips, as well as developers/evaluators inspecting MCP tool and UI resource behavior.

### 1.3 Project Plan, Tools & Data Source Overview

| Component Type | Name / Identifier | Description | Data Source / Backend | Assigned Member |
|---|---|---|---|---|
| **MCP Tool** | `search_destination` | Resolves destination coordinates, timezone, ambiguity candidates, and nearby documented places | `mcp-server/data/destinations.json` | Member 1 |
| **MCP Tool** | `get_travel_weather` | Returns daily weather forecasts, WMO conditions, rain probability, and indoor/outdoor advisories | `mcp-server/data/weather.json` | Member 1 |
| **MCP Tool** | `create_travel_itinerary` | Combines destination + weather data with travel style weights to build a full day-by-day itinerary & budget | `destinations.json` + `weather.json` | Member 1 |
| **MCP Resource** | `ui://travel/itinerary.html` | Interactive single-file HTML/JS MCP App rendering itinerary cards, budget bars, and weather badges | `mcp-app/dist/index.html` | Member 2 |
| **MCP Resource** | `travel://guide` & `travel://budget-methodology` | Markdown reference guides for planning and budget allocation rules | `mcp-server/src/resources/travelResources.ts` | Member 2 |

---

## Section 2: MCP Architecture & Conceptual Understanding
*Rubric Criterion 2 — 10 Marks | Workflow Step 3*

### 2.1 Host–Client–Server Architecture Diagram

```text
+-------------------------------------------------------------------------+
|                           USER / EVALUATOR                              |
|  1) React Web App (http://localhost:5173)                               |
|  2) Official MCP Inspector (http://127.0.0.1:6274?MCP_INSPECTOR_API_TOKEN) |
|  3) VS Code Copilot Chat (.vscode/mcp.json)                             |
+-----------------------------------+-------------------------------------+
                                    |
          +-------------------------+-------------------------+
          | (HTTP + HttpOnly Cookie)                          | (Direct Host)
          v                                                   v
+----------------------------------------+      +-------------------------+
|   TravelPilot Backend (Express Host)   |      |  VS Code / Inspector    |
|   - Auth & Session Middleware          |      |  (External MCP Hosts)   |
|   - Gemini Agent (@google/genai)       |      +------------+------------+
|   - SQLite Persistence (trips, logs)   |                   |
|   - McpClientService (Stdio Client)    |                   |
+-------------------+--------------------+                   |
                    |                                        |
                    | JSON-RPC 2.0 over stdio                |
                    +--------------------+-------------------+
                                         |
                                         v
+-------------------------------------------------------------------------+
|              travelpilot-mcp-server (Standalone stdio MCP)              |
|  Tools:                                                                 |
|   - search_destination                                                  |
|   - get_travel_weather                                                  |
|   - create_travel_itinerary                                             |
|  Resources:                                                             |
|   - ui://travel/itinerary.html (text/html;profile=mcp-app)              |
|   - travel://guide (text/markdown)                                      |
|   - travel://budget-methodology (text/markdown)                         |
+------------------------------------+------------------------------------+
                                     |
                                     v
+-------------------------------------------------------------------------+
|                     Local Structured JSON Datasets                      |
|  - mcp-server/data/destinations.json (cities, coords, nearby places)    |
|  - mcp-server/data/weather.json (daily weather patterns & WMO codes)    |
+-------------------------------------------------------------------------+
```

### 2.2 MCP Communication Flow Explanation
1. **Transport & Initialization (`stdio`):** The MCP Host (Express `McpClientService`, VS Code, or MCP Inspector) spawns `node mcp-server/dist/index.js` using `StdioServerTransport` and exchanges JSON-RPC 2.0 messages over `stdin`/`stdout` (keeping diagnostic logs on `stderr`).
2. **Capability Discovery (`tools/list`, `resources/list`):** On startup, the client queries available tools (with Zod-derived JSON Schemas and `_meta.ui.resourceUri`) and registered resources (`ui://travel/itinerary.html`, `travel://guide`, `travel://budget-methodology`).
3. **Tool Invocation (`tools/call`):** When the user submits a chat prompt or trip plan, the Gemini agent (`@google/genai` using `gemini-3.5-flash-lite` with automatic failover to `gemini-3.1-flash-lite`) selects the appropriate MCP tool, passes structured JSON arguments, and receives validated tool outputs.
4. **Resource Rendering (`resources/read`):** MCP-App-capable hosts (such as VS Code or MCP Inspector) read `ui://travel/itinerary.html` (`text/html;profile=mcp-app`) and render the interactive itinerary view directly from tool results.

---

## Section 3: MCP Server Development
*Rubric Criterion 3 — 15 Marks | Workflow Steps 4 & 5*

### 3.1 Environment Setup & Project Structure
- **Runtime:** Node.js v24.12.0, TypeScript 5.8.2, npm workspaces (`mcp-app`, `mcp-server`, `backend`, `frontend`).
- **Key Dependencies:** `@modelcontextprotocol/sdk`, `@modelcontextprotocol/ext-apps`, `@modelcontextprotocol/inspector`, `@google/genai`, `express`, `better-sqlite3`, `zod`, `react`, `recharts`, `vitest`, `@playwright/test`.

```text
TravelPilot-AI/
├── .vscode/mcp.json              # VS Code stdio MCP server configuration
├── .env                          # Local secrets (APP_API_KEY, GEMINI_API_KEY, GEMINI_MODEL)
├── data/travelpilot.db           # SQLite database (trips, sessions, mcp_logs)
├── mcp-app/                      # Interactive ui://travel/itinerary.html MCP App (Vite singlefile)
├── mcp-server/
│   ├── data/
│   │   ├── destinations.json     # Destinations, coordinates, aliases & nearby places
│   │   └── weather.json          # Weather patterns & WMO codes per destination
│   └── src/
│       ├── index.ts              # McpServer registration (3 tools, 3 resources)
│       ├── schemas/travel.ts     # Zod input validation schemas
│       ├── providers/            # geocoding.ts, weather.ts, wikipedia.ts
│       ├── tools/                # destination.ts, weather.ts, itinerary.ts
│       └── resources/            # travelResources.ts
├── backend/
│   └── src/
│       ├── server.ts             # Express app entry point (port 3001)
│       ├── config.ts             # Environment config & secret redaction
│       ├── ai/gemini-agent.ts    # Gemini function-calling loop + 503/429 failover
│       ├── mcp/                  # mcp-client.ts & inspector-manager.ts
│       ├── database/sqlite.ts    # SQLite schema & queries (trips, sessions, mcp_logs)
│       ├── middleware/auth.ts    # API key verification, HttpOnly cookies, rate limiting
│       └── routes/api.ts         # REST endpoints (/api/chat, /api/plan, /api/trips, /api/mcp/*)
├── frontend/                     # React + Vite + Tailwind CSS UI (port 5173)
├── scripts/                      # setup.mjs, doctor.mjs, test-inspector.mjs
└── tests/                        # unit/, integration/, e2e/
```

### 3.2 MCP Tools & Input Schemas Specification

| Sr. | Tool Name | Input Schema (Parameters & Types) | Output Format | Backend / Data Action |
|---|---|---|---|---|
| 1 | `search_destination` | `{ destination: string (1–120 chars), countryCode?: string (2-letter), interests?: string[], limit?: number (1–15) }` | Structured JSON (`status`: `resolved` \| `ambiguous` \| `not_found`, coordinates, `nearbyPlaces`) | Queries `mcp-server/data/destinations.json` with alias/country filtering & Haversine distance |
| 2 | `get_travel_weather` | `{ latitude: number (-90..90), longitude: number (-180..180), startDate: YYYY-MM-DD, endDate: YYYY-MM-DD }` | Structured JSON (`forecastStatus`, `daily[]` with temps, rain %, WMO code, `recommendedActivityType`) | Reads `mcp-server/data/weather.json`, enforces 16-day horizon, classifies `outdoor`/`mixed`/`indoor` |
| 3 | `create_travel_itinerary` | `{ destination: string, countryCode?: string, startDate: YYYY-MM-DD, days: int (1..14), travelers: int (1..20), budget: number (>0), currency: enum, travelStyle: enum, interests?: string[] }` | Structured JSON + linked `ui://travel/itinerary.html` (`itinerary[]`, `budget`, `weatherSummary`) | Calls destination + weather providers, computes `STYLE_WEIGHTS` budget & day-by-day activities |

### 3.3 MCP Resources Specification

| Sr. | Resource URI | MIME Type | Description & Linked Tool |
|---|---|---|---|
| 1 | `ui://travel/itinerary.html` | `text/html;profile=mcp-app` | Bundled single-file interactive itinerary UI linked via `_meta.ui.resourceUri` to all 3 tools |
| 2 | `travel://guide` | `text/markdown` | TravelPilot planning guide explaining weather-aware scheduling and destination resolution |
| 3 | `travel://budget-methodology` | `text/markdown` | Documentation of travel style weights (`budget`, `mid-range`, `luxury`, etc.) and FX thresholds |

---

## Section 4: Frontend / UI Development
*Rubric Criterion 4 — 10 Marks | Workflow Step 7*

### 4.1 UI Design & Structure
The frontend (`frontend/`) is built with **React 19**, **TypeScript**, **Vite**, **Tailwind CSS v4**, **Recharts**, and **Framer Motion**, using **Plus Jakarta Sans** and **JetBrains Mono** typography on a dark navy theme:
- **AuthPage:** Local workspace sign-in using `APP_API_KEY` from `.env` to establish an `HttpOnly` session cookie.
- **HomePage:** Live engine status, tool execution count, saved trips counter, configured Gemini model, **Quick Destination Search** (direct `search_destination` call), and suggested prompts.
- **ChatPage:** Multi-turn **AI Travel Chat** powered by Gemini function calling, expandable **Activity Trace**, and inline itinerary rendering.
- **PlannerPage:** Structured **Trip Planner** form (destination, country code, date, days, travelers, budget, currency, style, interests) with direct MCP fallback if Gemini is rate-limited.
- **ItineraryView & SavedTripsPage:** Recharts category budget chart, day-by-day activity cards with weather badges, and SQLite-backed save/rename/download/print actions.
- **Direct MCP Inspector Launcher:** Sidebar **Open MCP Inspector** button that spawns `@modelcontextprotocol/inspector` on demand and opens its authenticated URL.

### 4.2 Key UI Screens & Interface Output Screenshots
- **Screen 1 — Home Dashboard & Quick Destination Search:**  
  [Paste Screenshot]  
  *Caption: Home Dashboard showing live connection status, tool execution count, and Quick Destination Search resolving Goa to Panjim, India.*
- **Screen 2 — AI Travel Chat / Structured Trip Planner & Itinerary View:**  
  [Paste Screenshot]  
  *Caption: Generated 3-day Goa itinerary with Recharts budget breakdown, weather advisories, and expandable Activity Trace.*

---

## Section 5: MCP Tool Integration & Communication
*Rubric Criterion 5 — 15 Marks | Workflow Steps 5, 6 & 8*

### 5.1 Structured Data & SQLite Integration
- **MCP Server Data Layer:** All three MCP tools read structured records from `mcp-server/data/destinations.json` and `mcp-server/data/weather.json` (no hardcoded inline strings inside tool handlers). Ambiguous queries like `Springfield` return multiple candidates (`Illinois` and `Missouri`) until disambiguated with `countryCode`.
- **SQLite Persistence:** The Express backend persists user sessions (`sessions`), saved itineraries (`trips`), and every MCP tool execution (`mcp_logs` with `tool_name`, `arguments_json`, `result_json`, `status`, `duration_ms`) in `data/travelpilot.db` using `better-sqlite3`.
- **LLM Integration:** `backend/src/ai/gemini-agent.ts` converts discovered MCP tools to Gemini `FunctionDeclaration`s using `@google/genai`, runs up to 6 tool-calling iterations, and includes automatic failover between `gemini-3.5-flash-lite` and `gemini-3.1-flash-lite`.

### 5.2 MCP Inspector & Tool Execution Evidence
- **Screenshot 1 — MCP Inspector Server Verification:**  
  [Paste Screenshot showing tools listed & executed with valid JSON output]
- **Screenshot 2 — SQLite Persistence Verification (`trips` / `mcp_logs`):**  
  [Paste Screenshot confirming saved trip rows in `data/travelpilot.db`]

---

## Section 6: UI Resources & Rendering
*Rubric Criterion 6 — 10 Marks | Workflow Steps 7 & 8*

### 6.1 Linking Tools with `ui://` Resources
In `mcp-server/src/index.ts`, tools are registered using `registerAppTool` from `@modelcontextprotocol/ext-apps/server` with `_meta: { ui: { resourceUri: 'ui://travel/itinerary.html' } }`. The resource `ui://travel/itinerary.html` is registered via `registerAppResource` with MIME type `RESOURCE_MIME_TYPE` (`text/html;profile=mcp-app`), serving the single-file Vite bundle (`mcp-app/dist/index.html`, ~215 KB) built from `mcp-app/src/main.ts` using `@modelcontextprotocol/ext-apps` (`App` bridge).

### 6.2 Host End-to-End Rendering Output
- **Screenshot 1 — MCP Server Connected to Host (VS Code / MCP Inspector):**  
  [Paste Screenshot showing `travelpilot-mcp-server` active with 3 tools and 3 resources]
- **Screenshot 2 — End-to-End Workflow Execution:**  
  [Paste Screenshot showing Prompt → Tool Execution → Interactive `ui://travel/itinerary.html` Rendered]

---

## Section 7: Security & Error Handling
*Rubric Criterion 7 — 10 Marks | Workflow Step 9*

### 7.1 Security & Resilience Checklist

| Security / Error Handling Aspect | Implementation Details | Status |
|---|---|---|
| **Input Schema & Parameter Validation** | Strict Zod schemas in `mcp-server/src/schemas/travel.ts` and `backend/src/routes/api.ts` (bounds on days 1–14, travelers 1–20, budget > 0, valid dates) | Implemented |
| **Access Control & Permission Checks** | `APP_API_KEY` timing-safe login, `HttpOnly` `SameSite=Lax` signed session cookies, `requireAuth` middleware, and `owner_id` isolation on `trips` | Implemented |
| **Secrets & Environment Management** | `APP_API_KEY` and `GEMINI_API_KEY` stored in `.env` (gitignored), auto-generated via `npm run setup`, and masked via `redactSecrets()` in logs/errors | Implemented |
| **Exception & Error Response Handling** | `formatToolError()` returns structured MCP `isError: true` payloads; Gemini agent includes 25s timeout, 503/429 model failover, and direct MCP fallback on `/api/plan` | Implemented |

### 7.2 Error Handling Output Screenshot
[Paste screenshot from MCP Inspector showing graceful `validation_error` when negative budget `-500` is passed to `create_travel_itinerary`]

---

## Section 8: Testing & Validation
*Rubric Criterion 8 — 5 Marks | Workflow Steps 6 & 10*

### 8.1 Tool & UI Functional Test Case Log

| Test ID | Tool / UI Flow Tested | Test Input | Expected Output | Actual Output | Status |
|---|---|---|---|---|---|
| **TC-01** | `search_destination` (Valid) | `{ destination: "Goa", countryCode: "IN", limit: 5 }` | `status: "resolved"`, Panjim/Goa coords & nearby places | Resolved `Panjim, Goa, India` with 5 nearby places (`INSP-04`) | Pass |
| **TC-02** | `ui://travel/itinerary.html` | `resources/read` on `ui://travel/itinerary.html` | `text/html;profile=mcp-app` bundle returned | Returned `215,502` bytes HTML (`INSP-03`) | Pass |
| **TC-03** | Invalid Input Validation | `create_travel_itinerary` with `budget: -500` | Structured `validation_error` (`isError: true`) | Rejected negative budget cleanly (`INSP-08`) | Pass |
| **TC-04** | SQLite Persistence & Isolation | `POST /api/trips`, `PATCH /api/trips/:id`, `DELETE` | Trip saved, renamed, owner-isolated, deleted | All 5 Express API integration tests passed | Pass |
| **TC-05** | Edge Case & Ambiguity | `search_destination` `"Springfield"`, weather `>16` days | `ambiguous` candidates; `unavailable` weather | `Springfield` returned 2 candidates (`INSP-05`); `>16d` returned `unavailable` | Pass |

**Automated Verification Summary:**
- `npm test` (Vitest): **16/16 passed** across `tests/unit/mcp-tools.test.ts` (8), `tests/integration/mcp-protocol.test.ts` (3), and `tests/integration/backend-api.test.ts` (5).
- `npm run test:inspector`: **8/8 passed** (`INSP-01` through `INSP-08`).

### 8.2 Bugs Encountered & Resolved
- **Bug 1:** Searching `"goa"` in Quick Destination resolved to *Genoa, Italy* via fuzzy geocoding.  
  **Fix:** Created `mcp-server/data/destinations.json` with explicit aliases (`"goa"` -> `Panjim, Goa, India`) and exact/alias-first sorting in `geocoding.ts`.
- **Bug 2:** `gemini-2.5-flash` returned `404 NOT_FOUND` and `gemini-3.5-flash` experienced 503/429 timeouts during chat/planning.  
  **Fix:** Switched default model to `gemini-3.5-flash-lite`, added 25s request timeouts + automatic failover to `gemini-3.1-flash-lite` in `gemini-agent.ts`, and added a direct MCP fallback on `/api/plan`.
- **Bug 3:** Clicking the Inspector link in the UI hit `ERR_CONNECTION_REFUSED` when Inspector was not running.  
  **Fix:** Added `backend/src/mcp/inspector-manager.ts` + `POST /api/mcp/inspector/launch` and wired the **Open MCP Inspector** sidebar button to launch and open the authenticated Inspector URL automatically.

---

## Section 9: Innovation & Real-World Applicability
*Rubric Criterion 9 — 5 Marks*

### 9.1 Originality & Practical Usefulness
TravelPilot AI demonstrates how MCP turns an LLM from a stateless text generator into a verifiable planning system:
- **Weather-Conditioned Activity Planning:** Automatically classifies each trip day as `outdoor`, `mixed`, or `indoor` based on rain probability, wind speed, and WMO weather codes.
- **Exact Budget Arithmetic:** Enforces exact category totals (`accommodation + transportation + food + activities + emergencyReserve == totalEstimatedExpenses`) with feasibility warnings for tight budgets.
- **Dual Host Portability:** The exact same `travelpilot-mcp-server` powers both the custom React/Express web application and external MCP hosts like VS Code and MCP Inspector.

### 9.2 Future Enhancements
- **Enhancement 1:** Expand `destinations.json` and `weather.json` (or add a toggleable live-API mode) to cover additional global cities and seasonal climate profiles.
- **Enhancement 2:** Add multi-user OAuth / role-based accounts and collaborative trip sharing.
- **Enhancement 3:** Deploy the MCP server over Streamable HTTP/SSE for remote cloud hosting alongside the web frontend.

---

## Section 10 & 11: Presentation, Live Demo & Viva Readiness
*Rubric Criteria 10 & 11 — 5 + 10 = 15 Marks | Workflow Step 11*

### 10.1 Pre-Demo & Viva Verification Checklist
- [x] MCP server builds and runs cleanly without errors (`npm run build:mcp`)
- [x] All tools verified independently in MCP Inspector (`npm run test:inspector` — 8/8 passed)
- [x] `ui://travel/itinerary.html` resource verified (`text/html;profile=mcp-app`) and host config ready in `.vscode/mcp.json`
- [x] Structured JSON datasets (`destinations.json`, `weather.json`) and SQLite persistence (`data/travelpilot.db`) verified
- [ ] GitHub repository submitted with `README.md` setup guide (`.env` excluded)
- [ ] Every group member is prepared for individual viva on their owned module and full MCP flow

---

## Group Declaration

We hereby declare that this MCP App Capstone Project and report are the original collaborative work of our group, and each member has contributed to and can explain the implementation.

| Student Name | Roll Number | Owned Module | Signature |
|---|---|---|---|
| [Enter Name] | [Enter Roll No.] | MCP Server & Tools | ____________________ |
| [Enter Name] | [Enter Roll No.] | UI Resources | ____________________ |
| [Enter Name] | [Enter Roll No.] | Security & Error Handling | ____________________ |
| [Enter Name] | [Enter Roll No.] | Testing & Host Integration | ____________________ |

---

## Appendix: Faculty Evaluation Sheet
*(Evaluator Use Only — 100 Marks Total)*

| Sr. No. | Evaluation Criterion | Max Marks | Marks Awarded |
|---|---|---|---|
| 1 | Problem Identification & Project Planning | 5 | [ ] |
| 2 | MCP Architecture & Conceptual Understanding | 10 | [ ] |
| 3 | MCP Server Development | 15 | [ ] |
| 4 | Frontend / UI Development | 10 | [ ] |
| 5 | MCP Tool Integration & Communication | 15 | [ ] |
| 6 | UI Resources & Rendering | 10 | [ ] |
| 7 | Security & Error Handling | 10 | [ ] |
| 8 | Testing & Validation | 5 | [ ] |
| 9 | Innovation & Real-World Applicability | 5 | [ ] |
| 10 | Project Presentation & Demonstration | 5 | [ ] |
| 11 | Viva Voce (Individual Technical Understanding) | 10 | [ ] |
| **Total** | **Comprehensive Capstone Evaluation** | **100** | **[ ]** |

**Evaluator Remarks:**  
[Enter evaluator qualitative feedback, observations during demonstration, and recommendations for improvement.]
