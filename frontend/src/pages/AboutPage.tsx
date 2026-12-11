import React from 'react';
import { Info } from 'lucide-react';

export const AboutPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-6 space-y-3">
        <div className="flex items-center gap-2">
          <Info className="w-5 h-5 text-emerald-400" />
          <h2 className="text-lg font-bold text-white">About TravelPilot AI</h2>
        </div>
        <p className="text-sm text-slate-300">
          TravelPilot AI is a college capstone project demonstrating a genuine{' '}
          <strong>MCP Host–Client–Server</strong> architecture for intelligent, budget-conscious, and
          weather-aware travel planning.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5 space-y-2">
          <h3 className="font-semibold text-emerald-400 text-sm">Technology Stack</h3>
          <ul className="text-xs text-slate-300 space-y-1 list-disc pl-4">
            <li>Frontend: React 19, TypeScript, Vite, Tailwind CSS, Recharts, Framer Motion</li>
            <li>Backend Host: Node.js, Express, TypeScript, Zod, SQLite (better-sqlite3)</li>
            <li>AI Reasoning: Google Gemini (@google/genai) with function calling</li>
            <li>MCP Layer: @modelcontextprotocol/sdk (stdio), @modelcontextprotocol/ext-apps, Official MCP Inspector</li>
          </ul>
        </div>

        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5 space-y-2">
          <h3 className="font-semibold text-emerald-400 text-sm">MCP Tools &amp; External APIs</h3>
          <ul className="text-xs text-slate-300 space-y-1 list-disc pl-4">
            <li><strong>search_destination</strong>: Open-Meteo Geocoding + Wikipedia GeoSearch</li>
            <li><strong>get_travel_weather</strong>: Open-Meteo 16-day Forecast API</li>
            <li><strong>create_travel_itinerary</strong>: Grounded day-by-day planning + <code>ui://travel/itinerary.html</code></li>
          </ul>
        </div>

        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5 space-y-2">
          <h3 className="font-semibold text-emerald-400 text-sm">Team Roles (4-Member Capstone)</h3>
          <ul className="text-xs text-slate-300 space-y-1 list-disc pl-4">
            <li>Member 1: MCP Server &amp; Architecture Lead</li>
            <li>Member 2: AI Integration &amp; Backend Host Lead</li>
            <li>Member 3: Frontend &amp; MCP UI Resource Lead</li>
            <li>Member 4: Security, SQLite &amp; Testing Lead</li>
          </ul>
        </div>

        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5 space-y-2">
          <h3 className="font-semibold text-emerald-400 text-sm">Scope &amp; Limitations</h3>
          <ul className="text-xs text-slate-300 space-y-1 list-disc pl-4">
            <li>Planning assistant only — does not book flights or hotels or quote live rates.</li>
            <li>Weather forecasts cover Open-Meteo&apos;s 16-day horizon; distant dates return unavailable.</li>
            <li>Local stdio MCP transport relies on OS process isolation rather than remote OAuth.</li>
          </ul>
        </div>
      </div>
    </div>
  );
};
