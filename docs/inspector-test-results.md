# MCP Inspector Smoke Test Results

- **Execution Timestamp:** 2026-12-11T17:18:00.279Z
- **Inspector Package:** `@modelcontextprotocol/inspector@2.19.0`
- **Server Entrypoint:** `node mcp-server/dist/index.js` (STDIO transport)
- **Overall Status:** ALL PASSED (8/8)

## Summary Table

| Test ID | Check | Status | Details |
|---|---|---|---|
| INSP-01 | tools/list & UI metadata | PASS | Discovered 3 tools; _meta.ui.resourceUri=ui://travel/itinerary.html |
| INSP-02 | resources/list | PASS | Discovered 3 resources: travel://guide, travel://budget-methodology, ui://travel/itinerary.html |
| INSP-03 | resources/read ui://travel/itinerary.html | PASS | mimeType=text/html;profile=mcp-app, htmlBytes=215502 |
| INSP-04 | search_destination (Goa, IN) | PASS | status=resolved, nearbyPlaces=4 |
| INSP-05 | search_destination (ambiguous Springfield) | PASS | status=ambiguous, candidates=2 |
| INSP-06 | get_travel_weather (Goa 3-day forecast) | PASS | forecastStatus=available, days=3 |
| INSP-07 | create_travel_itinerary (Goa 3d, 20000 INR) | PASS | status=generated, days=3, sum=19000==19000 |
| INSP-08 | Invalid input rejection (negative budget) | PASS | Rejected negative budget cleanly |

## Sanitized Sample Outputs

### INSP-01: tools/list & UI metadata
```json
{
  "toolNames": [
    "search_destination",
    "get_travel_weather",
    "create_travel_itinerary"
  ],
  "uiMeta": {
    "ui": {
      "resourceUri": "ui://travel/itinerary.html"
    },
    "ui/resourceUri": "ui://travel/itinerary.html"
  }
}
```

### INSP-02: resources/list
```json
{
  "resUris": [
    "travel://guide",
    "travel://budget-methodology",
    "ui://travel/itinerary.html"
  ]
}
```

### INSP-03: resources/read ui://travel/itinerary.html
```json
{
  "uri": "ui://travel/itinerary.html",
  "mimeType": "text/html;profile=mcp-app",
  "bytes": 215502
}
```

### INSP-04: search_destination (Goa, IN)
```json
{
  "status": "resolved",
  "destination": {
    "name": "Panjim",
    "country": "India",
    "countryCode": "IN",
    "region": "Goa",
    "latitude": 15.49574,
    "longitude": 73.82624,
    "timezone": "Asia/Kolkata"
  },
  "firstPlace": {
    "pageId": 100101,
    "name": "Miramar Beach",
    "latitude": 15.4819,
    "longitude": 73.8075,
    "distanceMeters": 2530,
    "classification": "nearby documented place",
    "sourceUrl": "https://en.wikipedia.org/wiki/Miramar,_Goa"
  }
}
```

### INSP-05: search_destination (ambiguous Springfield)
```json
{
  "status": "ambiguous",
  "candidateCount": 2
}
```

### INSP-06: get_travel_weather (Goa 3-day forecast)
```json
{
  "forecastStatus": "available",
  "firstDay": {
    "date": "2026-12-12",
    "minTempC": 23.5,
    "maxTempC": 32.1,
    "rainProbabilityPercent": 10,
    "weatherCode": 0,
    "condition": "Clear sky",
    "windSpeedMaxKmh": 12.4,
    "recommendedActivityType": "outdoor",
    "advisory": "Favorable conditions for outdoor sightseeing, walking tours, and viewpoints."
  }
}
```

### INSP-07: create_travel_itinerary (Goa 3d, 20000 INR)
```json
{
  "tripSummary": {
    "destination": "Panjim",
    "country": "India",
    "countryCode": "IN",
    "region": "Goa",
    "latitude": 15.49574,
    "longitude": 73.82624,
    "timezone": "Asia/Kolkata",
    "startDate": "2026-12-12",
    "endDate": "2026-12-14",
    "days": 3,
    "travelers": 2,
    "travelStyle": "budget",
    "interests": []
  },
  "budget": {
    "currency": "INR",
    "totalBudget": 20000,
    "isPlanningEstimate": true,
    "estimateDisclaimer": "All expense figures are planning estimates for budgeting only — not verified live hotel, flight, or market prices.",
    "categories": {
      "accommodation": 6460,
      "transportation": 3800,
      "food": 4370,
      "activities": 2470,
      "emergencyReserve": 1900
    },
    "totalEstimatedExpenses": 19000,
    "remainingBudget": 1000,
    "budgetWarning": null,
    "recommendedMinimumBudget": null
  }
}
```

### INSP-08: Invalid input rejection (negative budget)
```json
{
  "rejected": true
}
```
