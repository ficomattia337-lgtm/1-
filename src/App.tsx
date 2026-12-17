/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useState } from 'react';
import { QrCode } from 'lucide-react';
import { AppState, NavSection } from './types/os';
import { StorageService } from './services/StorageService';
import { Layout } from './components/Layout';
import { TodayDashboard } from './components/TodayDashboard';
import { DisciplineView } from './components/DisciplineView';
import { WellnessWidgets } from './components/WellnessWidgets';
import { StudyView } from './components/StudyView';
import { SportView } from './components/SportView';
import { GoalsLifeWheelView } from './components/GoalsLifeWheelView';
import { CalendarView } from './components/CalendarView';
import { InboxNotesView } from './components/InboxNotesView';
import { AnalyticsFinanceView } from './components/AnalyticsFinanceView';
import { SettingsView } from './components/SettingsView';
import { TransferDataPanel } from './components/TransferDataPanel';

export default function App() {
  const [state, setState] = useState<AppState>(() => StorageService.loadLocalState());
  const [activeSection, setActiveSection] = useState<NavSection>('today');
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [pendingQrImport, setPendingQrImport] = useState<AppState | null>(() =>
    StorageService.consumeQrDataFromUrl()
  );
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Sync Tailwind dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.profile.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.profile.theme]);

  // Multi-tab instant sync on the same browser
  useEffect(() => {
    return StorageService.subscribeBroadcast((remoteState) => {
      setState(remoteState);
    });
  }, []);

  const updateState = useCallback((updater: (prev: AppState) => AppState) => {
    setState((prev) => StorageService.saveLocalState(updater(prev)));
  }, []);

  const replaceState = useCallback((next: AppState) => {
    const saved = StorageService.saveLocalState(next);
    setState(saved);
  }, []);

  const handleToggleTheme = () => {
    updateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        theme: prev.profile.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  };

  const handleResetAllToBlank = () => {
    setState((prev) => StorageService.resetAllToBlank(prev));
  };

  const confirmQrUrlImport = () => {
    if (!pendingQrImport) return;
    replaceState(pendingQrImport);
    setPendingQrImport(null);
    setToastMsg('Dati importati dal QR code e salvati su questo dispositivo!');
    window.setTimeout(() => setToastMsg(null), 4000);
  };

  return (
    <Layout
      state={state}
      activeSection={activeSection}
      onNavigate={setActiveSection}
      onToggleTheme={handleToggleTheme}
      onOpenTransferModal={() => setTransferModalOpen(true)}
    >
      {toastMsg && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-medium text-emerald-800 dark:text-emerald-200 flex items-center justify-between gap-3">
          <span>{toastMsg}</span>
          <button onClick={() => setToastMsg(null)} className="underline shrink-0 cursor-pointer">
            OK
          </button>
        </div>
      )}

      <div key={activeSection} className="animate-section-enter">
        {activeSection === 'today' && (
          <TodayDashboard
            state={state}
            onUpdateState={updateState}
            onNavigate={setActiveSection}
          />
        )}

        {activeSection === 'discipline' && (
          <DisciplineView state={state} onUpdateState={updateState} />
        )}

        {activeSection === 'wellness' && (
          <WellnessWidgets state={state} onUpdateState={updateState} />
        )}

        {activeSection === 'study' && (
          <StudyView state={state} onUpdateState={updateState} />
        )}

        {activeSection === 'sport' && (
          <SportView state={state} onUpdateState={updateState} />
        )}

        {activeSection === 'goals' && (
          <GoalsLifeWheelView state={state} onUpdateState={updateState} />
        )}

        {activeSection === 'calendar' && (
          <CalendarView state={state} onUpdateState={updateState} />
        )}

        {activeSection === 'inbox' && (
          <InboxNotesView state={state} onUpdateState={updateState} />
        )}

        {activeSection === 'analytics' && (
          <AnalyticsFinanceView state={state} onUpdateState={updateState} />
        )}

        {activeSection === 'settings' && (
          <SettingsView
            state={state}
            onUpdateState={updateState}
            onReplaceState={replaceState}
            onResetAllToBlank={handleResetAllToBlank}
          />
        )}
      </div>

      {/* Quick Modal for Sharing/Importing via QR or Data Code */}
      {transferModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-md p-4"
          onClick={() => setTransferModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl glass-card p-5 md:p-6 shadow-2xl animate-section-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <TransferDataPanel
              state={state}
              onReplaceState={replaceState}
              onCloseModal={() => setTransferModalOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Confirmation Modal when opened from a QR Link (?d=...) */}
      {pendingQrImport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-md p-4">
          <div className="w-full max-w-md rounded-3xl glass-card p-6 shadow-2xl space-y-4 animate-section-enter">
            <div className="flex items-center gap-3 text-violet-600 dark:text-indigo-400">
              <QrCode className="w-5 h-5 shrink-0" />
              <h3 className="font-display text-lg font-semibold">
                Dati rilevati dal QR code
              </h3>
            </div>
            <p className="text-xs text-zinc-600 dark:text-slate-300 leading-relaxed">
              Hai aperto un link QR di <strong>{pendingQrImport.profile.name || 'UnoPercento'}</strong> ({pendingQrImport.habits.length} abitudini, {pendingQrImport.goals.length} obiettivi). Vuoi importare questi dati su questo dispositivo?
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setPendingQrImport(null)}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-zinc-200 dark:border-white/10 text-xs font-medium cursor-pointer"
              >
                Mantieni dati attuali
              </button>
              <button
                onClick={confirmQrUrlImport}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-violet-600 dark:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
              >
                Importa dati dal QR
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
}
