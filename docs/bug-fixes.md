# Bug Fixes & Engineering Log — TravelPilot AI

| # | Issue Identified | Root Cause | Fix Implemented |
|---|---|---|---|
| 1 | `better-sqlite3@11.9.1` failed native C++ build on Node v24.12.0 (`fatal error: 'climits' file not found`) | Older `better-sqlite3` lacked prebuilt `darwin-arm64` binaries for Node 24 ABI | Upgraded `better-sqlite3` to `^13.2.0` in `backend/package.json` with Node 24 prebuilt support |
| 2 | `tsc` out-of-memory in `mcp-server` when calling `server.registerTool` / `registerAppTool` | Structural type recursion between `@modelcontextprotocol/sdk` (`zod` v3) and `@modelcontextprotocol/ext-apps` (`zod/v4` & `@modelcontextprotocol/server` types) | Passed plain `ZodRawShape` schemas to registration helpers and kept full `.refine()` validation inside tool handlers via `.parse(args)` |
| 3 | `tsc` error `TS2352` on `WeatherResult` conversion in `mcp-server/src/index.ts` | TypeScript strict cast check from interface without index signature to `Record<string, unknown>` | Cast via `result as unknown as Record<string, unknown>` |
| 4 | Express 5 `@types/express@5.0.1` `req.params.id` typed as `string | string[]` | Express 5 parameter type widening | Normalized with `String(req.params.id)` in `backend/src/routes/api.ts` |
| 5 | Supertest `connect EPERM 127.0.0.1` inside restricted sandbox | Sandbox blocks binding ephemeral local TCP sockets | Executed integration tests with appropriate local port-binding permission (`BypassSandbox: true`) |
