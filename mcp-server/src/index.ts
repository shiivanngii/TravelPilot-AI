import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  registerAppResource,
  registerAppTool,
  RESOURCE_MIME_TYPE,
} from '@modelcontextprotocol/ext-apps/server';
import { z, ZodError } from 'zod';
import {
  TRAVEL_STYLES,
} from './schemas/travel.js';
import { runSearchDestination } from './tools/destination.js';
import { runGetTravelWeather } from './tools/weather.js';
import { runCreateTravelItinerary } from './tools/itinerary.js';
import {
  BUDGET_METHODOLOGY_MARKDOWN,
  TRAVEL_GUIDE_MARKDOWN,
  loadItineraryAppHtml,
} from './resources/travelResources.js';
import { ExternalApiError } from './providers/http.js';

export const ITINERARY_UI_URI = 'ui://travel/itinerary.html';

function formatToolError(err: unknown) {
  if (err instanceof ZodError) {
    const details = err.issues.map((i) => `${i.path.join('.') || 'input'}: ${i.message}`).join('; ');
    return {
      isError: true,
      content: [
        {
          type: 'text' as const,
          text: JSON.stringify({ error: 'validation_error', message: details }, null, 2),
        },
      ],
    };
  }
  if (err instanceof ExternalApiError) {
    return {
      isError: true,
      content: [
        {
          type: 'text' as const,
          text: JSON.stringify(
            {
              error: 'external_api_error',
              provider: err.provider ?? 'external',
              statusCode: err.statusCode ?? null,
              message: err.message,
            },
            null,
            2
          ),
        },
      ],
    };
  }
  const message = err instanceof Error ? err.message : 'Unexpected tool execution error.';
  return {
    isError: true,
    content: [
      {
        type: 'text' as const,
        text: JSON.stringify({ error: 'tool_error', message }, null, 2),
      },
    ],
  };
}

export function createTravelPilotServer(): McpServer {
  const server = new McpServer({
    name: 'travelpilot-mcp-server',
    version: '1.0.0',
  });

  server.registerTool(
    'search_destination',
    {
      title: 'Search Travel Destination',
      description:
        'Resolve a travel destination using Open-Meteo Geocoding and discover real nearby documented places via Wikipedia GeoSearch.',
      inputSchema: {
        destination: z.string().describe('City or destination name (e.g., Goa, Paris, Tokyo)'),
        countryCode: z.string().optional().describe('Optional 2-letter ISO country code (e.g., IN, FR, JP)'),
        interests: z.array(z.string()).optional().describe('Traveler interests (e.g., beaches, culture, food)'),
        limit: z.number().int().min(1).max(15).optional().describe('Maximum nearby places to return (1-15, default 8)'),
      } as any,
    },
    async (args: unknown) => {
      try {
        const result = await runSearchDestination(args);
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }],
          structuredContent: result as Record<string, unknown>,
        };
      } catch (err) {
        return formatToolError(err);
      }
    }
  );

  server.registerTool(
    'get_travel_weather',
    {
      title: 'Get Travel Weather Forecast',
      description:
        'Retrieve multi-day weather forecasts and indoor/outdoor activity advisories for coordinates and dates using Open-Meteo Forecast API.',
      inputSchema: {
        latitude: z.number().min(-90).max(90).describe('Latitude (-90 to 90)'),
        longitude: z.number().min(-180).max(180).describe('Longitude (-180 to 180)'),
        startDate: z.string().describe('Start date in YYYY-MM-DD format'),
        endDate: z.string().describe('End date in YYYY-MM-DD format'),
      } as any,
    },
    async (args: unknown) => {
      try {
        const result = await runGetTravelWeather(args);
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }],
          structuredContent: result as unknown as Record<string, unknown>,
        };
      } catch (err) {
        return formatToolError(err);
      }
    }
  );

  registerAppTool(
    server as any,
    'create_travel_itinerary',
    {
      title: 'Create Travel Itinerary',
      description:
        'Generate a personalized, budget-aware, weather-aware day-by-day travel itinerary using verified destination and forecast data.',
      inputSchema: {
        destination: z.string().describe('Destination city or region'),
        countryCode: z.string().optional().describe('Optional 2-letter ISO country code'),
        startDate: z.string().describe('Trip start date in YYYY-MM-DD format'),
        days: z.number().int().min(1).max(14).describe('Trip duration in days (1-14)'),
        travelers: z.number().int().min(1).max(20).describe('Number of travelers (1-20)'),
        budget: z.number().positive().describe('Total trip budget (positive number)'),
        currency: z.string().default('INR').describe('3-letter ISO currency code (e.g., INR, USD, EUR)'),
        travelStyle: z.enum(TRAVEL_STYLES).default('budget').describe('Travel style'),
        interests: z.array(z.string()).optional().describe('Traveler interests'),
      } as any,
      _meta: {
        ui: {
          resourceUri: ITINERARY_UI_URI,
        },
      },
    },
    async (args: unknown) => {
      try {
        const result = await runCreateTravelItinerary(args);
        return {
          content: [{ type: 'text' as const, text: JSON.stringify(result, null, 2) }],
          structuredContent: result as Record<string, unknown>,
        };
      } catch (err) {
        return formatToolError(err);
      }
    }
  );

  server.registerResource(
    'TravelPilot Tool Guide',
    'travel://guide',
    {
      description: 'Guide explaining how to use TravelPilot AI MCP tools and their grounding limitations.',
      mimeType: 'text/markdown',
    },
    async () => ({
      contents: [
        {
          uri: 'travel://guide',
          mimeType: 'text/markdown',
          text: TRAVEL_GUIDE_MARKDOWN,
        },
      ],
    })
  );

  server.registerResource(
    'TravelPilot Budget Methodology',
    'travel://budget-methodology',
    {
      description: 'Assumptions, style weights, and arithmetic guarantees for TravelPilot planning expense estimates.',
      mimeType: 'text/markdown',
    },
    async () => ({
      contents: [
        {
          uri: 'travel://budget-methodology',
          mimeType: 'text/markdown',
          text: BUDGET_METHODOLOGY_MARKDOWN,
        },
      ],
    })
  );

  registerAppResource(
    server as any,
    'TravelPilot Interactive Itinerary View',
    ITINERARY_UI_URI,
    {
      description: 'Interactive MCP App UI displaying itinerary cards, weather advisories, budget breakdown, and budget regeneration.',
      mimeType: RESOURCE_MIME_TYPE,
    },
    async () => ({
      contents: [
        {
          uri: ITINERARY_UI_URI,
          mimeType: RESOURCE_MIME_TYPE,
          text: loadItineraryAppHtml(),
        },
      ],
    })
  );

  return server;
}

async function main() {
  const server = createTravelPilotServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('[travelpilot-mcp-server] Connected via stdio transport.');
}

// Run when executed directly as the MCP server entry point
const isEntryPoint =
  process.argv[1] && import.meta.url.endsWith(process.argv[1].replace(/\\/g, '/'));
if (isEntryPoint) {
  main().catch((err) => {
    console.error('[travelpilot-mcp-server] Fatal error:', err);
    process.exit(1);
  });
}
