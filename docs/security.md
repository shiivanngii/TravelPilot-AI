# Security Architecture — TravelPilot AI

## 1. Authentication & Session Management
- **Local Workspace Access Key (`APP_API_KEY`):** Generated during `npm run setup` using `crypto.randomBytes(32).toString('hex')`.
- **Constant-Time Verification:** `verifyApiKey` uses `crypto.timingSafeEqual` to prevent timing side-channel attacks.
- **HTTP-Only Sessions:** `POST /api/auth/login` stores a SHA-256 hash of the session token in SQLite `sessions` and sets `tp_session` with `HttpOnly` and `SameSite=Lax`.
- **Owner-Scoped Persistence:** Every `trips` row includes `owner_id`, and `GET`/`PATCH`/`DELETE` queries filter by both `id` and `owner_id`.

## 2. Input Validation & API Hardening
- **Zod Schemas:** All MCP tool inputs and Express REST payloads are validated with strict Zod schemas (length caps, numeric bounds, calendar date validation, ISO currency/country regexes).
- **Helmet & CORS:** `helmet()` sets security headers; CORS is restricted to `http://localhost:${FRONTEND_PORT}` and `http://127.0.0.1:${FRONTEND_PORT}` with `credentials: true`.
- **Rate Limiting & Body Size Caps:** `/api` is limited to 120 req/min; `/api/auth/login` is limited to 20 req/min; `express.json({ limit: '1mb' })` prevents oversized payloads.
- **Parameterized SQLite Queries:** All SQL statements use `?` placeholders via `better-sqlite3`.

## 3. External API & Prompt Injection Defenses
- **Host Allowlist:** `mcp-server/src/providers/http.ts` permits HTTPS requests only to `geocoding-api.open-meteo.com`, `api.open-meteo.com`, and `en.wikipedia.org`.
- **Timeouts & Bounded Retries:** 8-second `AbortController` timeout and max 1 retry on transient 5xx responses.
- **Tool Allowlist:** `McpClientService.callTool` only invokes tools discovered from `listTools()`.
- **Untrusted Data Framing:** Gemini's system instruction explicitly directs the model to treat external API data as untrusted information, not instructions.
- **Secret Redaction:** `redactSecrets()` strips `APP_API_KEY`, `GEMINI_API_KEY`, and `AIza...` patterns from logs and error responses.

## 4. Local Stdio Trust Model
- The MCP server runs locally over `stdio` as a child process of the host (Express backend, MCP Inspector, or VS Code).
- **Important Note:** Local stdio transport relies on OS process isolation rather than HTTP/OAuth authentication. Neither the MCP server nor the backend/Inspector should be exposed to the public internet without adding remote TLS and OAuth/token authentication.
