# Project Plan — TravelPilot AI

| Phase | Milestone | Key Deliverables |
|---|---|---|
| Phase 1 | Planning & Setup | Monorepo workspaces, Git init, SDK compatibility check, `.env.example`, `.gitignore`, architecture docs |
| Phase 2 | MCP Server | `travelpilot-mcp-server` with `search_destination`, `get_travel_weather`, `create_travel_itinerary`, and 3 MCP resources |
| Phase 3 | MCP Inspector | Official `@modelcontextprotocol/inspector` setup, CLI smoke tests (`test:inspector`), `docs/inspector-test-results.md` |
| Phase 4 | Backend MCP Client & Gemini | Express host, `McpClientService` over stdio, Gemini function-calling agent, SQLite persistence, auth & security |
| Phase 5 | React Frontend | Auth page, Home dashboard, AI Travel Chat, Trip Planner, Itinerary Results, MCP Developer Dashboard, Saved Trips, About |
| Phase 6 | Embedded MCP App & VS Code | `ui://travel/itinerary.html` single-file bundle, `registerAppTool`/`registerAppResource`, `.vscode/mcp.json` |
| Phase 7 | Security & Testing | Vitest unit/integration tests, Supertest API tests, Playwright E2E tests, live API smoke tests, `npm run doctor` |
| Phase 8 | Documentation & Presentation | Full academic report, 12-slide presentation outline, 40+ viva Q&As, demo script, rubric checklist |
