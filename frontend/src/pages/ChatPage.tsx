import React, { useEffect, useState } from 'react';
import { Bot, ChevronDown, Send, Trash2, User } from 'lucide-react';
import { api } from '../services/api';
import type { GeneratedItinerary, ToolCallTrace } from '../types';
import { ItineraryView } from './ItineraryView';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  toolTraces?: ToolCallTrace[];
  itinerary?: GeneratedItinerary | null;
}

interface ChatPageProps {
  initialPrompt?: string | null;
  onClearInitialPrompt?: () => void;
  onMcpActivity: () => void;
  onTripSaved: () => void;
}

const SUGGESTED_PROMPTS = [
  'Plan a 3-day Goa trip for two people under 20000 INR. I like beaches and local food.',
  'Search Jaipur, IN and tell me nearby documented landmarks.',
  'Check the weather in Tokyo for the next 3 days.',
];

export const ChatPage: React.FC<ChatPageProps> = ({
  initialPrompt,
  onClearInitialPrompt,
  onMcpActivity,
  onTripSaved,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (initialPrompt) {
      setInput(initialPrompt);
      onClearInitialPrompt?.();
    }
  }, [initialPrompt, onClearInitialPrompt]);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || loading) return;

    const nextHistory = messages.map((m) => ({ role: m.role, content: m.content }));
    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const res = await api.chat(trimmed, nextHistory);
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: res.reply,
          toolTraces: res.toolTraces,
          itinerary: (res.itinerary as GeneratedItinerary) || null,
        },
      ]);
      onMcpActivity();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Chat request failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-8rem)] bg-[#0f172a] border border-slate-800 rounded-2xl overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bot className="w-5 h-5 text-emerald-400" />
          <div>
            <h2 className="text-sm font-bold text-white">AI Travel Chat</h2>
            <p className="text-xs text-slate-400">Ask for destinations, weather forecasts, or custom itineraries</p>
          </div>
        </div>
        <button
          onClick={() => {
            setMessages([]);
            setError(null);
          }}
          className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-300 flex items-center gap-1.5 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" /> Clear
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        {messages.length === 0 && (
          <div className="text-center py-10 space-y-4">
            <p className="text-sm text-slate-400">
              Ask TravelPilot AI to search destinations, check weather, or generate a budget-aware itinerary.
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              {SUGGESTED_PROMPTS.map((p) => (
                <button
                  key={p}
                  onClick={() => sendMessage(p)}
                  className="text-xs px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-700 hover:border-emerald-500/60 text-slate-200 cursor-pointer"
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, idx) => (
          <div key={idx} className="space-y-3">
            <div className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
              )}
              <div
                className={`max-w-3xl rounded-2xl px-4 py-3 text-sm whitespace-pre-wrap ${
                  msg.role === 'user'
                    ? 'bg-emerald-500 text-slate-950 font-medium'
                    : 'bg-slate-900 border border-slate-800 text-slate-100'
                }`}
              >
                {msg.content}

                {msg.toolTraces && msg.toolTraces.length > 0 && (
                  <details className="mt-3 pt-2 border-t border-slate-800 text-xs text-slate-400">
                    <summary className="cursor-pointer text-teal-400 inline-flex items-center gap-1">
                      <ChevronDown className="w-3.5 h-3.5" />
                      Activity Trace ({msg.toolTraces.length} call{msg.toolTraces.length > 1 ? 's' : ''})
                    </summary>
                    <pre className="mt-2 p-3 rounded-xl bg-slate-950 overflow-x-auto text-[11px]">
                      {JSON.stringify(msg.toolTraces, null, 2)}
                    </pre>
                  </details>
                )}
              </div>
              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded-lg bg-slate-800 flex items-center justify-center text-slate-300 shrink-0">
                  <User className="w-4 h-4" />
                </div>
              )}
            </div>

            {msg.itinerary && msg.itinerary.status === 'generated' && (
              <div className="pl-11">
                <ItineraryView itinerary={msg.itinerary} onSaved={onTripSaved} />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-emerald-400">
            <Bot className="w-4 h-4 animate-pulse" /> Planning your trip...
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-rose-300">
            {error}
          </div>
        )}
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="p-4 border-t border-slate-800 flex gap-2"
      >
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask about destinations, weather, or a budget trip plan..."
          className="flex-1 bg-slate-950 border border-slate-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-semibold text-sm flex items-center gap-1.5 cursor-pointer"
        >
          <Send className="w-4 h-4" /> Send
        </button>
      </form>
    </div>
  );
};
