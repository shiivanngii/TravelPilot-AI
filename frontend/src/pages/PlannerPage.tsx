import React, { useState } from 'react';
import { Calendar, Sparkles } from 'lucide-react';
import { api } from '../services/api';
import type { GeneratedItinerary, ToolCallTrace } from '../types';
import { ItineraryView } from './ItineraryView';

interface PlannerPageProps {
  onTripSaved: () => void;
  onMcpActivity: () => void;
}

function defaultStartDate() {
  const dt = new Date(Date.now() + 86_400_000);
  return dt.toISOString().slice(0, 10);
}

export const PlannerPage: React.FC<PlannerPageProps> = ({ onTripSaved, onMcpActivity }) => {
  const [destination, setDestination] = useState('Goa');
  const [countryCode, setCountryCode] = useState('IN');
  const [startDate, setStartDate] = useState(defaultStartDate());
  const [days, setDays] = useState(3);
  const [travelers, setTravelers] = useState(2);
  const [budget, setBudget] = useState(20000);
  const [currency, setCurrency] = useState('INR');
  const [travelStyle, setTravelStyle] = useState('budget');
  const [interests, setInterests] = useState('beaches, local food, heritage');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [aiReply, setAiReply] = useState<string | null>(null);
  const [itinerary, setItinerary] = useState<GeneratedItinerary | null>(null);
  const [traces, setTraces] = useState<ToolCallTrace[]>([]);

  const submitPlan = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.planTrip({
        destination,
        countryCode: countryCode.trim() || undefined,
        startDate,
        days: Number(days),
        travelers: Number(travelers),
        budget: Number(budget),
        currency,
        travelStyle,
        interests: interests
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setAiReply(res.reply);
      setTraces(res.toolTraces || []);
      setItinerary((res.itinerary as GeneratedItinerary) || null);
      onMcpActivity();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate trip');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submitPlan();
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-1">
          <Calendar className="w-5 h-5 text-emerald-400" />
          <h2 className="text-lg font-bold text-white">Structured Trip Planner</h2>
        </div>
        <p className="text-xs text-slate-400 mb-5">
          Routes your trip parameters through Gemini AI function calling and the TravelPilot MCP Server.
        </p>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs text-slate-400 mb-1">Destination</label>
            <input
              type="text"
              value={destination}
              onChange={(e) => setDestination(e.target.value)}
              required
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Country Code (Optional)</label>
            <input
              type="text"
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value.toUpperCase())}
              maxLength={2}
              placeholder="IN, US, FR"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Departure Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              required
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Duration (Days, 1–14)</label>
            <input
              type="number"
              min={1}
              max={14}
              value={days}
              onChange={(e) => setDays(Number(e.target.value))}
              required
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Travelers (1–20)</label>
            <input
              type="number"
              min={1}
              max={20}
              value={travelers}
              onChange={(e) => setTravelers(Number(e.target.value))}
              required
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Total Budget</label>
              <input
                type="number"
                min={1}
                value={budget}
                onChange={(e) => setBudget(Number(e.target.value))}
                required
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
              >
                {['INR', 'USD', 'EUR', 'GBP', 'JPY', 'AUD', 'CAD', 'SGD', 'THB', 'AED'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs text-slate-400 mb-1">Travel Style</label>
            <select
              value={travelStyle}
              onChange={(e) => setTravelStyle(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white"
            >
              {['budget', 'mid-range', 'luxury', 'adventure', 'family', 'relaxation', 'solo'].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs text-slate-400 mb-1">Interests (comma-separated)</label>
            <input
              type="text"
              value={interests}
              onChange={(e) => setInterests(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2 text-sm text-white"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-sm flex items-center gap-2 disabled:opacity-50 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {loading ? 'Generating via Gemini + MCP...' : 'Generate Trip'}
            </button>
          </div>
        </form>

        {error && (
          <div className="mt-4 rounded-xl bg-rose-500/10 border border-rose-500/30 p-4 text-sm text-rose-300">
            {error}
          </div>
        )}
      </div>

      {aiReply && (
        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5">
          <div className="text-xs font-semibold text-emerald-400 mb-2">Gemini AI Summary</div>
          <div className="text-sm text-slate-200 whitespace-pre-wrap">{aiReply}</div>
          {traces.length > 0 && (
            <details className="mt-3 text-xs text-slate-400">
              <summary className="cursor-pointer text-teal-400">
                MCP Execution Trace ({traces.length} tool call(s))
              </summary>
              <pre className="mt-2 p-3 rounded-xl bg-slate-950 overflow-x-auto">
                {JSON.stringify(traces, null, 2)}
              </pre>
            </details>
          )}
        </div>
      )}

      {itinerary && (
        <ItineraryView
          itinerary={itinerary}
          onRegenerate={submitPlan}
          regenerating={loading}
          onSaved={onTripSaved}
        />
      )}
    </div>
  );
};
