import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const mcpAppHtmlPath = path.resolve(__dirname, '../../../mcp-app/dist/index.html');

export const TRAVEL_GUIDE_MARKDOWN = `# TravelPilot AI — MCP Tool Guide

## Available Tools
1. **search_destination**
   - Resolves a city/region name using the Open-Meteo Geocoding API and fetches nearby documented places within 10 km using Wikipedia GeoSearch.
   - If multiple locations match (e.g., Paris, FR vs Paris, US), returns \`status: "ambiguous"\` with candidate locations so the user can clarify with \`countryCode\`.

2. **get_travel_weather**
   - Fetches multi-day weather forecasts (min/max temperature, precipitation probability, wind speed, WMO weather condition, and indoor/outdoor activity recommendation) from the Open-Meteo Forecast API.
   - Explicitly returns \`forecastStatus: "unavailable"\` when dates fall outside Open-Meteo's 16-day forecast horizon.

3. **create_travel_itinerary**
   - Combines verified destination coordinates, nearby documented places, weather forecasts (where available), and style-weighted budget estimation into a structured day-by-day itinerary.
   - Linked to the interactive \`ui://travel/itinerary.html\` MCP App resource via \`_meta.ui.resourceUri\`.

## Grounding & Limitations
- All budget figures are **planning estimates**, never live hotel, flight, or ticket prices.
- Nearby places are Wikipedia-documented locations, not verified commercial attraction listings or opening-hours databases.
`;

export const BUDGET_METHODOLOGY_MARKDOWN = `# TravelPilot AI — Budget Estimation Methodology

## 1. Allocation Formula
Each generated itinerary allocates 95% of the user's \`budget\` across five planning categories (leaving a 5% unallocated buffer when feasible), weighted by \`travelStyle\`:

| Travel Style | Accommodation | Transportation | Food | Activities | Emergency Reserve |
|---|---:|---:|---:|---:|---:|
| budget | 34% | 20% | 23% | 13% | 10% |
| mid-range | 38% | 18% | 22% | 14% | 8% |
| luxury | 45% | 15% | 20% | 12% | 8% |
| adventure | 28% | 22% | 20% | 20% | 10% |
| family | 36% | 18% | 24% | 14% | 8% |
| relaxation | 42% | 14% | 22% | 14% | 8% |
| solo | 32% | 20% | 23% | 15% | 10% |

## 2. Exact Arithmetic Guarantee
- Individual categories are floored to integers, and \`emergencyReserve\` absorbs any integer rounding remainder so that:
  \`accommodation + transportation + food + activities + emergencyReserve === totalEstimatedExpenses\`
  and \`totalEstimatedExpenses + remainingBudget === totalBudget\`.

## 3. Feasibility Check
- Budgets below the per-person-per-day baseline (e.g., ~INR 1,000/person/day for budget, ~INR 2,500 for mid-range, ~INR 6,000 for luxury, converted via approximate FX rates) trigger an explicit \`budgetWarning\` with actionable adjustment suggestions.
`;

export function loadItineraryAppHtml(): string {
  if (fs.existsSync(mcpAppHtmlPath)) {
    return fs.readFileSync(mcpAppHtmlPath, 'utf8');
  }
  return `<!doctype html>
<html lang="en">
  <body style="font-family:sans-serif;padding:24px;">
    <h2>TravelPilot MCP App bundle not built</h2>
    <p>Run <code>npm run build:mcp</code> from the project root to bundle <code>mcp-app/dist/index.html</code>.</p>
  </body>
</html>`;
}
