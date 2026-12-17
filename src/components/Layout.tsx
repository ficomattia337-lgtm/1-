import React, { useMemo, useState } from 'react';
import {
  Sun,
  Moon,
  Flame,
  HeartPulse,
  Target,
  CalendarDays,
  Inbox,
  BarChart3,
  Settings,
  Search,
  Smartphone,
  Link2,
  RefreshCw,
  Menu,
  X,
  Compass,
  GraduationCap,
  Dumbbell,
} from 'lucide-react';
import { AppState, NavSection } from '../types/os';
import { SyncStatus } from '../services/StorageService';
import { PWAInstallButton, OfflineIndicator } from './PWAInstallButton';

interface LayoutProps {
  state: AppState;
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  onToggleTheme: () => void;
  syncRoomCode: string | null;
  syncStatus: SyncStatus;
  onOpenDeviceSync: () => void;
  children: React.ReactNode;
}

interface NavItem {
  id: NavSection;
  label: string;
  group: 'Quotidiano' | 'Crescita & Strategia' | 'Sistema';
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'today', label: 'Oggi', group: 'Quotidiano', icon: Compass },
  { id: 'discipline', label: 'Disciplina 1%', group: 'Quotidiano', icon: Flame },
  { id: 'wellness', label: 'Corpo & Sonno', group: 'Quotidiano', icon: HeartPulse },
  { id: 'study', label: 'Studio & Apprendimento', group: 'Crescita & Strategia', icon: GraduationCap },
  { id: 'sport', label: 'Sport & Allenamento', group: 'Crescita & Strategia', icon: Dumbbell },
  { id: 'goals', label: 'Obiettivi & Ruota', group: 'Crescita & Strategia', icon: Target },
  { id: 'calendar', label: 'Calendario', group: 'Crescita & Strategia', icon: CalendarDays },
  { id: 'inbox', label: 'Inbox & Note', group: 'Crescita & Strategia', icon: Inbox },
  { id: 'analytics', label: 'Analytics & Finanze', group: 'Crescita & Strategia', icon: BarChart3 },
  { id: 'settings', label: 'Impostazioni', group: 'Sistema', icon: Settings },
];

const MOBILE_PRIMARY_TABS: NavSection[] = ['today', 'discipline', 'wellness', 'sport'];

export const Layout: React.FC<LayoutProps> = ({
  state,
  activeSection,
  onNavigate,
  onToggleTheme,
  syncRoomCode,
  syncStatus,
  onOpenDeviceSync,
  children,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: { label: string; category: string; target: NavSection }[] = [];

    state.habits.forEach((h) => {
      if (h.name.toLowerCase().includes(q)) {
        results.push({ label: h.name, category: 'Abitudine', target: 'discipline' });
      }
    });
    state.schedule.forEach((s) => {
      if (s.title.toLowerCase().includes(q)) {
        results.push({ label: s.title, category: 'Agenda Oggi', target: 'today' });
      }
    });
    state.study.courses.forEach((c) => {
      if (c.title.toLowerCase().includes(q)) {
        results.push({ label: c.title, category: 'Studio', target: 'study' });
      }
    });
    state.sport.exercises.forEach((ex) => {
      if (ex.name.toLowerCase().includes(q)) {
        results.push({ label: ex.name, category: 'Sport', target: 'sport' });
      }
    });
    state.goals.forEach((g) => {
      if (g.title.toLowerCase().includes(q)) {
        results.push({ label: g.title, category: 'Obiettivo', target: 'goals' });
      }
    });
    state.notes.forEach((n) => {
      if (n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)) {
        results.push({ label: n.title, category: 'Nota / Inbox', target: 'inbox' });
      }
    });
    state.calendarEvents.forEach((e) => {
      if (e.title.toLowerCase().includes(q)) {
        results.push({ label: e.title, category: 'Calendario', target: 'calendar' });
      }
    });

    return results.slice(0, 6);
  }, [searchQuery, state]);

  const activeNav = NAV_ITEMS.find((n) => n.id === activeSection) ?? NAV_ITEMS[0];
  const isDark = state.profile.theme === 'dark';

  const renderNavGroup = (groupName: NavItem['group']) => {
    const items = NAV_ITEMS.filter((i) => i.group === groupName);
    return (
      <div key={groupName} className="space-y-1">
        <div className="px-3 pb-1 text-[11px] font-semibold tracking-wide text-zinc-400 dark:text-slate-500">
          {groupName}
        </div>
        {items.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-violet-600/10 text-violet-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                  : 'text-zinc-600 dark:text-slate-400 hover:bg-zinc-100 dark:hover:bg-slate-800/60 hover:text-zinc-900 dark:hover:text-slate-200'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </div>
    );
  };

  return (
    <div className="min-h-screen flex bg-[#FBF9FB] dark:bg-[#0B0D14] text-zinc-900 dark:text-slate-100 transition-colors duration-200">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 border-r border-zinc-200/80 dark:border-slate-800/80 bg-white/80 dark:bg-[#0F121C] backdrop-blur-xl z-30">
        <div className="h-16 px-5 flex items-center justify-between border-b border-zinc-200/70 dark:border-slate-800/70">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-600 to-rose-500 dark:from-indigo-500 dark:to-violet-600 flex items-center justify-center text-white font-display font-bold text-sm shadow-sm">
              1%
            </div>
            <span className="font-display font-semibold text-base tracking-tight whitespace-nowrap">
              UnoPercento
            </span>
          </div>
        </div>

        {/* Quick Search */}
        <div className="p-4 relative">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-slate-500 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cerca nel tuo OS..."
              aria-label="Cerca nel tuo OS"
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-zinc-100/90 dark:bg-slate-800/60 border border-transparent focus:border-violet-400 dark:focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-900 outline-none transition-colors text-zinc-900 dark:text-slate-100 placeholder:text-zinc-400 dark:placeholder:text-slate-500"
            />
          </div>

          {searchResults.length > 0 && (
            <div className="absolute left-4 right-4 top-14 z-50 rounded-xl bg-white dark:bg-[#161B2A] border border-zinc-200 dark:border-slate-700 shadow-xl py-1.5 max-h-64 overflow-y-auto">
              {searchResults.map((res, idx) => (
                <button
                  key={`${res.target}-${idx}`}
                  onClick={() => {
                    onNavigate(res.target);
                    setSearchQuery('');
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-zinc-100 dark:hover:bg-slate-800 transition-colors flex flex-col cursor-pointer"
                >
                  <span className="text-xs font-medium text-zinc-900 dark:text-slate-100 truncate">
                    {res.label}
                  </span>
                  <span className="text-[11px] text-zinc-500 dark:text-slate-400">
                    {res.category}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 px-3 py-2 space-y-5 overflow-y-auto">
          {renderNavGroup('Quotidiano')}
          {renderNavGroup('Crescita & Strategia')}
          {renderNavGroup('Sistema')}
        </nav>

        {/* Bottom Profile Block */}
        <div className="p-4 border-t border-zinc-200/70 dark:border-slate-800/70">
          <button
            onClick={() => onNavigate('settings')}
            className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-zinc-100 dark:hover:bg-slate-800/60 transition-colors text-left cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-rose-400 to-violet-500 dark:from-indigo-500 dark:to-purple-600 flex items-center justify-center text-white text-sm font-semibold shrink-0">
              {(state.profile.name.trim() || 'U').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold truncate">
                {state.profile.name.trim() || 'Profilo'}
              </div>
              <div className="text-xs text-zinc-500 dark:text-slate-400 truncate">
                {syncRoomCode ? `Collegato · ${syncRoomCode}` : 'Solo su questo dispositivo'}
              </div>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-14 md:h-16 px-4 md:px-8 flex items-center justify-between gap-4 border-b border-zinc-200/70 dark:border-slate-800/70 bg-white/80 dark:bg-[#0B0D14]/85 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden w-7 h-7 rounded-lg bg-gradient-to-br from-violet-600 to-rose-500 dark:from-indigo-500 dark:to-violet-600 flex items-center justify-center text-white font-display font-bold text-xs shrink-0">
              1%
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-slate-400">
                <span className="hidden sm:inline">UnoPercento OS</span>
                <span className="hidden sm:inline" aria-hidden="true">/</span>
                <span className="font-semibold text-sm md:text-base text-zinc-900 dark:text-slate-100 truncate">
                  {activeNav.label}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 md:gap-3 shrink-0">
            <PWAInstallButton />

            {/* Device Pairing / Sync Status Button */}
            <button
              onClick={onOpenDeviceSync}
              className={`inline-flex items-center gap-2 min-h-[40px] px-3 md:px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                syncRoomCode
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15'
                  : 'border-zinc-200 dark:border-slate-700 bg-white dark:bg-[#121622] text-zinc-700 dark:text-slate-200 hover:bg-zinc-50 dark:hover:bg-slate-800'
              }`}
              title={
                syncRoomCode
                  ? `Stanza attiva: ${syncRoomCode}`
                  : 'Collega PC e Telefono senza chiavi API'
              }
            >
              {syncStatus === 'syncing' ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
              ) : syncRoomCode ? (
                <Link2 className="w-3.5 h-3.5" />
              ) : (
                <Smartphone className="w-3.5 h-3.5 text-zinc-400 dark:text-slate-400" />
              )}
              <span className="hidden sm:inline">
                {syncRoomCode ? 'Sincronizzato' : 'Solo su questo dispositivo'}
              </span>
              <span className="sm:hidden">{syncRoomCode ? 'Sync' : 'Collega'}</span>
            </button>

            {/* Dark / Light Theme Toggle */}
            <button
              onClick={onToggleTheme}
              aria-label={isDark ? 'Passa a tema chiaro' : 'Passa a tema scuro'}
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-zinc-200 dark:border-slate-700 bg-white dark:bg-[#121622] text-zinc-700 dark:text-slate-200 hover:bg-zinc-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-violet-600" />}
            </button>
          </div>
        </header>

        {/* Scrollable Workspace Content */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 md:px-8 py-6 pb-24 lg:pb-10">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Navigazione mobile"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/90 dark:bg-[#0F121C]/90 backdrop-blur-lg border-t border-zinc-200/80 dark:border-slate-800/80 pb-safe"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {MOBILE_PRIMARY_TABS.map((tabId) => {
            const item = NAV_ITEMS.find((n) => n.id === tabId)!;
            const Icon = item.icon;
            const active = activeSection === tabId;
            return (
              <button
                key={tabId}
                onClick={() => {
                  onNavigate(tabId);
                  setMobileMenuOpen(false);
                }}
                className={`flex flex-col items-center justify-center min-h-[44px] gap-1 transition-colors ${
                  active
                    ? 'text-violet-600 dark:text-indigo-400'
                    : 'text-zinc-500 dark:text-slate-400'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium tracking-tight truncate max-w-[64px]">
                  {item.id === 'discipline'
                    ? 'Disciplina'
                    : item.id === 'wellness'
                    ? 'Benessere'
                    : item.id === 'sport'
                    ? 'Sport'
                    : 'Oggi'}
                </span>
              </button>
            );
          })}
          <button
            onClick={() => setMobileMenuOpen(true)}
            className={`flex flex-col items-center justify-center min-h-[44px] gap-1 transition-colors ${
              !MOBILE_PRIMARY_TABS.includes(activeSection)
                ? 'text-violet-600 dark:text-indigo-400'
                : 'text-zinc-500 dark:text-slate-400'
            }`}
          >
            <Menu className="w-5 h-5" />
            <span className="text-[10px] font-medium tracking-tight">Altro</span>
          </button>
        </div>
      </nav>

      {/* Mobile Extra Modules Drawer */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-sm"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="w-full rounded-t-3xl bg-white dark:bg-[#121622] border-t border-zinc-200 dark:border-slate-800 p-5 pb-8 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-zinc-300 dark:bg-slate-700 rounded-full mx-auto" />
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-base">Tutti i Reparti & Sistema</h2>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-xl text-zinc-500 hover:bg-zinc-100 dark:hover:bg-slate-800"
                aria-label="Chiudi menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {NAV_ITEMS.filter((i) => !MOBILE_PRIMARY_TABS.includes(i.id)).map((item) => {
                const Icon = item.icon;
                const active = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onNavigate(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`flex items-center gap-2.5 p-3.5 rounded-2xl border text-left text-sm font-medium min-h-[48px] transition-colors ${
                      active
                        ? 'border-violet-500/40 bg-violet-500/10 text-violet-700 dark:text-indigo-300'
                        : 'border-zinc-200 dark:border-slate-800 text-zinc-700 dark:text-slate-200'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
};
