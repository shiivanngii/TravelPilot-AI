import React, { useState } from 'react';
import {
  Activity,
  Bookmark,
  Bot,
  Calendar,
  Compass,
  MapPin,
  Search,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { api } from '../services/api';
import type { McpStatusPayload, SavedTrip } from '../types';

interface HomePageProps {
  mcpStatus: McpStatusPayload | null;
  savedTrips: SavedTrip[];
  onNavigate: (tab: string) => void;
  onQuickPrompt: (prompt: string) => void;
}

const EXAMPLE_DESTINATIONS = [
  { name: 'Goa, IN', prompt: 'Plan a 3-day Goa trip for 2 people under 20000 INR. I like beaches and local food.' },
  { name: 'Jaipur, IN', prompt: 'Plan a 3-day Jaipur heritage trip for 2 people with 18000 INR budget.' },
  { name: 'Kyoto, JP', prompt: 'Search Kyoto, JP and suggest cultural landmarks and weather for a 4-day trip.' },
  { name: 'Paris, FR', prompt: 'Plan a 4-day Paris trip for 2 travelers in mid-range style with 1500 EUR budget.' },
];

export const HomePage: React.FC<HomePageProps> = ({
  mcpStatus,
  savedTrips,
  onNavigate,
  onQuickPrompt,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResult, setSearchResult] = useState<any>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setSearching(true);
    setSearchError(null);
    try {
      const trace = await api.mcpCall('search_destination', {
        destination: searchQuery.trim(),
        limit: 6,
      });
      setSearchResult(trace.result);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : 'Destination search failed');
    } finally {
      setSearching(false);
    }
  };

  const connState = mcpStatus?.connection.state ?? 'disconnected';

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="rounded-2xl bg-gradient-to-br from-[#0f1f38] via-[#0d192e] to-[#0a2328] border border-slate-800 p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 mb-3">
              <Sparkles className="w-3.5 h-3.5" /> Model Context Protocol + Gemini AI
            </span>
            <h1 className="text-2xl md:text-3xl font-bold text-white">
              Welcome to TravelPilot AI
            </h1>
            <p className="text-slate-300 text-sm mt-1.5 max-w-2xl">
              Generate weather-aware, budget-conscious itineraries grounded in real Open-Meteo and
              Wikipedia GeoSearch APIs through a genuine stdio MCP Server.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              onClick={() => onNavigate('chat')}
              className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm flex items-center gap-2 cursor-pointer"
            >
              <Bot className="w-4 h-4" /> Open AI Chat
            </button>
            <button
              onClick={() => onNavigate('planner')}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-sm flex items-center gap-2 border border-slate-700 cursor-pointer"
            >
              <Calendar className="w-4 h-4" /> Trip Planner
            </button>
          </div>
        </div>
      </div>

      {/* Live Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>MCP Server Status</span>
            <Terminal className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex items-center gap-2 mt-1">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                connState === 'connected' ? 'bg-emerald-400' : 'bg-amber-400'
              }`}
            />
            <span className="text-lg font-bold text-white capitalize">{connState}</span>
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {mcpStatus?.connection.serverInfo?.name || 'travelpilot-mcp-server'} ({mcpStatus?.connection.transport || 'stdio'})
          </p>
        </div>

        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>MCP Tool Executions</span>
            <Activity className="w-4 h-4 text-teal-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-1">
            {mcpStatus?.stats.totalCalls ?? 0}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            {mcpStatus?.stats.successCalls ?? 0} succeeded · {mcpStatus?.stats.errorCalls ?? 0} errors
          </p>
        </div>

        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Saved Trips</span>
            <Bookmark className="w-4 h-4 text-sky-400" />
          </div>
          <div className="text-2xl font-bold text-white mt-1">{savedTrips.length}</div>
          <p className="text-xs text-slate-500 mt-1">Persisted in local SQLite</p>
        </div>

        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Gemini AI Engine</span>
            <Compass className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-lg font-bold text-white mt-1">
            {mcpStatus?.geminiConfigured ? 'Configured' : 'Key Not Set'}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Model: {mcpStatus?.geminiModel || 'gemini-2.5-flash'}
          </p>
        </div>
      </div>

      {/* Live Destination Search via MCP */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-6">
        <h2 className="text-base font-semibold text-white mb-1">
          Quick Destination Search (Direct MCP Tool Call)
        </h2>
        <p className="text-xs text-slate-400 mb-4">
          Invokes <code className="text-emerald-400">search_destination</code> over stdio MCP to resolve
          coordinates and nearby Wikipedia-documented places.
        </p>

        <form onSubmit={handleSearch} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search any city (e.g., Goa, Kyoto, Manali, Paris)..."
              className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-emerald-500"
            />
          </div>
          <button
            type="submit"
            disabled={searching}
            className="px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-sm disabled:opacity-50 cursor-pointer"
          >
            {searching ? 'Searching...' : 'Search'}
          </button>
        </form>

        {searchError && (
          <div className="mt-3 text-sm text-rose-400">{searchError}</div>
        )}

        {searchResult && (
          <div className="mt-4 bg-slate-950/70 border border-slate-800 rounded-xl p-4 space-y-3">
            {searchResult.status === 'resolved' ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MapPin className="w-4 h-4 text-emerald-400" />
                    <span className="font-semibold text-white">
                      {searchResult.destination.name}, {searchResult.destination.region},{' '}
                      {searchResult.destination.country}
                    </span>
                  </div>
                  <span className="text-xs text-slate-400">
                    {searchResult.destination.latitude.toFixed(3)}, {searchResult.destination.longitude.toFixed(3)} ·{' '}
                    {searchResult.destination.timezone}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {(searchResult.nearbyPlaces || []).map((p: any) => (
                    <a
                      key={p.pageId}
                      href={p.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-emerald-500/50 transition text-xs"
                    >
                      <div className="font-medium text-slate-200">{p.name}</div>
                      <div className="text-slate-500 mt-0.5">
                        {(p.distanceMeters / 1000).toFixed(1)} km · Wikipedia
                      </div>
                    </a>
                  ))}
                </div>
              </>
            ) : (
              <div className="text-sm text-amber-300">{searchResult.message}</div>
            )}
          </div>
        )}
      </div>

      {/* Suggested Example Destinations */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-6">
        <h2 className="text-base font-semibold text-white mb-3">Suggested Example Prompts</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {EXAMPLE_DESTINATIONS.map((item) => (
            <button
              key={item.name}
              onClick={() => onQuickPrompt(item.prompt)}
              className="text-left p-4 rounded-xl bg-slate-950/60 border border-slate-800 hover:border-emerald-500/50 transition cursor-pointer"
            >
              <div className="text-sm font-semibold text-emerald-400">{item.name}</div>
              <div className="text-xs text-slate-300 mt-1">{item.prompt}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
