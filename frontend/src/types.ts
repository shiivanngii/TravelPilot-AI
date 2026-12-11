export interface ToolCallTrace {
  toolName: string;
  arguments: Record<string, unknown>;
  status: 'success' | 'error';
  durationMs: number;
  result: unknown;
  timestamp: string;
}

export interface ActivitySlot {
  title: string;
  description: string;
  locationName: string;
  distanceMeters: number | null;
  sourceUrl: string | null;
  setting: string;
}

export interface ItineraryDay {
  dayNumber: number;
  date: string;
  theme: string;
  weather: {
    available: boolean;
    condition?: string;
    minTempC?: number;
    maxTempC?: number;
    rainProbabilityPercent?: number | null;
    windSpeedMaxKmh?: number;
    recommendedActivityType?: string;
    advisory?: string;
    note?: string;
  };
  morning: ActivitySlot;
  afternoon: ActivitySlot;
  evening: ActivitySlot;
  weatherAlternative: string;
}

export interface GeneratedItinerary {
  status: string;
  message?: string;
  tripSummary?: {
    destination: string;
    country: string;
    countryCode: string;
    region: string;
    latitude: number;
    longitude: number;
    timezone: string;
    startDate: string;
    endDate: string;
    days: number;
    travelers: number;
    travelStyle: string;
    interests: string[];
  };
  budget?: {
    currency: string;
    totalBudget: number;
    isPlanningEstimate: boolean;
    estimateDisclaimer: string;
    categories: {
      accommodation: number;
      transportation: number;
      food: number;
      activities: number;
      emergencyReserve: number;
    };
    totalEstimatedExpenses: number;
    remainingBudget: number;
    budgetWarning: string | null;
    recommendedMinimumBudget: number | null;
  };
  weatherSummary?: {
    forecastStatus: string;
    unavailableReason: string | null;
    daysCovered: number;
  };
  recommendedPlaces?: Array<{
    name: string;
    distanceMeters: number;
    sourceUrl: string;
    classification: string;
  }>;
  itinerary?: ItineraryDay[];
  sources?: string[];
  limitations?: string[];
  generatedAt?: string;
}

export interface SavedTrip {
  id: string;
  owner_id: string;
  title: string;
  destination: string;
  country: string | null;
  start_date: string;
  days: number;
  travelers: number;
  budget: number;
  currency: string;
  travel_style: string;
  itinerary: GeneratedItinerary;
  created_at: string;
  updated_at: string;
}

export interface McpStatusPayload {
  connection: {
    state: 'disconnected' | 'connecting' | 'connected' | 'error';
    transport: string;
    serverInfo: { name: string; version: string } | null;
    lastError: string | null;
    toolsCount: number;
    resourcesCount: number;
  };
  tools: Array<{
    name: string;
    title?: string;
    description?: string;
    inputSchema: Record<string, unknown>;
    _meta?: Record<string, unknown>;
  }>;
  resources: Array<{
    uri: string;
    name: string;
    description?: string;
    mimeType?: string;
  }>;
  stats: {
    totalCalls: number;
    successCalls: number;
    errorCalls: number;
  };
  recentLogs: Array<{
    id: number;
    tool_name: string;
    arguments_json: string;
    result_json: string | null;
    status: string;
    duration_ms: number;
    error_message: string | null;
    created_at: string;
  }>;
  geminiConfigured: boolean;
  geminiModel: string;
}
