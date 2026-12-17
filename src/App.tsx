/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, NavSection } from './types/os';
import { StorageService, SyncStatus } from './services/StorageService';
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

export default function App() {
  const [state, setState] = useState<AppState>(() => StorageService.loadLocalState());
  const [activeSection, setActiveSection] = useState<NavSection>('today');
  const [syncRoomCode, setSyncRoomCode] = useState<string | null>(() => {
    const fromUrl = StorageService.consumeRoomFromUrl();
    return fromUrl || StorageService.getSyncRoomCode();
  });
  const [syncStatus, setSyncStatus] = useState<SyncStatus>(() =>
    StorageService.getSyncRoomCode() ? 'synced' : 'local_only'
  );
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const stateRef = useRef(state);
  stateRef.current = state;

  // Sync Tailwind dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.profile.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.profile.theme]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 4500);
  }, []);

  // Multi-tab instant sync on same browser
  useEffect(() => {
    return StorageService.subscribeBroadcast((remoteState) => {
      setState(remoteState);
    });
  }, []);

  // Automatic PC <-> Smartphone sync when connected to a pairing room
  useEffect(() => {
    if (!syncRoomCode) {
      setSyncStatus('local_only');
      return;
    }

    let cancelled = false;
    const performSync = async () => {
      try {
        setSyncStatus('syncing');
        const res = await StorageService.pullFromSyncRoom(syncRoomCode, stateRef.current);
        if (cancelled) return;
        if (res.direction === 'pulled') {
          setState(res.state);
        }
        setSyncStatus('synced');
      } catch {
        if (!cancelled) {
          setSyncStatus('offline');
        }
      }
    };

    void performSync();
    const intervalId = window.setInterval(() => {
      void performSync();
    }, 5000);

    return () => {
      cancelled = true;
      window.clearInterval(intervalId);
    };
  }, [syncRoomCode]);

  const pushIfLinked = useCallback(
    async (nextState: AppState) => {
      if (!syncRoomCode) return;
      try {
        setSyncStatus('syncing');
        const res = await StorageService.pushToSyncRoom(syncRoomCode, nextState);
        if (res.pulledRemote) {
          setState(res.state);
        }
        setSyncStatus('synced');
      } catch {
        setSyncStatus('offline');
      }
    },
    [syncRoomCode]
  );

  const updateState = useCallback(
    (updater: (prev: AppState) => AppState) => {
      setState((prev) => {
        const saved = StorageService.saveLocalState(updater(prev));
        void pushIfLinked(saved);
        return saved;
      });
    },
    [pushIfLinked]
  );

  const replaceState = useCallback(
    (next: AppState) => {
      const saved = StorageService.saveLocalState(next);
      setState(saved);
      void pushIfLinked(saved);
    },
    [pushIfLinked]
  );

  const handleToggleTheme = () => {
    updateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        theme: prev.profile.theme === 'dark' ? 'light' : 'dark',
      },
    }));
  };

  const handleGenerateRoom = async () => {
    const code = StorageService.generateRoomCode();
    setSyncRoomCode(code);
    try {
      setSyncStatus('syncing');
      await StorageService.pushToSyncRoom(code, stateRef.current);
      setSyncStatus('synced');
      showToast(`Codice creato: ${code}. Aprilo sul telefono per sincronizzare.`);
    } catch {
      setSyncStatus('offline');
      showToast(`Codice ${code} creato in locale. Riprova quando sei online.`);
    }
  };

  const handleConnectRoom = async (code: string) => {
    const normalized = code.trim().toUpperCase();
    StorageService.setSyncRoomCode(normalized);
    setSyncRoomCode(normalized);
    try {
      setSyncStatus('syncing');
      const res = await StorageService.pullFromSyncRoom(normalized, stateRef.current);
      if (res.direction === 'pulled') {
        setState(res.state);
        showToast(`Dispositivo collegato al codice ${normalized}: dati aggiornati.`);
      } else {
        showToast(`Dispositivo collegato al codice ${normalized}.`);
      }
      setSyncStatus('synced');
    } catch {
      setSyncStatus('offline');
      showToast('Impossibile raggiungere il server di sincronizzazione al momento.');
    }
  };

  const handleDisconnectRoom = () => {
    StorageService.setSyncRoomCode(null);
    setSyncRoomCode(null);
    setSyncStatus('local_only');
    showToast('Dispositivo scollegato. I dati restano salvati in locale.');
  };

  const handleManualSync = async () => {
    if (!syncRoomCode) return;
    try {
      setSyncStatus('syncing');
      const res = await StorageService.pullFromSyncRoom(syncRoomCode, stateRef.current);
      if (res.direction === 'pulled') {
        setState(res.state);
      }
      setSyncStatus('synced');
      showToast('Sincronizzazione completata.');
    } catch {
      setSyncStatus('offline');
      showToast('Connessione assente: dati al sicuro in locale.');
    }
  };

  const handleResetAllToBlank = () => {
    const blank = StorageService.resetAllToBlank(stateRef.current);
    setState(blank);
    void pushIfLinked(blank);
  };

  return (
    <Layout
      state={state}
      activeSection={activeSection}
      onNavigate={setActiveSection}
      onToggleTheme={handleToggleTheme}
      syncRoomCode={syncRoomCode}
      syncStatus={syncStatus}
      onOpenDeviceSync={() => setActiveSection('settings')}
    >
      {toastMsg && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-violet-600/10 dark:bg-indigo-500/15 border border-violet-500/30 text-xs font-medium text-violet-900 dark:text-indigo-200 flex items-center justify-between gap-3">
          <span>{toastMsg}</span>
          <button onClick={() => setToastMsg(null)} className="underline shrink-0 cursor-pointer">
            OK
          </button>
        </div>
      )}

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
          syncRoomCode={syncRoomCode}
          syncStatus={syncStatus}
          onConnectRoom={handleConnectRoom}
          onGenerateRoom={handleGenerateRoom}
          onDisconnectRoom={handleDisconnectRoom}
          onManualSync={handleManualSync}
          onResetAllToBlank={handleResetAllToBlank}
        />
      )}
    </Layout>
  );
}
