# MCP Workflow — TravelPilot AI

## 1. Transport & Lifecycle
TravelPilot AI uses **JSON-RPC 2.0 over stdio** (`StdioServerTransport` on the server, `StdioClientTransport` on the host/client).
1. **Spawn:** The MCP Host (Express Backend, MCP Inspector, or VS Code) spawns `node mcp-server/dist/index.js`.
2. **Initialize:** Host sends `initialize` with client capabilities; Server responds with `serverInfo` (`name: "travelpilot-mcp-server"`, `version: "1.0.0"`) and capabilities (`tools`, `resources`).
3. **Initialized Notification:** Host sends `notifications/initialized`.
4. **Discovery:** Host calls `tools/list` and `resources/list` to discover the 3 tools and 3 resources.
5. **Invocation:** Host calls `tools/call` with `{ name, arguments }` and receives structured JSON + human-readable text content.
6. **Resource Read:** Host calls `resources/read` with `{ uri }` to fetch `travel://guide`, `travel://budget-methodology`, or `ui://travel/itinerary.html`.

## 2. Stdio Discipline
- `stdout` is reserved **exclusively** for newline-delimited JSON-RPC 2.0 messages.
- All diagnostic logs, warnings, and errors are written to `stderr` (`console.error`).

## 3. Registered Tools
| Tool Name | External APIs | UI Resource Link |
|---|---|---|
| `search_destination` | Open-Meteo Geocoding + Wikipedia GeoSearch | — |
| `get_travel_weather` | Open-Meteo Forecast API | — |
| `create_travel_itinerary` | Geocoding + Wikipedia GeoSearch + Forecast | `_meta.ui.resourceUri = "ui://travel/itinerary.html"` |

## 4. Registered Resources
| URI | MIME Type | Purpose |
|---|---|---|
| `travel://guide` | `text/markdown` | Usage guide for the three travel MCP tools |
| `travel://budget-methodology` | `text/markdown` | Transparent formula & assumptions for planning estimates |
| `ui://travel/itinerary.html` | `text/html;profile=mcp-app` | Interactive MCP App UI for itinerary visualization & budget regeneration |
