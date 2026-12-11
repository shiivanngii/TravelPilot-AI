# Problem Statement — TravelPilot AI

## Background
Traditional travel planning is fragmented across multiple websites, search engines, weather portals, blogs, and spreadsheets. Travelers must manually:
1. Search for destination coordinates, regions, and nearby attractions.
2. Check multi-day weather forecasts across separate weather services.
3. Estimate daily budgets for accommodation, food, local transport, and activities.
4. Reorganize plans when weather conditions (such as heavy rain or extreme heat) make outdoor activities impractical.

## Core Problem
This manual workflow is time-consuming, error-prone, and especially challenging for budget-conscious travelers (such as students and families) who need realistic expense breakdowns and weather-aware daily schedules without relying on fabricated AI guesses.

## Why Model Context Protocol (MCP)?
Standard LLM chatbots frequently hallucinate hotel prices, distances, attractions, and weather forecasts because they lack standardized, verifiable access to live external APIs. By adopting the **Model Context Protocol (MCP)**, TravelPilot AI separates reasoning (Google Gemini) from grounded tool execution (a standalone MCP Server querying Open-Meteo and Wikipedia APIs), ensuring:
- **Standardized Tool Discovery & Invocation:** Any MCP-compatible host (TravelPilot Web App, MCP Inspector, or VS Code) can discover and call the same travel tools.
- **Verifiable Data Provenance:** Responses include real coordinates, source URLs, retrieval timestamps, and explicit limitations.
- **Clear Separation of Estimates vs. Facts:** Planning budget allocations are explicitly labeled as estimates rather than live market rates.
