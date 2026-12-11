# API Documentation — TravelPilot AI

## 1. Backend Express REST API (`http://localhost:3001/api`)

### Public Endpoints
- `GET /api/health`
  - Returns server status, MCP client connection state, `geminiConfigured` boolean, and `geminiModel`. Never exposes secret keys.
- `POST /api/auth/login`
  - Body: `{ "apiKey": "<APP_API_KEY>" }`
  - Sets `HttpOnly; SameSite=Lax` cookie `tp_session` on success. Rate limited to 20 requests/minute.
- `POST /api/auth/logout`
  - Revokes session token in SQLite and clears `tp_session`.
- `GET /api/auth/me`
  - Returns `{ "authenticated": boolean, "ownerId"?: string }`.

### Authenticated Endpoints (Require `tp_session` cookie or `x-api-key` header)
- `POST /api/chat`
  - Body: `{ "message": string, "history": Array<{ "role": "user" | "assistant", "content": string }> }`
  - Runs Gemini function-calling loop with discovered MCP tools and returns `{ reply, model, toolTraces, itinerary, destination, weather }`.
- `POST /api/plan`
  - Body: `{ destination, countryCode?, startDate, days, travelers, budget, currency, travelStyle, interests }`
  - Routes structured trip parameters through the Gemini + MCP workflow.
- `GET /api/mcp/status`
  - Returns MCP connection state, serverInfo, discovered tools, registered resources, execution stats, and recent SQLite logs.
- `POST /api/mcp/call`
  - Body: `{ "toolName": string, "arguments": Record<string, unknown> }`
  - Invokes an allowlisted MCP tool directly through `McpClientService`.
- `GET /api/mcp/resource?uri=<encoded_uri>`
  - Reads a registered MCP resource (`travel://guide`, `travel://budget-methodology`, `ui://travel/itinerary.html`).
- `GET /api/trips` — Lists saved trips for the authenticated owner.
- `POST /api/trips` — Persists a generated itinerary to SQLite.
- `GET /api/trips/:id` — Retrieves a saved trip owned by the caller.
- `PATCH /api/trips/:id` — Renames a saved trip owned by the caller.
- `DELETE /api/trips/:id` — Deletes a saved trip owned by the caller.

## 2. TravelPilot MCP Server (`travelpilot-mcp-server`)
- **Transport:** `stdio` (JSON-RPC 2.0)
- **Tools:**
  1. `search_destination` (`destination`, `countryCode?`, `interests?`, `limit?`)
  2. `get_travel_weather` (`latitude`, `longitude`, `startDate`, `endDate`)
  3. `create_travel_itinerary` (`destination`, `countryCode?`, `startDate`, `days`, `travelers`, `budget`, `currency`, `travelStyle`, `interests?`) — linked to `ui://travel/itinerary.html`
- **Resources:** `travel://guide`, `travel://budget-methodology`, `ui://travel/itinerary.html`
