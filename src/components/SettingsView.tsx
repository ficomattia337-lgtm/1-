import React, { useState } from 'react';
import {
  Smartphone,
  Link2,
  Copy,
  Check,
  RefreshCw,
  Unlink,
  Download,
  Upload,
  RotateCcw,
  Trash2,
  Sliders,
  AlertTriangle,
} from 'lucide-react';
import { AppState } from '../types/os';
import { StorageService, SyncStatus } from '../services/StorageService';

interface SettingsViewProps {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
  onReplaceState: (next: AppState) => void;
  syncRoomCode: string | null;
  syncStatus: SyncStatus;
  onConnectRoom: (code: string) => Promise<void>;
  onGenerateRoom: () => Promise<void>;
  onDisconnectRoom: () => void;
  onManualSync: () => Promise<void>;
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
  syncRoomCode,
  syncStatus,
  onConnectRoom,
  onGenerateRoom,
  onDisconnectRoom,
  onManualSync,
  onResetAllToBlank,
}) => {
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [copiedType, setCopiedType] = useState<'code' | 'link' | null>(null);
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

  const handleCopy = async (text: string, kind: 'code' | 'link') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(kind);
      window.setTimeout(() => setCopiedType(null), 2000);
    } catch {
      setFeedbackMsg(`Copia manualmente: ${text}`);
    }
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCodeInput.trim().toUpperCase();
    if (!cleaned) return;
    await onConnectRoom(cleaned);
    setJoinCodeInput('');
  };

  const handleExportJson = () => {
    const json = StorageService.exportAsJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `unopercento-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = StorageService.importFromJson(String(reader.result || ''));
      if (parsed) {
        onReplaceState(parsed);
        setFeedbackMsg('Backup importato e salvato correttamente.');
      } else {
        setFeedbackMsg('File JSON non valido.');
      }
    };
    reader.readAsText(file);
  };

  const pairingLink = syncRoomCode ? StorageService.getPairingLink(syncRoomCode) : '';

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

      {/* Collega PC e Telefono (Zero API Key) */}
      <section className="rounded-2xl p-5 md:p-6 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Smartphone className="w-5 h-5 text-violet-500 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-lg font-semibold">
                Collega PC e Telefono
              </h2>
              <p className="text-xs text-zinc-500 dark:text-slate-400">
                Sincronizza i tuoi dati tra computer e smartphone con un codice rapido, senza chiavi API o account esterni.
              </p>
            </div>
          </div>

          <div className="text-xs font-semibold shrink-0">
            {syncRoomCode ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                <Link2 className="w-3.5 h-3.5" />
                {syncStatus === 'syncing' ? 'Sincronizzazione...' : 'Sincronizzato'}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-slate-800 text-zinc-600 dark:text-slate-300">
                Solo su questo dispositivo
              </span>
            )}
          </div>
        </div>

        {syncRoomCode ? (
          <div className="p-4 rounded-xl bg-zinc-50 dark:bg-slate-900/60 border border-zinc-200/70 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="text-[11px] text-zinc-500 dark:text-slate-400">
                  Codice di Collegamento attivo
                </div>
                <div className="font-mono text-xl font-bold tracking-wider text-violet-600 dark:text-indigo-400">
                  {syncRoomCode}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => handleCopy(syncRoomCode, 'code')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-200 dark:border-slate-700 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  {copiedType === 'code' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedType === 'code' ? 'Codice copiato' : 'Copia codice'}</span>
                </button>
                <button
                  onClick={() => handleCopy(pairingLink, 'link')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-violet-600 dark:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                >
                  {copiedType === 'link' ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
                  <span>{copiedType === 'link' ? 'Link copiato!' : 'Copia link per Telefono'}</span>
                </button>
              </div>
            </div>

            <p className="text-xs text-zinc-500 dark:text-slate-400">
              Apri il link sul tuo smartphone (o inserisci il codice nella sezione Impostazioni del telefono) per mantenere PC e telefono allineati in automatico.
            </p>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-zinc-200/70 dark:border-slate-800">
              <button
                onClick={onManualSync}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncStatus === 'syncing' ? 'animate-spin' : ''}`} />
                <span>Sincronizza adesso</span>
              </button>
              <button
                onClick={onDisconnectRoom}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-slate-700 text-xs text-zinc-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Unlink className="w-3.5 h-3.5" />
                <span>Scollega dispositivo</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-zinc-50 dark:bg-slate-900/60 border border-zinc-200/70 dark:border-slate-800 space-y-3">
              <div className="text-xs font-semibold">1. Inizia da questo dispositivo</div>
              <p className="text-xs text-zinc-500 dark:text-slate-400">
                Genera un codice univoco e un link rapido da aprire sul telefono.
              </p>
              <button
                onClick={onGenerateRoom}
                className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-violet-600 dark:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
              >
                Genera codice di collegamento
              </button>
            </div>

            <form
              onSubmit={handleJoinSubmit}
              className="p-4 rounded-xl bg-zinc-50 dark:bg-slate-900/60 border border-zinc-200/70 dark:border-slate-800 space-y-3"
            >
              <div className="text-xs font-semibold">2. Hai già un codice dal PC?</div>
              <p className="text-xs text-zinc-500 dark:text-slate-400">
                Incolla il codice stanza qui sotto per sincronizzare subito i dati.
              </p>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value)}
                  placeholder="Es. 1P-7F4A-9K"
                  className="flex-1 px-3 py-2 text-xs font-mono uppercase rounded-xl bg-white dark:bg-[#121622] border border-zinc-200 dark:border-slate-700 outline-none"
                  required
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-zinc-900 dark:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Collega
                </button>
              </div>
            </form>
          </div>
        )}
      </section>

      {/* Profile & Theme */}
      <section className="rounded-2xl p-5 md:p-6 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-4">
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
      <section className="rounded-2xl p-5 md:p-6 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-4">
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

      {/* Gestione Reset Dati & Backup */}
      <section className="rounded-2xl p-5 md:p-6 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold">Gestione Dati, Backup & Reset</h2>
          <p className="text-xs text-zinc-500 dark:text-slate-400">
            Esporta o importa un file JSON, ripristina i dati di esempio oppure azzera tutto per ripartire da zero.
          </p>
        </div>

        {/* Auto-reset toggle */}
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
              Disattivata di default per conservare i dati tra PC e telefono. Attivala se vuoi trovare sempre una pagina pulita all&apos;avvio.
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
            onClick={handleExportJson}
            className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl border border-zinc-200 dark:border-slate-700 text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Esporta Backup JSON</span>
          </button>

          <label className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl border border-zinc-200 dark:border-slate-700 text-xs font-semibold hover:bg-zinc-100 dark:hover:bg-slate-800 cursor-pointer">
            <Upload className="w-4 h-4" />
            <span>Importa Backup JSON</span>
            <input type="file" accept="application/json" onChange={handleImportJson} className="hidden" />
          </label>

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

      {/* Confirmation Modal for "Resetta tutto" */}
      {confirmResetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#121622] border border-zinc-200 dark:border-slate-800 p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-rose-600 dark:text-rose-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="font-display text-lg font-semibold">Confermi di voler resettare tutto?</h3>
            </div>
            <p className="text-xs text-zinc-600 dark:text-slate-300 leading-relaxed">
              Questa azione azzera abitudini, agenda, note, obiettivi, idratazione, sessioni di studio e allenamenti per ripartire da zero. Se hai un dispositivo collegato, il reset verrà sincronizzato.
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
