# Project Objectives — TravelPilot AI

## Primary Objectives
1. **Natural-Language Destination Discovery:** Resolve destination names to verified geographic coordinates, regions, time zones, and nearby documented landmarks using Open-Meteo Geocoding and Wikipedia GeoSearch APIs.
2. **Weather-Aware Planning:** Retrieve real multi-day weather forecasts (temperature range, rain probability, wind speed, conditions) and suggest indoor/outdoor activity adjustments.
3. **Budget-Conscious Itinerary Generation:** Generate structured day-by-day itineraries (morning, afternoon, evening) with transparent planning expense estimates across accommodation, transport, food, activities, and emergency reserve.
4. **Genuine MCP Host–Client–Server Architecture:** Implement a standalone stdio MCP server (`travelpilot-mcp-server`) using the official `@modelcontextprotocol/sdk`, consumed by both the Express backend MCP Client and external hosts (MCP Inspector, VS Code).
5. **Interactive MCP App (`ui://` Resource):** Register `ui://travel/itinerary.html` using `@modelcontextprotocol/ext-apps` and link it to `create_travel_itinerary` via `_meta.ui.resourceUri` for rich host rendering.
6. **LLM-Driven Tool Selection:** Integrate Google Gemini (`@google/genai`) with function calling to dynamically select and invoke MCP tools without hardcoded keyword routing.
7. **Persistence, Export & Security:** Persist saved trips and sanitized MCP execution logs in SQLite, support itinerary download/print, and enforce API-key authentication, Zod validation, rate limiting, and secret redaction.

## Non-Goals (Scope Boundaries)
- TravelPilot AI is a **planning assistant**, not a live booking engine.
- It never fabricates flight prices, live hotel rates, booking confirmations, or opening hours.
