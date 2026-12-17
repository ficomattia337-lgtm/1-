import React, { useMemo, useState } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import { BarChart3, Wallet, ShieldCheck, Plus } from 'lucide-react';
import { AppState, MoodLevel } from '../types/os';
import { formatISODate } from '../data/mockData';
import { computeDailyDisciplineScore } from '../utils/metrics';

interface AnalyticsFinanceViewProps {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
}

const MOOD_TO_SCORE: Record<MoodLevel, number> = {
  ottimo: 5,
  buono: 4,
  neutro: 3,
  stanco: 2,
  giu: 1,
};

export const AnalyticsFinanceView: React.FC<AnalyticsFinanceViewProps> = ({
  state,
  onUpdateState,
}) => {
  const [range, setRange] = useState<'7d' | '14d'>('7d');
  const [desc, setDesc] = useState('');
  const [amount, setAmount] = useState('');
  const [cat, setCat] = useState('Alimentazione');
  const [kind, setKind] = useState<'spesa' | 'entrata'>('spesa');

  const todayIso = formatISODate(new Date());

  // Merge live today metrics into chart series so every user toggle reflects immediately
  const chartData = useMemo(() => {
    const liveTodayHabit = computeDailyDisciplineScore(state, todayIso);
    const base = state.history.map((pt, idx) => {
      const label = new Intl.DateTimeFormat('it-IT', {
        day: '2-digit',
        month: 'short',
      }).format(new Date(`${pt.date}T12:00:00`));

      if (idx === state.history.length - 1 || pt.date === todayIso) {
        return {
          label,
          habitScore: liveTodayHabit,
          energy: state.checkIn.energy,
          sleepHours: state.wellness.sleepHours,
          moodScore: MOOD_TO_SCORE[state.checkIn.mood],
        };
      }
      return {
        label,
        habitScore: pt.habitScore,
        energy: pt.energy,
        sleepHours: pt.sleepHours,
        moodScore: pt.moodScore,
      };
    });

    return range === '7d' ? base.slice(-7) : base;
  }, [state, todayIso, range]);

  const totalSpent = useMemo(
    () =>
      state.finance.entries
        .filter((e) => e.kind === 'spesa')
        .reduce((acc, e) => acc + e.amount, 0),
    [state.finance.entries]
  );

  const budgetPct = Math.min(
    100,
    Math.round((totalSpent / Math.max(1, state.finance.monthlyBudget)) * 100)
  );

  const isTodayNoSpend = state.finance.noSpendDates.includes(todayIso);

  const toggleTodayNoSpend = () => {
    onUpdateState((prev) => {
      const exists = prev.finance.noSpendDates.includes(todayIso);
      return {
        ...prev,
        finance: {
          ...prev.finance,
          noSpendDates: exists
            ? prev.finance.noSpendDates.filter((d) => d !== todayIso)
            : [...prev.finance.noSpendDates, todayIso],
        },
      };
    });
  };

  const addFinanceEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(amount.replace(',', '.'));
    if (!desc.trim() || isNaN(numeric) || numeric <= 0) return;
    onUpdateState((prev) => ({
      ...prev,
      finance: {
        ...prev.finance,
        entries: [
          {
            id: `fin-${Date.now()}`,
            date: todayIso,
            description: desc.trim(),
            amount: numeric,
            category: cat,
            kind,
          },
          ...prev.finance.entries,
        ],
      },
    }));
    setDesc('');
    setAmount('');
  };

  return (
    <div className="space-y-6">
      {/* Header & Range Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <BarChart3 className="w-5 h-5 text-violet-500" />
          <div>
            <h1 className="font-display text-xl font-bold">Analytics & Finanze Base</h1>
            <p className="text-xs text-zinc-500 dark:text-slate-400">
              Correlazione tra disciplina, sonno, energia e gestione consapevole del budget
            </p>
          </div>
        </div>

        <div className="flex items-center p-1 rounded-xl bg-zinc-100 dark:bg-slate-800/80 self-start">
          <button
            onClick={() => setRange('7d')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              range === '7d'
                ? 'bg-white dark:bg-[#121622] text-zinc-900 dark:text-white shadow-sm'
                : 'text-zinc-500 dark:text-slate-400'
            }`}
          >
            Ultimi 7 Giorni
          </button>
          <button
            onClick={() => setRange('14d')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
              range === '14d'
                ? 'bg-white dark:bg-[#121622] text-zinc-900 dark:text-white shadow-sm'
                : 'text-zinc-500 dark:text-slate-400'
            }`}
          >
            14 Giorni
          </button>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold">
              Andamento Disciplina (%) & Energia
            </h2>
            <p className="text-xs text-zinc-500 dark:text-slate-400">
              Aggiornato in tempo reale con le spunte di oggi
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="habFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#7C3AED" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#7C3AED" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="enFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#38BDF8" stopOpacity={0.25} />
                    <stop offset="95%" stopColor="#38BDF8" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#121622',
                    borderColor: '#334155',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="habitScore"
                  name="Disciplina %"
                  stroke="#7C3AED"
                  strokeWidth={2}
                  fill="url(#habFill)"
                />
                <Area
                  type="monotone"
                  dataKey="energy"
                  name="Energia %"
                  stroke="#38BDF8"
                  strokeWidth={2}
                  fill="url(#enFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-4">
          <div>
            <h2 className="font-display text-base font-semibold">
              Ore di Sonno & Punteggio Umore (1–5)
            </h2>
            <p className="text-xs text-zinc-500 dark:text-slate-400">
              Monitoraggio recupero notturno e tono emotivo
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.15)" />
                <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <YAxis domain={[0, 10]} tick={{ fill: '#94A3B8', fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#121622',
                    borderColor: '#334155',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: '#F1F5F9',
                  }}
                />
                <Bar dataKey="sleepHours" name="Sonno (h)" fill="#6366F1" radius={[6, 6, 0, 0]} />
                <Bar dataKey="moodScore" name="Umore (1-5)" fill="#F43F5E" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Mini Finance & No-Spend Section */}
      <section className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Wallet className="w-5 h-5 text-emerald-500" />
            <div>
              <h2 className="font-display text-lg font-semibold">Finanze Essenziali & No-Spend</h2>
              <p className="text-xs text-zinc-500 dark:text-slate-400">
                Controllo spese rapide e conteggio giornate a spesa zero
              </p>
            </div>
          </div>

          <button
            onClick={toggleTodayNoSpend}
            className={`inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
              isTodayNoSpend
                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                : 'border-zinc-200 dark:border-slate-700 hover:bg-zinc-100 dark:hover:bg-slate-800'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>
              {isTodayNoSpend ? 'Oggi è No-Spend Day' : 'Segna oggi come No-Spend'}
            </span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-zinc-50 dark:bg-slate-900/60 border border-zinc-200/70 dark:border-slate-800">
            <div className="text-xs text-zinc-500 dark:text-slate-400">Spese registrate</div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums">
              {totalSpent.toFixed(2)} €
            </div>
            <div className="mt-2 h-1.5 rounded-full bg-zinc-200 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-emerald-500 rounded-full"
                style={{ width: `${budgetPct}%` }}
              />
            </div>
            <div className="mt-1 text-[11px] text-zinc-500 dark:text-slate-400 tabular-nums">
              {budgetPct}% del budget mensile ({state.finance.monthlyBudget} €)
            </div>
          </div>

          <div className="p-4 rounded-xl bg-zinc-50 dark:bg-slate-900/60 border border-zinc-200/70 dark:border-slate-800">
            <div className="text-xs text-zinc-500 dark:text-slate-400">Giorni No-Spend</div>
            <div className="mt-1 font-display text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
              {state.finance.noSpendDates.length}
            </div>
            <div className="mt-1 text-[11px] text-zinc-500 dark:text-slate-400">
              Giornate senza acquisti superflui questo mese
            </div>
          </div>

          <form
            onSubmit={addFinanceEntry}
            className="p-4 rounded-xl bg-zinc-50 dark:bg-slate-900/60 border border-zinc-200/70 dark:border-slate-800 space-y-2"
          >
            <div className="text-xs font-semibold">Registra movimento rapido</div>
            <input
              type="text"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Descrizione..."
              className="w-full px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-[#121622] border border-zinc-200 dark:border-slate-700 outline-none"
              required
            />
            <div className="flex items-center gap-2">
              <input
                type="number"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="€"
                className="w-20 px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-[#121622] border border-zinc-200 dark:border-slate-700 outline-none"
                required
              />
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as 'spesa' | 'entrata')}
                className="flex-1 px-2 py-1.5 text-xs rounded-lg bg-white dark:bg-[#121622] border border-zinc-200 dark:border-slate-700"
              >
                <option value="spesa">Spesa</option>
                <option value="entrata">Entrata</option>
              </select>
              <button
                type="submit"
                className="p-1.5 rounded-lg bg-violet-600 dark:bg-indigo-500 text-white cursor-pointer"
                aria-label="Aggiungi movimento"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </form>
        </div>

        <div className="divide-y divide-zinc-100 dark:divide-slate-800/80">
          {state.finance.entries.slice(0, 6).map((entry) => (
            <div key={entry.id} className="py-2.5 flex items-center justify-between text-xs">
              <div>
                <div className="font-medium text-zinc-900 dark:text-slate-100">
                  {entry.description}
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-slate-400">
                  {entry.category} · {entry.date}
                </div>
              </div>
              <span
                className={`font-mono font-semibold tabular-nums ${
                  entry.kind === 'entrata'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-zinc-900 dark:text-slate-100'
                }`}
              >
                {entry.kind === 'entrata' ? '+' : '-'}
                {entry.amount.toFixed(2)} €
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
