# MCP Inspector Smoke Test Results

- **Execution Timestamp:** 2026-12-11T14:31:36.265Z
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
| INSP-05 | search_destination (ambiguous Springfield) | PASS | status=ambiguous, candidates=8 |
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
    "name": "Goa",
    "country": "India",
    "countryCode": "IN",
    "region": "Rajasthan",
    "latitude": 24.60243,
    "longitude": 72.72583,
    "timezone": "Asia/Kolkata"
  },
  "firstPlace": {
    "pageId": 784228,
    "name": "Dilwara Temples",
    "latitude": 24.609305555555558,
    "longitude": 72.72305555555556,
    "distanceMeters": 814,
    "classification": "nearby documented place",
    "sourceUrl": "https://en.wikipedia.org/?curid=784228"
  }
}
```

### INSP-05: search_destination (ambiguous Springfield)
```json
{
  "status": "ambiguous",
  "candidateCount": 8
}
```

### INSP-06: get_travel_weather (Goa 3-day forecast)
```json
{
  "forecastStatus": "available",
  "firstDay": {
    "date": "2026-12-12",
    "minTempC": 21.9,
    "maxTempC": 33.8,
    "rainProbabilityPercent": 0,
    "weatherCode": 2,
    "condition": "Partly cloudy",
    "windSpeedMaxKmh": 16.2,
    "recommendedActivityType": "outdoor",
    "advisory": "Favorable conditions for outdoor sightseeing, walking tours, and viewpoints."
  }
}
```

### INSP-07: create_travel_itinerary (Goa 3d, 20000 INR)
```json
{
  "tripSummary": {
    "destination": "Goa",
    "country": "India",
    "countryCode": "IN",
    "region": "Rajasthan",
    "latitude": 24.60243,
    "longitude": 72.72583,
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
