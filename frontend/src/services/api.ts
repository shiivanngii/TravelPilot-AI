import type { McpStatusPayload, SavedTrip, ToolCallTrace } from '../types';

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(url, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Request failed with status ${res.status}`);
  }
  return data as T;
}

export const api = {
  health: () =>
    request<{
      status: string;
      mcp: McpStatusPayload['connection'];
      geminiConfigured: boolean;
      geminiModel: string;
    }>('/api/health'),

  authMe: () => request<{ authenticated: boolean; ownerId?: string }>('/api/auth/me'),

  login: (apiKey: string) =>
    request<{ authenticated: boolean; ownerId: string }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ apiKey }),
    }),

  logout: () =>
    request<{ authenticated: boolean }>('/api/auth/logout', { method: 'POST' }),

  chat: (message: string, history: Array<{ role: 'user' | 'assistant'; content: string }>) =>
    request<{
      reply: string;
      model: string;
      toolTraces: ToolCallTrace[];
      itinerary: unknown | null;
      destination: unknown | null;
      weather: unknown | null;
    }>('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ message, history }),
    }),

  planTrip: (payload: {
    destination: string;
    countryCode?: string;
    startDate: string;
    days: number;
    travelers: number;
    budget: number;
    currency: string;
    travelStyle: string;
    interests: string[];
  }) =>
    request<{
      reply: string;
      model: string;
      toolTraces: ToolCallTrace[];
      itinerary: unknown | null;
    }>('/api/plan', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  mcpStatus: () => request<McpStatusPayload>('/api/mcp/status'),

  launchInspector: () =>
    request<{ running: boolean; url: string }>('/api/mcp/inspector/launch', {
      method: 'POST',
    }),

  mcpCall: (toolName: string, args: Record<string, unknown>) =>
    request<ToolCallTrace>('/api/mcp/call', {
      method: 'POST',
      body: JSON.stringify({ toolName, arguments: args }),
    }),

  mcpResource: (uri: string) =>
    request<{ contents: Array<{ uri: string; mimeType?: string; text?: string }> }>(
      `/api/mcp/resource?uri=${encodeURIComponent(uri)}`
    ),

  listTrips: () => request<{ trips: SavedTrip[] }>('/api/trips'),

  saveTrip: (payload: {
    title: string;
    destination: string;
    country?: string | null;
    startDate: string;
    days: number;
    travelers: number;
    budget: number;
    currency: string;
    travelStyle: string;
    itinerary: unknown;
  }) =>
    request<{ trip: SavedTrip }>('/api/trips', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  renameTrip: (id: string, title: string) =>
    request<{ trip: SavedTrip }>(`/api/trips/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: JSON.stringify({ title }),
    }),

  deleteTrip: (id: string) =>
    request<{ deleted: boolean }>(`/api/trips/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),
};
