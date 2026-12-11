# System Architecture — TravelPilot AI

## Overview
TravelPilot AI implements a genuine **MCP Host–Client–Server** architecture. The Express backend acts as the MCP Host containing an embedded MCP Client (`@modelcontextprotocol/sdk/client`) and a Gemini AI reasoning loop (`@google/genai`). The MCP Server (`travelpilot-mcp-server`) runs as an isolated child process communicating via **JSON-RPC 2.0 over stdio**.

## Architecture Diagram

```mermaid
flowchart TB
    User["User (Browser)"] --> React["React + Vite + Tailwind Frontend"]
    React -->|"HTTP/JSON + Session Cookie"| Express["Express Backend / MCP Host"]
    Express -->|"Auth, Rate Limit, Zod"| Middleware["Security & Validation Layer"]
    Express -->|"Persistence"| SQLite[("SQLite Database")]
    Express -->|"Function Calling"| Gemini["Google Gemini API (@google/genai)"]
    Express -->|"Official MCP Client"| Client["MCP Client (StdioClientTransport)"]
    Client <-->|"JSON-RPC 2.0 over stdio"| Server["TravelPilot MCP Server"]

    Inspector["Official MCP Inspector"] <-->|"JSON-RPC 2.0 over stdio"| Server
    VSCode["VS Code / External MCP Host"] <-->|"JSON-RPC 2.0 over stdio"| Server

    subgraph MCP_Server["travelpilot-mcp-server"]
        T1["Tool: search_destination"]
        T2["Tool: get_travel_weather"]
        T3["Tool: create_travel_itinerary"]
        R1["Resource: travel://guide"]
        R2["Resource: travel://budget-methodology"]
        R3["UI Resource: ui://travel/itinerary.html"]
    end

    Server --> MCP_Server
    T1 --> Geo["Open-Meteo Geocoding API"]
    T1 --> Wiki["Wikipedia GeoSearch API"]
    T2 --> Weather["Open-Meteo Forecast API"]
    T3 --> Geo
    T3 --> Wiki
    T3 --> Weather
```

## Sequence Diagram (Gemini + MCP Tool Execution)

```mermaid
sequenceDiagram
    actor User
    participant FE as React Frontend
    participant BE as Express Host + Gemini
    participant MC as MCP Client
    participant MS as TravelPilot MCP Server
    participant API as Open-Meteo / Wikipedia

    User->>FE: "Plan a 3-day Goa trip for 2 under ₹20,000"
    FE->>BE: POST /api/chat (authenticated)
    BE->>MC: listTools()
    MC-->>BE: [search_destination, get_travel_weather, create_travel_itinerary]
    BE->>BE: Convert MCP schemas to Gemini FunctionDeclarations
    BE->>Gemini: generateContent(prompt, tools)
    Gemini-->>BE: FunctionCall: search_destination({destination: "Goa"})
    BE->>MC: callTool("search_destination", args)
    MC->>MS: JSON-RPC tools/call (stdio)
    MS->>API: Fetch Geocoding + GeoSearch
    API-->>MS: Verified coordinates & nearby places
    MS-->>MC: Structured tool result
    MC-->>BE: Tool result + execution log
    BE->>Gemini: FunctionResponse(result)
    Gemini-->>BE: FunctionCall: create_travel_itinerary(...)
    BE->>MC: callTool("create_travel_itinerary", args)
    MC->>MS: JSON-RPC tools/call (stdio)
    MS-->>MC: Structured itinerary + budget + weather
    BE->>Gemini: FunctionResponse(itinerary)
    Gemini-->>BE: Final grounded response
    BE-->>FE: Response + itinerary JSON + sanitized MCP trace
    FE-->>User: Render itinerary, charts & MCP trace
```
