# Live Demonstration Script — TravelPilot AI

## Step 1: Health & Preflight Check
Run in terminal:
```bash
npm run doctor
```
Show that Node.js, `.env`, `mcp-app`, `mcp-server`, SQLite, and live Open-Meteo/Wikipedia APIs all report `[PASS]`.

## Step 2: Independent MCP Inspector Demonstration
Run in terminal:
```bash
npm run inspector
```
1. Open the Inspector URL printed in the terminal (`http://localhost:6274` with its session token).
2. Connect using **STDIO** (`node mcp-server/dist/index.js`).
3. Click **List Tools** -> show `search_destination`, `get_travel_weather`, `create_travel_itinerary`.
4. Run `search_destination` with `{"destination": "Goa", "countryCode": "IN"}` -> show real coordinates and Wikipedia places.
5. Run `search_destination` with `{"destination": "Springfield"}` -> show `status: "ambiguous"` with candidate cities.
6. Run `create_travel_itinerary` with negative budget `-500` -> show Zod validation error.
7. Click **List Resources** -> show `travel://guide`, `travel://budget-methodology`, `ui://travel/itinerary.html`.
8. Read `ui://travel/itinerary.html` -> show `text/html;profile=mcp-app` bundled HTML.

## Step 3: TravelPilot Web Application Demonstration
Run in terminal:
```bash
npm run dev
```
1. Open `http://localhost:5173`.
2. Sign in using `APP_API_KEY` from `.env`.
3. Show **Home Dashboard**: live MCP connection status, tool execution count, quick destination search.
4. Open **MCP Developer Dashboard**: run a tool directly, inspect JSON schemas, view SQLite execution logs, and show the **MCP Inspector** button.
5. Open **AI Travel Chat** or **Trip Planner** (with `GEMINI_API_KEY` set in `.env`): submit *"Plan a 3-day Goa trip for two people under 20000 INR. I like beaches and local food."*
6. Expand **MCP Execution Trace** to prove Gemini called the real MCP tools over stdio.
7. Review **Itinerary Results** (Recharts budget chart, day-by-day cards, weather advisories), click **Save Trip**, then open **Saved Trips** to rename/download/print.

## Step 4: VS Code External Host Demonstration
1. Open the `TravelPilot-AI` folder in VS Code.
2. Open `.vscode/mcp.json` and start `travelpilot-mcp-server`.
3. In Copilot Chat (Agent mode), ask it to create a 3-day Goa itinerary -> observe `create_travel_itinerary` invocation and `ui://travel/itinerary.html` MCP App rendering.
