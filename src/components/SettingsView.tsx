import React, { useState } from 'react';
import {
  Check,
  RotateCcw,
  Trash2,
  Sliders,
  AlertTriangle,
} from 'lucide-react';
import { AppState } from '../types/os';
import { StorageService } from '../services/StorageService';
import { TransferDataPanel } from './TransferDataPanel';

interface SettingsViewProps {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
  onReplaceState: (next: AppState) => void;
  onResetAllToBlank: () => void;
}

const ZODIAC_LIST = [
  'Ariete',
  'Toro',
  'Gemelli',
  'Cancro',
  'Leone',
  'Vergine',
  'Bilancia',
  'Scorpione',
  'Sagittario',
  'Capricorno',
  'Acquario',
  'Pesci',
];

export const SettingsView: React.FC<SettingsViewProps> = ({
  state,
  onUpdateState,
  onReplaceState,
  onResetAllToBlank,
}) => {
  const [confirmResetModal, setConfirmResetModal] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  const toggleModule = (key: keyof AppState['profile']['optionalModules']) => {
    onUpdateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        optionalModules: {
          ...prev.profile.optionalModules,
          [key]: !prev.profile.optionalModules[key],
        },
      },
    }));
  };

  return (
    <div className="space-y-6 max-w-4xl">
      {feedbackMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-xs font-medium text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
          <span>{feedbackMsg}</span>
          <button onClick={() => setFeedbackMsg(null)} className="underline cursor-pointer">
            Chiudi
          </button>
        </div>
      )}

      {/* Reliable Export/Import Data Code & JSON */}
      <section className="rounded-3xl p-6 md:p-7 glass-card">
        <TransferDataPanel state={state} onReplaceState={onReplaceState} />
      </section>

      {/* Profile & Theme */}
      <section className="rounded-3xl p-6 md:p-7 glass-card space-y-4">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-violet-500" />
          <h2 className="font-display text-lg font-semibold">Profilo & Personalizzazione</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <label className="block space-y-1 text-xs">
            <span className="font-medium text-zinc-600 dark:text-slate-300">Nome</span>
            <input
              type="text"
              value={state.profile.name}
              onChange={(e) =>
                onUpdateState((prev) => ({
                  ...prev,
                  profile: { ...prev.profile, name: e.target.value },
                }))
              }
              className="w-full px-3 py-2 rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 text-sm"
            />
          </label>

          <label className="block space-y-1 text-xs">
            <span className="font-medium text-zinc-600 dark:text-slate-300">
              Segno zodiacale (per Your Stars)
            </span>
            <select
              value={state.profile.zodiacSign}
              onChange={(e) =>
                onUpdateState((prev) => ({
                  ...prev,
                  profile: { ...prev.profile, zodiacSign: e.target.value },
                }))
              }
              className="w-full px-3 py-2 rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 text-sm"
            >
              {ZODIAC_LIST.map((z) => (
                <option key={z} value={z}>
                  {z}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {/* Optional Modules Switchboard */}
      <section className="rounded-3xl p-6 md:p-7 glass-card space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold">Widget Opzionali sulla Dashboard</h2>
          <p className="text-xs text-zinc-500 dark:text-slate-400">
            Attiva o nascondi i widget extra visibili nella tua Dashboard Oggi
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            {
              key: 'onePercentToday' as const,
              title: '1% di Oggi',
              desc: 'Una riga per annotare il piccolo miglioramento concreto della giornata',
            },
            {
              key: 'focusTimer' as const,
              title: 'Focus Timer (25 / 50 min)',
              desc: 'Timer rapido Pomodoro direttamente in dashboard',
            },
            {
              key: 'gratitude' as const,
              title: 'Gratitudine del Giorno',
              desc: 'Tre righe veloci per allenare attenzione e lucidità',
            },
            {
              key: 'people' as const,
              title: 'People I Love / Relazioni',
              desc: 'Elenco modificabile per restare vicino alle persone care',
            },
            {
              key: 'stars' as const,
              title: 'Your Stars (Solo per divertimento)',
              desc: 'Spunto motivazionale leggero e modificabile legato al segno',
            },
            {
              key: 'supplements' as const,
              title: 'Integratori / Vitamine',
              desc: 'Promemoria orari e dosaggi quotidiani',
            },
            {
              key: 'cycle' as const,
              title: 'Check-in Ciclo',
              desc: 'Tracciamento opzionale di fase ed energia',
            },
          ].map((mod) => {
            const enabled = state.profile.optionalModules[mod.key];
            return (
              <button
                key={mod.key}
                onClick={() => toggleModule(mod.key)}
                className={`p-4 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                  enabled
                    ? 'border-violet-500/40 bg-violet-500/10 dark:bg-indigo-500/15'
                    : 'border-zinc-200 dark:border-slate-800'
                }`}
              >
                <div>
                  <div className="text-sm font-semibold">{mod.title}</div>
                  <div className="text-xs text-zinc-500 dark:text-slate-400">{mod.desc}</div>
                </div>
                <div
                  className={`w-9 h-5 rounded-full flex items-center px-0.5 transition-colors shrink-0 ${
                    enabled
                      ? 'bg-violet-600 dark:bg-indigo-500 justify-end'
                      : 'bg-zinc-300 dark:bg-slate-700 justify-start'
                  }`}
                >
                  <span className="w-4 h-4 rounded-full bg-white flex items-center justify-center">
                    {enabled && <Check className="w-2.5 h-2.5 text-violet-600" />}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Gestione Reset Dati */}
      <section className="rounded-3xl p-6 md:p-7 glass-card space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold">Gestione Reset Dati</h2>
          <p className="text-xs text-zinc-500 dark:text-slate-400">
            Ripristina i dati dimostrativi oppure azzera tutto per ripartire da zero.
          </p>
        </div>

        <button
          onClick={() =>
            onUpdateState((prev) => ({
              ...prev,
              profile: {
                ...prev.profile,
                autoResetOnOpen: !prev.profile.autoResetOnOpen,
              },
            }))
          }
          className={`w-full p-4 rounded-xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
            state.profile.autoResetOnOpen
              ? 'border-amber-500/40 bg-amber-500/10'
              : 'border-zinc-200 dark:border-slate-800'
          }`}
        >
          <div>
            <div className="text-sm font-semibold">Azzera automaticamente all&apos;apertura</div>
            <div className="text-xs text-zinc-500 dark:text-slate-400">
              Disattivata di default per conservare i tuoi dati sul dispositivo. Attivala se vuoi trovare sempre una pagina pulita all&apos;avvio.
            </div>
          </div>
          <div
            className={`w-9 h-5 rounded-full flex items-center px-0.5 transition-colors shrink-0 ${
              state.profile.autoResetOnOpen
                ? 'bg-amber-500 justify-end'
                : 'bg-zinc-300 dark:bg-slate-700 justify-start'
            }`}
          >
            <span className="w-4 h-4 rounded-full bg-white" />
          </div>
        </button>

        <div className="flex flex-wrap gap-3 pt-1">
          <button
            onClick={() => {
              const reset = StorageService.resetDemoData();
              onReplaceState(reset);
              setFeedbackMsg('Dati di esempio ripristinati.');
            }}
            className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl border border-zinc-200 dark:border-slate-700 text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Ripristina dati demo</span>
          </button>

          <button
            onClick={() => setConfirmResetModal(true)}
            className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer ml-auto"
          >
            <Trash2 className="w-4 h-4" />
            <span>Resetta tutto</span>
          </button>
        </div>
      </section>

      {confirmResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl glass-card p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="font-display text-lg font-semibold">Confermi di voler resettare tutto?</h3>
            </div>
            <p className="text-xs text-zinc-600 dark:text-slate-300 leading-relaxed">
              Questa azione azzera abitudini, agenda, note, obiettivi, idratazione, sessioni di studio e allenamenti per ripartire da zero su questo dispositivo.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setConfirmResetModal(false)}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-zinc-200 dark:border-slate-700 text-xs font-medium cursor-pointer"
              >
                Annulla
              </button>
              <button
                onClick={() => {
                  onResetAllToBlank();
                  setConfirmResetModal(false);
                  setFeedbackMsg('Tutti i dati sono stati azzerati. Sei pronto a ripartire da zero.');
                }}
                className="min-h-[40px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
              >
                Sì, azzera tutto
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
