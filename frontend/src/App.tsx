import { useCallback, useEffect, useState } from 'react';
import {
  Bookmark,
  Bot,
  Calendar,
  Compass,
  ExternalLink,
  Home,
  LogOut,
  Menu,
  Terminal,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { api } from './services/api';
import type { McpStatusPayload, SavedTrip } from './types';
import { AuthPage } from './pages/AuthPage';
import { HomePage } from './pages/HomePage';
import { ChatPage } from './pages/ChatPage';
import { PlannerPage } from './pages/PlannerPage';
import { SavedTripsPage } from './pages/SavedTripsPage';

type TabKey = 'home' | 'chat' | 'planner' | 'saved';

const NAV_ITEMS: Array<{ key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { key: 'home', label: 'Home Dashboard', icon: Home },
  { key: 'chat', label: 'AI Travel Chat', icon: Bot },
  { key: 'planner', label: 'Trip Planner', icon: Calendar },
  { key: 'saved', label: 'Saved Trips', icon: Bookmark },
];

export function App() {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [mcpStatus, setMcpStatus] = useState<McpStatusPayload | null>(null);
  const [savedTrips, setSavedTrips] = useState<SavedTrip[]>([]);
  const [quickPrompt, setQuickPrompt] = useState<string | null>(null);
  const [launchingInspector, setLaunchingInspector] = useState(false);
  const [inspectorUrl, setInspectorUrl] = useState<string | null>(null);
  const [inspectorError, setInspectorError] = useState<string | null>(null);

  const handleOpenInspector = async () => {
    setLaunchingInspector(true);
    setInspectorError(null);
    try {
      const res = await api.launchInspector();
      setInspectorUrl(res.url);
      window.open(res.url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setInspectorError(err instanceof Error ? err.message : 'Failed to start MCP Inspector');
    } finally {
      setLaunchingInspector(false);
    }
  };

  const refreshData = useCallback(async () => {
    try {
      const [status, tripsRes] = await Promise.all([api.mcpStatus(), api.listTrips()]);
      setMcpStatus(status);
      setSavedTrips(tripsRes.trips);
    } catch {
      // ignore if session expired
    }
  }, []);

  useEffect(() => {
    api
      .authMe()
      .then((res) => {
        setAuthenticated(res.authenticated);
        if (res.authenticated) refreshData();
      })
      .finally(() => setAuthChecked(true));
  }, [refreshData]);

  const handleLogout = async () => {
    await api.logout();
    setAuthenticated(false);
    setMcpStatus(null);
    setSavedTrips([]);
  };

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#070d19] flex items-center justify-center text-sm text-slate-400">
        Checking session...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <AuthPage
        onAuthenticated={() => {
          setAuthenticated(true);
          refreshData();
        }}
      />
    );
  }

  return (
    <div className="min-h-screen bg-[#070d19] text-slate-100 flex">
      {/* Dark Navy Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#0b1324] border-r border-slate-800/80 flex flex-col transition-transform md:static md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 border-b border-slate-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <div className="font-bold text-sm text-white">TravelPilot AI</div>
              <div className="text-[11px] text-emerald-400">AI Travel Assistant</div>
            </div>
          </div>
          <button onClick={() => setSidebarOpen(false)} className="md:hidden text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
            const active = activeTab === key;
            return (
              <button
                key={key}
                onClick={() => {
                  setActiveTab(key);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer ${
                  active
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-slate-800/50'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </button>
            );
          })}

          <div className="pt-3 mt-3 border-t border-slate-800/80 space-y-2">
            <button
              onClick={handleOpenInspector}
              disabled={launchingInspector}
              className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium bg-sky-500/10 text-sky-300 border border-sky-500/30 hover:bg-sky-500/20 transition cursor-pointer disabled:opacity-60"
            >
              <span className="flex items-center gap-3">
                <Terminal className="w-4 h-4" />
                <span>{launchingInspector ? 'Starting Inspector...' : 'Open MCP Inspector'}</span>
              </span>
              <ExternalLink className="w-3.5 h-3.5 opacity-80" />
            </button>
            {inspectorUrl && (
              <a
                href={inspectorUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="block px-3.5 text-[11px] text-emerald-400 hover:underline truncate"
              >
                Inspector ready — click if tab blocked
              </a>
            )}
            {inspectorError && (
              <div className="px-3.5 text-[11px] text-rose-400">{inspectorError}</div>
            )}
          </div>
        </nav>

        <div className="p-3 border-t border-slate-800/80">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-slate-400 hover:text-rose-300 hover:bg-rose-500/10 transition cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 border-b border-slate-800/80 bg-[#0b1324]/70 backdrop-blur px-4 md:px-6 flex items-center justify-between">
          <button
            onClick={() => setSidebarOpen(true)}
            className="md:hidden p-2 rounded-lg text-slate-300 hover:bg-slate-800"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="text-xs text-slate-400">
            Status:{' '}
            <span className="text-emerald-400 font-medium">
              {mcpStatus?.connection.state || 'connecting'}
            </span>{' '}
            · Tools: {mcpStatus?.tools.length ?? 0}
          </div>
          <div className="text-xs text-slate-500">Localhost Authenticated Session</div>
        </header>

        <main className="flex-1 p-4 md:p-6 max-w-6xl w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.15 }}
            >
              {activeTab === 'home' && (
                <HomePage
                  mcpStatus={mcpStatus}
                  savedTrips={savedTrips}
                  onNavigate={(t) => setActiveTab(t as TabKey)}
                  onQuickPrompt={(prompt) => {
                    setQuickPrompt(prompt);
                    setActiveTab('chat');
                  }}
                />
              )}
              {activeTab === 'chat' && (
                <ChatPage
                  initialPrompt={quickPrompt}
                  onClearInitialPrompt={() => setQuickPrompt(null)}
                  onMcpActivity={refreshData}
                  onTripSaved={refreshData}
                />
              )}
              {activeTab === 'planner' && (
                <PlannerPage onTripSaved={refreshData} onMcpActivity={refreshData} />
              )}
              {activeTab === 'saved' && (
                <SavedTripsPage trips={savedTrips} onRefresh={refreshData} />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}

export default App;
