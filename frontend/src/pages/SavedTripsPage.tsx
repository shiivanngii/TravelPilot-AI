import React, { useState } from 'react';
import { Bookmark, Download, Edit2, Eye, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import type { SavedTrip } from '../types';
import { ItineraryView } from './ItineraryView';

interface SavedTripsPageProps {
  trips: SavedTrip[];
  onRefresh: () => void;
}

export const SavedTripsPage: React.FC<SavedTripsPageProps> = ({ trips, onRefresh }) => {
  const [selectedTrip, setSelectedTrip] = useState<SavedTrip | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleRename = async (id: string) => {
    if (!editTitle.trim()) return;
    await api.renameTrip(id, editTitle.trim());
    setEditingId(null);
    onRefresh();
  };

  const handleDelete = async (id: string) => {
    await api.deleteTrip(id);
    setConfirmDeleteId(null);
    if (selectedTrip?.id === id) setSelectedTrip(null);
    onRefresh();
  };

  const handleDownload = (trip: SavedTrip) => {
    const blob = new Blob([JSON.stringify(trip.itinerary, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${trip.title.replace(/\s+/g, '-')}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (selectedTrip) {
    return (
      <div className="space-y-4">
        <button
          onClick={() => setSelectedTrip(null)}
          className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
        >
          ← Back to Saved Trips
        </button>
        <ItineraryView itinerary={selectedTrip.itinerary} onSaved={onRefresh} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-6">
        <div className="flex items-center gap-2 mb-1">
          <Bookmark className="w-5 h-5 text-emerald-400" />
          <h2 className="text-lg font-bold text-white">Saved Trips</h2>
        </div>
        <p className="text-xs text-slate-400">
          Trips persisted in your local SQLite database, scoped to your authenticated session.
        </p>
      </div>

      {trips.length === 0 ? (
        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-10 text-center text-sm text-slate-400">
          No saved trips yet. Generate an itinerary in Chat or Trip Planner and click Save Trip.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {trips.map((trip) => (
            <div
              key={trip.id}
              className="bg-[#0f172a] border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div>
                {editingId === trip.id ? (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-sm text-white"
                    />
                    <button
                      onClick={() => handleRename(trip.id)}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-semibold cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <h3 className="font-bold text-white">{trip.title}</h3>
                )}
                <p className="text-xs text-slate-400 mt-1">
                  {trip.destination}
                  {trip.country ? `, ${trip.country}` : ''} · {trip.start_date} · {trip.days}d ·{' '}
                  {trip.travelers} traveler(s) · {trip.currency} {trip.budget.toLocaleString()}
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setSelectedTrip(trip)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" /> View
                </button>
                <button
                  onClick={() => {
                    setEditingId(trip.id);
                    setEditTitle(trip.title);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Edit2 className="w-3.5 h-3.5" /> Rename
                </button>
                <button
                  onClick={() => handleDownload(trip)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs flex items-center gap-1 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Download
                </button>
                {confirmDeleteId === trip.id ? (
                  <button
                    onClick={() => handleDelete(trip.id)}
                    className="px-3 py-1.5 rounded-lg bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Confirm Delete
                  </button>
                ) : (
                  <button
                    onClick={() => setConfirmDeleteId(trip.id)}
                    className="px-3 py-1.5 rounded-lg bg-rose-500/15 text-rose-300 text-xs flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
