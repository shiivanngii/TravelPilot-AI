import React, { useState } from 'react';
import {
  AlertTriangle,
  BookmarkCheck,
  Calendar,
  CloudRain,
  Download,
  ExternalLink,
  MapPin,
  Printer,
  RefreshCw,
  Sun,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api';
import type { GeneratedItinerary } from '../types';

interface ItineraryViewProps {
  itinerary: GeneratedItinerary;
  onRegenerate?: () => void;
  onSaved?: () => void;
  regenerating?: boolean;
}

const CHART_COLORS = ['#10b981', '#14b8a6', '#38bdf8', '#f59e0b', '#8b5cf6'];

export const ItineraryView: React.FC<ItineraryViewProps> = ({
  itinerary,
  onRegenerate,
  onSaved,
  regenerating,
}) => {
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  if (itinerary.status !== 'generated' || !itinerary.tripSummary || !itinerary.budget) {
    return (
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-2xl p-6 text-amber-200 text-sm">
        {itinerary.message || 'No generated itinerary available.'}
      </div>
    );
  }

  const s = itinerary.tripSummary;
  const b = itinerary.budget;
  const chartData = [
    { name: 'Stay', amount: b.categories.accommodation },
    { name: 'Transport', amount: b.categories.transportation },
    { name: 'Food', amount: b.categories.food },
    { name: 'Activities', amount: b.categories.activities },
    { name: 'Reserve', amount: b.categories.emergencyReserve },
  ];

  const handleSave = async () => {
    setSaving(true);
    setSaveMessage(null);
    try {
      await api.saveTrip({
        title: `${s.destination} (${s.days}d ${s.travelStyle})`,
        destination: s.destination,
        country: s.country,
        startDate: s.startDate,
        days: s.days,
        travelers: s.travelers,
        budget: b.totalBudget,
        currency: b.currency,
        travelStyle: s.travelStyle,
        itinerary,
      });
      setSaveMessage('Trip saved to SQLite database.');
      onSaved?.();
    } catch (err) {
      setSaveMessage(err instanceof Error ? err.message : 'Failed to save trip.');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadJson = () => {
    const blob = new Blob([JSON.stringify(itinerary, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TravelPilot-${s.destination.replace(/\s+/g, '-')}-${s.startDate}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header & Actions */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-6 print-card">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider mb-1">
              <MapPin className="w-3.5 h-3.5" /> {s.region}, {s.country} ({s.countryCode})
            </div>
            <h2 className="text-2xl font-bold text-white">
              {s.destination} — {s.days}-Day Itinerary
            </h2>
            <div className="flex flex-wrap gap-4 mt-2 text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5" /> {s.startDate} to {s.endDate}
              </span>
              <span className="flex items-center gap-1">
                <Users className="w-3.5 h-3.5" /> {s.travelers} traveler(s)
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 capitalize">
                {s.travelStyle}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 no-print">
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <BookmarkCheck className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Trip'}
            </button>
            <button
              onClick={handleDownloadJson}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium flex items-center gap-1.5 border border-slate-700 cursor-pointer"
            >
              <Download className="w-4 h-4" /> Download JSON
            </button>
            <button
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 text-xs font-medium flex items-center gap-1.5 border border-slate-700 cursor-pointer"
            >
              <Printer className="w-4 h-4" /> Print / PDF
            </button>
            {onRegenerate && (
              <button
                onClick={onRegenerate}
                disabled={regenerating}
                className="px-3.5 py-2 rounded-xl bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 text-xs font-medium flex items-center gap-1.5 border border-teal-500/30 cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${regenerating ? 'animate-spin' : ''}`} />
                Regenerate
              </button>
            )}
          </div>
        </div>
        {saveMessage && <div className="mt-3 text-xs text-emerald-400">{saveMessage}</div>}
      </div>

      {b.budgetWarning && (
        <div className="bg-amber-500/10 border border-amber-500/40 rounded-2xl p-4 flex items-start gap-3 text-sm text-amber-200">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong>Budget Advisory:</strong> {b.budgetWarning}
          </div>
        </div>
      )}

      {/* Budget Breakdown & Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-6 print-card">
          <h3 className="text-base font-semibold text-white mb-1">
            Planning Budget Breakdown ({b.currency})
          </h3>
          <p className="text-xs text-slate-400 mb-4">{b.estimateDisclaimer}</p>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
              <div className="text-xs text-slate-400">Total Budget</div>
              <div className="font-bold text-white mt-0.5">
                {b.currency} {b.totalBudget.toLocaleString()}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
              <div className="text-xs text-slate-400">Estimated Total</div>
              <div className="font-bold text-emerald-400 mt-0.5">
                {b.currency} {b.totalEstimatedExpenses.toLocaleString()}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
              <div className="text-xs text-slate-400">Remaining Buffer</div>
              <div className="font-bold text-teal-400 mt-0.5">
                {b.currency} {b.remainingBudget.toLocaleString()}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800">
              <div className="text-xs text-slate-400">Emergency Reserve</div>
              <div className="font-bold text-violet-400 mt-0.5">
                {b.currency} {b.categories.emergencyReserve.toLocaleString()}
              </div>
            </div>
          </div>
        </div>

        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-6 print-card">
          <h3 className="text-base font-semibold text-white mb-3">Expense Allocation Chart</h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    borderColor: '#334155',
                    borderRadius: '10px',
                    color: '#f8fafc',
                  }}
                />
                <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                  {chartData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Day-by-Day Timeline */}
      <div className="space-y-4">
        <h3 className="text-lg font-bold text-white">Day-by-Day Schedule</h3>
        {(itinerary.itinerary || []).map((day) => (
          <div
            key={day.dayNumber}
            className="bg-[#0f172a] border border-slate-800 border-l-4 border-l-emerald-500 rounded-2xl p-5 print-card space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-bold text-white">
                  Day {day.dayNumber}: {day.theme}
                </h4>
                <div className="text-xs text-slate-400">{day.date}</div>
              </div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-900 border border-slate-700 text-xs text-slate-200">
                {day.weather.available ? (
                  <>
                    {day.weather.recommendedActivityType === 'indoor' ? (
                      <CloudRain className="w-3.5 h-3.5 text-sky-400" />
                    ) : (
                      <Sun className="w-3.5 h-3.5 text-amber-400" />
                    )}
                    {day.weather.condition} ({day.weather.minTempC}°–{day.weather.maxTempC}°C)
                  </>
                ) : (
                  'Forecast unavailable'
                )}
              </div>
            </div>

            {day.weather.advisory && (
              <p className="text-xs text-sky-300 bg-sky-500/10 border border-sky-500/20 rounded-lg px-3 py-2">
                {day.weather.advisory}
              </p>
            )}
            {!day.weather.available && day.weather.note && (
              <p className="text-xs text-slate-400">{day.weather.note}</p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {[
                { label: 'Morning', slot: day.morning },
                { label: 'Afternoon', slot: day.afternoon },
                { label: 'Evening', slot: day.evening },
              ].map(({ label, slot }) => (
                <div key={label} className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
                  <div className="text-xs font-semibold text-emerald-400 uppercase">{label}</div>
                  <div className="font-semibold text-sm text-white mt-1">{slot.title}</div>
                  <p className="text-xs text-slate-300 mt-1">{slot.description}</p>
                  {slot.sourceUrl && (
                    <a
                      href={slot.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-sky-400 hover:underline mt-2"
                    >
                      Wikipedia <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              ))}
            </div>

            <div className="text-xs text-slate-400">
              <strong className="text-slate-300">Weather Alternative:</strong> {day.weatherAlternative}
            </div>
          </div>
        ))}
      </div>

      {/* Sources & Limitations */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5 text-xs text-slate-400 space-y-2 print-card">
        <div className="font-semibold text-slate-200">Data Sources &amp; Limitations</div>
        <ul className="list-disc pl-5 space-y-1">
          {(itinerary.limitations || []).map((lim, i) => (
            <li key={i}>{lim}</li>
          ))}
        </ul>
      </div>
    </div>
  );
};
