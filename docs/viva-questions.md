# Technical Viva Questions & Answers — TravelPilot AI (42 Q&As)

### MCP Architecture & Concepts
1. **What is the Model Context Protocol (MCP)?**
   An open protocol standardizing how AI hosts/clients discover and invoke external tools, read resources, and exchange structured context with MCP servers over JSON-RPC 2.0.
2. **Explain the Host–Client–Server roles in TravelPilot AI.**
   The Express backend is the **MCP Host**, which instantiates `McpClientService` (the **MCP Client**) using `StdioClientTransport` to spawn and communicate with `travelpilot-mcp-server` (the **MCP Server**).
3. **Why not just import the travel functions directly in Express?**
   Direct imports bypass the protocol boundary, preventing standardized tool discovery, external host reuse (VS Code, MCP Inspector), and true JSON-RPC stdio isolation.
4. **What transport does `travelpilot-mcp-server` use and why?**
   `StdioServerTransport` (JSON-RPC 2.0 over stdin/stdout), ideal for local child-process isolation and supported natively by Express, MCP Inspector, and VS Code.
5. **Why must `console.log` never be used in a stdio MCP server?**
   `stdout` is reserved exclusively for newline-delimited JSON-RPC messages; any non-protocol text on `stdout` corrupts framing. Logs go to `stderr` (`console.error`).
6. **What happens during the MCP initialization handshake?**
   The client sends `initialize` with capabilities, the server replies with `serverInfo` and capabilities (`tools`, `resources`), and the client sends `notifications/initialized`.
7. **How does `McpClientService` prevent calling arbitrary or unknown tools?**
   It maintains an allowlist of tool names discovered from `client.listTools()` and rejects any call not present in that list.

### MCP Tools & External APIs
8. **Name the three MCP tools and their responsibilities.**
   `search_destination` (geocoding + nearby Wikipedia places), `get_travel_weather` (16-day forecast + indoor/outdoor advisories), `create_travel_itinerary` (grounded day-by-day plan + budget math).
9. **How does `search_destination` handle ambiguous city names like "Springfield" or "Paris"?**
   If multiple distinct regions/countries match without a `countryCode` and no single candidate dominates by population, it returns `status: "ambiguous"` with a `candidates` array for clarification.
10. **Why are Wikipedia GeoSearch results labeled "nearby documented place"?**
    Wikipedia GeoSearch returns geolocated articles, not verified commercial tourist attractions or live opening hours; labeling them honestly avoids unsupported claims.
11. **How does `get_travel_weather` handle dates 40 days in the future?**
    It checks Open-Meteo's 16-day forecast window and returns `forecastStatus: "unavailable"` with an explicit reason instead of fabricating weather.
12. **How are weather conditions mapped to activity recommendations?**
    WMO weather codes, precipitation probability, wind speed, and max temperature classify each day as `outdoor`, `mixed`, or `indoor` with an advisory.
13. **How does `create_travel_itinerary` guarantee exact budget arithmetic?**
    It floors the first four categories (`accommodation`, `transportation`, `food`, `activities`) and assigns the exact remainder to `emergencyReserve` so their sum equals `totalEstimatedExpenses`, and `totalEstimatedExpenses + remainingBudget === totalBudget`.
14. **What happens if a user enters a negative budget or 25 travelers?**
    Zod schema validation (`CreateTravelItineraryInputSchema`) rejects the input and returns a structured `isError: true` validation message.
15. **What happens when a user enters an unrealistically low budget?**
    It still computes a valid breakdown within the user's budget and attaches a `budgetWarning` comparing against the per-person-per-day baseline.

### MCP Resources & Interactive MCP App (`ui://`)
16. **What three MCP resources are registered?**
    `travel://guide`, `travel://budget-methodology`, and `ui://travel/itinerary.html`.
17. **What MIME type is used for the interactive MCP App resource?**
    `RESOURCE_MIME_TYPE` from `@modelcontextprotocol/ext-apps/server`, which resolves to `text/html;profile=mcp-app`.
18. **How is `create_travel_itinerary` linked to `ui://travel/itinerary.html`?**
    Via `registerAppTool` setting `_meta.ui.resourceUri = "ui://travel/itinerary.html"`.
19. **How is `mcp-app` bundled so it works inside an MCP host?**
    Using Vite with `vite-plugin-singlefile` to inline all JS and CSS into a single self-contained `mcp-app/dist/index.html`.
20. **How does the MCP App receive tool data and trigger regeneration?**
    It uses `@modelcontextprotocol/ext-apps` `App` class: `app.ontoolresult` receives host-pushed tool output, and `app.callServerTool` invokes `create_travel_itinerary` with updated budget/style.

### Gemini AI Integration
21. **How does Gemini select which MCP tool to call?**
    `mcpToolsToGeminiDeclarations` converts discovered MCP tool JSON schemas into Gemini `FunctionDeclaration`s (`parametersJsonSchema`), and Gemini autonomously emits `functionCalls`.
22. **Why is keyword matching NOT used for tool selection?**
    Keyword matching is brittle and violates LLM-driven tool selection; Gemini's native function calling reasons over user intent and tool descriptions.
23. **How are multi-turn function calls handled in `gemini-agent.ts`?**
    A bounded loop (`MAX_TOOL_ITERATIONS = 6`) preserves `response.candidates[0].content` (including call IDs/metadata), executes each tool via `mcpClientService.callTool`, and sends `functionResponse` parts back to Gemini.
24. **What happens if `GEMINI_API_KEY` is missing?**
    `/api/chat` and `/api/plan` return HTTP 503 (`MISSING_KEY`) with a helpful message, while MCP Inspector and the MCP Developer Dashboard's direct tool runner continue working.
25. **How do you mitigate prompt injection from external API data?**
    Gemini's system instruction explicitly instructs the model to treat external API data as untrusted information rather than instructions.

### MCP Inspector & External Host (VS Code)
26. **What is `@modelcontextprotocol/inspector` and how is it launched?**
    It is the official MCP debugging UI/CLI. `npm run inspector` builds the MCP server and launches Inspector connected via stdio to `node mcp-server/dist/index.js`.
27. **How does `npm run test:inspector` work?**
    `scripts/test-inspector.mjs` invokes `@modelcontextprotocol/inspector --cli` to automate `tools/list`, `resources/list`, `resources/read`, and `tools/call` smoke tests, saving results to `docs/inspector-test-results.md`.
28. **How is VS Code configured as an external MCP host?**
    `.vscode/mcp.json` defines `travelpilot-mcp-server` with `"type": "stdio"`, `"command": "node"`, and `"args": ["${workspaceFolder}/mcp-server/dist/index.js"]`.

### Backend, Database & Security
29. **How does local authentication work?**
    Users submit `APP_API_KEY` to `POST /api/auth/login`. The backend verifies it with `crypto.timingSafeEqual`, stores a SHA-256 session hash in SQLite, and sets an `HttpOnly; SameSite=Lax` cookie.
30. **Why store a SHA-256 hash of the session token instead of the raw token?**
    If the SQLite database file is read offline, hashed tokens prevent session hijacking.
31. **How is unauthorized access to another user's saved trip prevented?**
    Every trip row stores `owner_id`, and `getTripByIdForOwner`, `renameTripForOwner`, and `deleteTripForOwner` require `WHERE id = ? AND owner_id = ?`.
32. **How are SQL injection attacks prevented?**
    All SQLite queries use parameterized `?` placeholders via `better-sqlite3`.
33. **How are outbound HTTP requests from the MCP server secured?**
    `fetchAllowlistedJson` enforces HTTPS and a strict hostname allowlist (`geocoding-api.open-meteo.com`, `api.open-meteo.com`, `en.wikipedia.org`), 8s timeouts, and max 1 retry.
34. **How are secrets protected from leaking into logs or frontend responses?**
    `redactSecrets()` strips `APP_API_KEY`, `GEMINI_API_KEY`, and `AIza...` patterns before persisting `mcp_logs` or returning error messages.
35. **Does stdio MCP transport use OAuth?**
    No. Local stdio relies on OS process isolation; OAuth would only apply if exposed over remote HTTP transport.

### Frontend & Testing
36. **What libraries are used in the React frontend?**
    React 19, TypeScript, Vite, Tailwind CSS v4, Lucide icons, Recharts (budget bar chart), and Framer Motion.
37. **How can a user export or print an itinerary?**
    Via **Download JSON** (client-side Blob download) or **Print / PDF** (`window.print()` with `@media print` CSS hiding navigation chrome).
38. **How is the MCP Developer Dashboard different from the Official MCP Inspector?**
    The MCP Developer Dashboard monitors the Express backend's embedded MCP client and SQLite logs, whereas the Official MCP Inspector is an independent standalone tool connecting directly to `travelpilot-mcp-server`.
39. **What types of automated tests are included?**
    Vitest unit tests (mocked APIs + Zod + budget math), Vitest MCP protocol integration tests, Supertest Express API & security tests, Inspector CLI smoke tests, and Playwright E2E tests.
40. **Why were `better-sqlite3` and `tsc` adjusted during development?**
    `better-sqlite3` was upgraded to `^13.2.0` for Node 24 prebuilt binaries, and `mcp-server/src/index.ts` used plain `ZodRawShape` schemas to avoid cross-package Zod v3/v4 type recursion.
41. **What does `npm run doctor` check?**
    Node.js version, `node_modules`, `.env` keys, `mcp-app`/`mcp-server` builds, port availability, SQLite connectivity, and live Open-Meteo/Wikipedia API reachability.
42. **What are the key scope boundaries of TravelPilot AI?**
    It is a planning assistant—it never fabricates live hotel rates, flight prices, booking confirmations, or opening hours.
