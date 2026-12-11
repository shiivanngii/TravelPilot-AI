import React, { useState } from 'react';
import { ExternalLink, Play, RefreshCw, Terminal, Wrench } from 'lucide-react';
import { api } from '../services/api';
import type { McpStatusPayload, ToolCallTrace } from '../types';

interface McpDashboardPageProps {
  mcpStatus: McpStatusPayload | null;
  onRefresh: () => void;
}

const DEFAULT_ARGS: Record<string, string> = {
  search_destination: JSON.stringify({ destination: 'Goa', countryCode: 'IN', limit: 5 }, null, 2),
  get_travel_weather: JSON.stringify(
    {
      latitude: 15.49,
      longitude: 73.82,
      startDate: new Date(Date.now() + 86_400_000).toISOString().slice(0, 10),
      endDate: new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10),
    },
    null,
    2
  ),
  create_travel_itinerary: JSON.stringify(
    {
      destination: 'Goa',
      countryCode: 'IN',
      startDate: new Date(Date.now() + 86_400_000).toISOString().slice(0, 10),
      days: 3,
      travelers: 2,
      budget: 20000,
      currency: 'INR',
      travelStyle: 'budget',
      interests: ['beaches', 'food'],
    },
    null,
    2
  ),
};

export const McpDashboardPage: React.FC<McpDashboardPageProps> = ({ mcpStatus, onRefresh }) => {
  const [selectedTool, setSelectedTool] = useState('search_destination');
  const [argsText, setArgsText] = useState(DEFAULT_ARGS.search_destination);
  const [calling, setCalling] = useState(false);
  const [callResult, setCallResult] = useState<ToolCallTrace | null>(null);
  const [callError, setCallError] = useState<string | null>(null);
  const [resourceText, setResourceText] = useState<string | null>(null);
  const [resourceUri, setResourceUri] = useState<string | null>(null);
  const [inspectorHint, setInspectorHint] = useState(false);

  const handleSelectTool = (name: string) => {
    setSelectedTool(name);
    setArgsText(DEFAULT_ARGS[name] || '{}');
    setCallResult(null);
    setCallError(null);
  };

  const handleRunTool = async () => {
    setCalling(true);
    setCallError(null);
    try {
      const parsed = JSON.parse(argsText);
      const res = await api.mcpCall(selectedTool, parsed);
      setCallResult(res);
      onRefresh();
    } catch (err) {
      setCallError(err instanceof Error ? err.message : 'Tool call failed');
    } finally {
      setCalling(false);
    }
  };

  const handleReadResource = async (uri: string) => {
    try {
      const res = await api.mcpResource(uri);
      setResourceUri(uri);
      setResourceText(res.contents?.[0]?.text || JSON.stringify(res, null, 2));
    } catch (err) {
      setResourceUri(uri);
      setResourceText(err instanceof Error ? err.message : 'Failed to read resource');
    }
  };

  const handleOpenInspector = () => {
    setInspectorHint(true);
    window.open('http://localhost:6274', '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="space-y-6">
      {/* Header + Official Inspector Button */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Terminal className="w-5 h-5 text-emerald-400" />
            <h2 className="text-lg font-bold text-white">MCP Developer Dashboard</h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Live activity monitor for the Express Backend&apos;s embedded MCP Client (distinct from
            the standalone Official MCP Inspector).
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={onRefresh}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center gap-1.5 border border-slate-700 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
          <button
            onClick={handleOpenInspector}
            className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" /> MCP Inspector
          </button>
        </div>
      </div>

      {inspectorHint && (
        <div className="bg-sky-500/10 border border-sky-500/30 rounded-2xl p-4 text-xs text-sky-200 space-y-1">
          <div className="font-semibold">Official MCP Inspector Instructions</div>
          <p>
            If <code className="text-white">http://localhost:6274</code> did not load, start the
            official Inspector from the project root in your terminal:
          </p>
          <pre className="bg-slate-950 rounded-lg p-2.5 text-emerald-400 overflow-x-auto">
            npm run inspector
          </pre>
          <p className="text-slate-400">
            Note: Inspector runs with its own localhost session token in your terminal output for security.
          </p>
        </div>
      )}

      {/* Connection Metadata */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-4">
          <div className="text-xs text-slate-400">Connection State</div>
          <div className="text-base font-bold text-emerald-400 mt-1 capitalize">
            {mcpStatus?.connection.state ?? 'unknown'}
          </div>
        </div>
        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-4">
          <div className="text-xs text-slate-400">Server Name &amp; Version</div>
          <div className="text-base font-bold text-white mt-1">
            {mcpStatus?.connection.serverInfo?.name || 'travelpilot-mcp-server'} v
            {mcpStatus?.connection.serverInfo?.version || '1.0.0'}
          </div>
        </div>
        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-4">
          <div className="text-xs text-slate-400">Transport Protocol</div>
          <div className="text-base font-bold text-teal-400 mt-1">
            {mcpStatus?.connection.transport || 'stdio'} (JSON-RPC 2.0)
          </div>
        </div>
        <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-4">
          <div className="text-xs text-slate-400">Discovered Capabilities</div>
          <div className="text-base font-bold text-white mt-1">
            {mcpStatus?.tools.length ?? 0} Tools · {mcpStatus?.resources.length ?? 0} Resources
          </div>
        </div>
      </div>

      {/* Interactive Tool Runner */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Wrench className="w-4 h-4 text-emerald-400" />
          <h3 className="text-base font-semibold text-white">
            Direct MCP Tool Tester (Works Without Gemini Key)
          </h3>
        </div>
        <div className="flex flex-wrap gap-2">
          {(mcpStatus?.tools || []).map((t) => (
            <button
              key={t.name}
              onClick={() => handleSelectTool(t.name)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer ${
                selectedTool === t.name
                  ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                  : 'bg-slate-900 border-slate-700 text-slate-300'
              }`}
            >
              {t.name}
            </button>
          ))}
        </div>

        <textarea
          rows={7}
          value={argsText}
          onChange={(e) => setArgsText(e.target.value)}
          className="w-full font-mono text-xs bg-slate-950 border border-slate-700 rounded-xl p-3 text-slate-200"
        />

        <button
          onClick={handleRunTool}
          disabled={calling}
          className="px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
        >
          <Play className="w-3.5 h-3.5" /> {calling ? 'Calling MCP Tool...' : 'Execute Tool'}
        </button>

        {callError && <div className="text-xs text-rose-400">{callError}</div>}
        {callResult && (
          <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-200 overflow-x-auto max-h-80">
            {JSON.stringify(callResult, null, 2)}
          </pre>
        )}
      </div>

      {/* Discovered Tools & Schemas */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-6 space-y-3">
        <h3 className="text-base font-semibold text-white">Discovered MCP Tools</h3>
        <div className="space-y-3">
          {(mcpStatus?.tools || []).map((tool) => (
            <div key={tool.name} className="p-4 rounded-xl bg-slate-950/60 border border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-mono text-sm font-bold text-emerald-400">{tool.name}</span>
                {Boolean(tool._meta?.ui) && (
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">
                    UI: {String((tool._meta?.ui as { resourceUri?: string })?.resourceUri || '')}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300 mt-1">{tool.description}</p>
              <details className="mt-2 text-xs text-slate-400">
                <summary className="cursor-pointer text-teal-400">Input JSON Schema</summary>
                <pre className="mt-2 p-2.5 rounded-lg bg-slate-900 overflow-x-auto">
                  {JSON.stringify(tool.inputSchema, null, 2)}
                </pre>
              </details>
            </div>
          ))}
        </div>
      </div>

      {/* Registered Resources */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-6 space-y-3">
        <h3 className="text-base font-semibold text-white">Registered MCP Resources</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {(mcpStatus?.resources || []).map((res) => (
            <div key={res.uri} className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
              <div className="font-mono text-xs text-emerald-400 break-all">{res.uri}</div>
              <div className="text-xs text-slate-300">{res.description}</div>
              <div className="text-[11px] text-slate-500">MIME: {res.mimeType}</div>
              <button
                onClick={() => handleReadResource(res.uri)}
                className="text-xs px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
              >
                Read Resource
              </button>
            </div>
          ))}
        </div>
        {resourceText && (
          <div className="mt-3">
            <div className="text-xs text-teal-400 mb-1">Resource Content: {resourceUri}</div>
            <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 overflow-x-auto max-h-72">
              {resourceText.slice(0, 8000)}
            </pre>
          </div>
        )}
      </div>

      {/* Recent Tool Logs */}
      <div className="bg-[#0f172a] border border-slate-800 rounded-2xl p-6 space-y-3">
        <h3 className="text-base font-semibold text-white">Recent MCP Execution Logs (SQLite)</h3>
        {(mcpStatus?.recentLogs || []).length === 0 ? (
          <p className="text-xs text-slate-400">No tool calls recorded yet.</p>
        ) : (
          <div className="space-y-2">
            {mcpStatus!.recentLogs.map((log) => (
              <details key={log.id} className="p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs">
                <summary className="cursor-pointer flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong className="text-emerald-400">{log.tool_name}</strong> ·{' '}
                    <span className={log.status === 'success' ? 'text-teal-400' : 'text-rose-400'}>
                      {log.status}
                    </span>{' '}
                    · {log.duration_ms}ms
                  </span>
                  <span className="text-slate-500">{log.created_at}</span>
                </summary>
                <div className="mt-2 space-y-2">
                  <pre className="p-2 rounded bg-slate-900 overflow-x-auto">{log.arguments_json}</pre>
                  {log.result_json && (
                    <pre className="p-2 rounded bg-slate-900 overflow-x-auto max-h-48">
                      {log.result_json}
                    </pre>
                  )}
                  {log.error_message && (
                    <div className="text-rose-400">{log.error_message}</div>
                  )}
                </div>
              </details>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
