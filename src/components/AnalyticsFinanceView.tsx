import React, { useMemo, useState } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  BarChart3,
  Wallet,
  ShieldCheck,
  Plus,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  PiggyBank,
  Edit3,
  Trash2,
  Check,
  X,
} from 'lucide-react';
import { AppState, FinanceEntry, MoodLevel } from '../types/os';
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

const INCOME_CATEGORIES = ['Stipendio', 'Extra', 'Rimborso', 'Investimenti', 'Regalo'];
const EXPENSE_CATEGORIES = ['Cibo', 'Sport', 'Shopping', 'Abbonamenti', 'Risparmio', 'Casa', 'Trasporti', 'Altro'];

const DONUT_COLORS = [
  '#F43F5E',
  '#8B5CF6',
  '#0EA5E9',
  '#F59E0B',
  '#10B981',
  '#EC4899',
  '#6366F1',
  '#14B8A6',
];

function formatEuro(val: number): string {
  return new Intl.NumberFormat('it-IT', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(val);
}

export const AnalyticsFinanceView: React.FC<AnalyticsFinanceViewProps> = ({
  state,
  onUpdateState,
}) => {
  const todayIso = formatISODate(new Date());
  const currentMonthPrefix = todayIso.slice(0, 7);

  // View tab switcher
  const [activeTab, setActiveTab] = useState<'all' | 'finance' | 'analytics'>('all');
  const [range, setRange] = useState<'7d' | '14d'>('7d');

  // Transaction form state (handles both Add & Edit)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [kind, setKind] = useState<'spesa' | 'entrata'>('spesa');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('Cibo');
  const [desc, setDesc] = useState('');
  const [txDate, setTxDate] = useState(todayIso);
  const [txFilter, setTxFilter] = useState<'all' | 'entrata' | 'spesa'>('all');

  // Balance & Budget inline settings
  const [editingBalanceConfig, setEditingBalanceConfig] = useState(false);
  const [initialBalanceDraft, setInitialBalanceDraft] = useState(
    String(state.finance.initialBalance ?? 0)
  );
  const [monthlyBudgetDraft, setMonthlyBudgetDraft] = useState(
    String(state.finance.monthlyBudget ?? 1650)
  );

  // Keep category aligned when switching kind during creation
  const handleKindChange = (nextKind: 'spesa' | 'entrata') => {
    setKind(nextKind);
    if (nextKind === 'entrata' && !INCOME_CATEGORIES.includes(category)) {
      setCategory('Stipendio');
    } else if (nextKind === 'spesa' && !EXPENSE_CATEGORIES.includes(category)) {
      setCategory('Cibo');
    }
  };

  // All-time real balance computation
  const { totalIncomeAll, totalExpenseAll, totalAvailableBalance } = useMemo(() => {
    let inc = 0;
    let exp = 0;
    for (const entry of state.finance.entries) {
      if (entry.kind === 'entrata') inc += entry.amount;
      else exp += entry.amount;
    }
    const base = Number(state.finance.initialBalance) || 0;
    return {
      totalIncomeAll: inc,
      totalExpenseAll: exp,
      totalAvailableBalance: base + inc - exp,
    };
  }, [state.finance.entries, state.finance.initialBalance]);

  // Current month KPIs
  const {
    monthIncome,
    monthExpenses,
    monthNet,
    savingsRatePct,
    monthIncomeCount,
    monthExpenseCount,
  } = useMemo(() => {
    let mInc = 0;
    let mExp = 0;
    let incCnt = 0;
    let expCnt = 0;
    for (const entry of state.finance.entries) {
      if (!entry.date.startsWith(currentMonthPrefix)) continue;
      if (entry.kind === 'entrata') {
        mInc += entry.amount;
        incCnt++;
      } else {
        mExp += entry.amount;
        expCnt++;
      }
    }
    const net = mInc - mExp;
    const rate = mInc > 0 ? Math.max(-100, Math.min(100, Math.round((net / mInc) * 100))) : 0;
    return {
      monthIncome: mInc,
      monthExpenses: mExp,
      monthNet: net,
      savingsRatePct: rate,
      monthIncomeCount: incCnt,
      monthExpenseCount: expCnt,
    };
  }, [state.finance.entries, currentMonthPrefix]);

  const budgetPct = Math.min(
    100,
    Math.round((monthExpenses / Math.max(1, state.finance.monthlyBudget)) * 100)
  );

  // Monthly Entrate vs Spese Bar Chart Data (last 4 months + any month in entries)
  const monthlyFinanceChart = useMemo(() => {
    const now = new Date();
    const map = new Map<string, { monthKey: string; label: string; entrate: number; spese: number }>();

    for (let i = 3; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = new Intl.DateTimeFormat('it-IT', { month: 'short' }).format(d);
      map.set(key, {
        monthKey: key,
        label: label.charAt(0).toUpperCase() + label.slice(1),
        entrate: 0,
        spese: 0,
      });
    }

    for (const entry of state.finance.entries) {
      const key = entry.date.slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(key)) continue;
      if (!map.has(key)) {
        const [y, m] = key.split('-').map(Number);
        const dt = new Date(y, m - 1, 1);
        const label = new Intl.DateTimeFormat('it-IT', { month: 'short', year: '2-digit' }).format(dt);
        map.set(key, {
          monthKey: key,
          label: label.charAt(0).toUpperCase() + label.slice(1),
          entrate: 0,
          spese: 0,
        });
      }
      const bucket = map.get(key)!;
      if (entry.kind === 'entrata') {
        bucket.entrate = Number((bucket.entrate + entry.amount).toFixed(2));
      } else {
        bucket.spese = Number((bucket.spese + entry.amount).toFixed(2));
      }
    }

    return Array.from(map.values()).sort((a, b) => a.monthKey.localeCompare(b.monthKey));
  }, [state.finance.entries]);

  // Expense Breakdown Donut Data
  const expenseCategoryData = useMemo(() => {
    const totals = new Map<string, number>();
    let grandTotal = 0;

    for (const entry of state.finance.entries) {
      if (entry.kind !== 'spesa') continue;
      const catName = entry.category || 'Altro';
      totals.set(catName, (totals.get(catName) || 0) + entry.amount);
      grandTotal += entry.amount;
    }

    return Array.from(totals.entries())
      .map(([name, value], idx) => ({
        name,
        value: Number(value.toFixed(2)),
        pct: grandTotal > 0 ? Math.round((value / grandTotal) * 100) : 0,
        color: DONUT_COLORS[idx % DONUT_COLORS.length],
      }))
      .sort((a, b) => b.value - a.value);
  }, [state.finance.entries]);

  // Sorted chronological transactions (newest date first)
  const sortedEntries = useMemo(() => {
    const list =
      txFilter === 'all'
        ? state.finance.entries
        : state.finance.entries.filter((e) => e.kind === txFilter);
    return [...list].sort((a, b) => b.date.localeCompare(a.date));
  }, [state.finance.entries, txFilter]);

  // Analytics chart data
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

  const resetForm = () => {
    setEditingId(null);
    setDesc('');
    setAmount('');
    setTxDate(todayIso);
    setKind('spesa');
    setCategory('Cibo');
  };

  const handleSaveEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(amount.replace(',', '.'));
    if (isNaN(numeric) || numeric <= 0) return;

    const cleanDesc =
      desc.trim() || (kind === 'entrata' ? `${category} (+)`: `${category} (-)`);
    const cleanDate = txDate || todayIso;

    if (editingId) {
      onUpdateState((prev) => ({
        ...prev,
        finance: {
          ...prev.finance,
          entries: prev.finance.entries.map((item) =>
            item.id === editingId
              ? {
                  ...item,
                  date: cleanDate,
                  description: cleanDesc,
                  amount: Number(numeric.toFixed(2)),
                  category,
                  kind,
                }
              : item
          ),
        },
      }));
    } else {
      const newEntry: FinanceEntry = {
        id: `fin-${Date.now()}`,
        date: cleanDate,
        description: cleanDesc,
        amount: Number(numeric.toFixed(2)),
        category,
        kind,
      };
      onUpdateState((prev) => ({
        ...prev,
        finance: {
          ...prev.finance,
          entries: [newEntry, ...prev.finance.entries],
        },
      }));
    }

    resetForm();
  };

  const startEditEntry = (entry: FinanceEntry) => {
    setEditingId(entry.id);
    setKind(entry.kind);
    setAmount(String(entry.amount));
    setCategory(entry.category);
    setDesc(entry.description);
    setTxDate(entry.date);
  };

  const deleteEntry = (id: string) => {
    if (editingId === id) resetForm();
    onUpdateState((prev) => ({
      ...prev,
      finance: {
        ...prev.finance,
        entries: prev.finance.entries.filter((e) => e.id !== id),
      },
    }));
  };

  const saveBalanceConfig = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedInitial = parseFloat(initialBalanceDraft.replace(',', '.'));
    const parsedBudget = parseFloat(monthlyBudgetDraft.replace(',', '.'));
    onUpdateState((prev) => ({
      ...prev,
      finance: {
        ...prev.finance,
        initialBalance: isNaN(parsedInitial) ? prev.finance.initialBalance : parsedInitial,
        monthlyBudget:
          !isNaN(parsedBudget) && parsedBudget > 0 ? parsedBudget : prev.finance.monthlyBudget,
      },
    }));
    setEditingBalanceConfig(false);
  };

  const availableCategories = useMemo(() => {
    const base = kind === 'entrata' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    return base.includes(category) ? base : [category, ...base];
  }, [kind, category]);

  const monthTitleLabel = new Intl.DateTimeFormat('it-IT', {
    month: 'long',
    year: 'numeric',
  }).format(new Date());

  return (
    <div className="space-y-6">
      {/* Top Section Header & Tab Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500/20 to-violet-500/20 border border-white/50 dark:border-white/10 flex items-center justify-center">
            <Wallet className="w-5 h-5 text-emerald-500" />
          </div>
          <div>
            <h1 className="font-display text-xl md:text-2xl font-bold tracking-tight">
              Finanze Personali & Analytics
            </h1>
            <p className="text-xs text-zinc-500 dark:text-slate-400">
              Saldo in tempo reale, gestione entrate/spese e andamento disciplina
            </p>
          </div>
        </div>

        <div className="flex items-center p-1 rounded-2xl glass-subtle self-start">
          {[
            { id: 'all' as const, label: 'Tutto' },
            { id: 'finance' as const, label: 'Soldi' },
            { id: 'analytics' as const, label: 'Analytics' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                activeTab === tab.id
                  ? 'bg-white dark:bg-slate-800 text-zinc-900 dark:text-white shadow-sm'
                  : 'text-zinc-500 dark:text-slate-400 hover:text-zinc-800 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* FINANCE DASHBOARD */}
      {(activeTab === 'all' || activeTab === 'finance') && (
        <div className="space-y-6">
          {/* Hero Balance Card + No-Spend Action */}
          <section className="glass-card rounded-3xl p-6 md:p-7 relative overflow-hidden">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-zinc-500 dark:text-slate-400">
                  <span>Saldo Totale / Disponibile</span>
                  <button
                    type="button"
                    onClick={() => {
                      setInitialBalanceDraft(String(state.finance.initialBalance ?? 0));
                      setMonthlyBudgetDraft(String(state.finance.monthlyBudget ?? 1650));
                      setEditingBalanceConfig((v) => !v);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-zinc-500/10 hover:bg-zinc-500/20 text-[11px] font-medium text-zinc-700 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Regola saldo iniziale / budget</span>
                  </button>
                </div>

                <div
                  className={`font-display text-4xl md:text-5xl font-bold tracking-tight tabular-nums ${
                    totalAvailableBalance >= 0
                      ? 'text-zinc-900 dark:text-white'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {formatEuro(totalAvailableBalance)} €
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-slate-400 tabular-nums">
                  <span>
                    Base iniziale: <strong>{formatEuro(state.finance.initialBalance ?? 0)} €</strong>
                  </span>
                  <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                    +{formatEuro(totalIncomeAll)} € entrate totali
                  </span>
                  <span className="text-rose-600 dark:text-rose-400 font-medium">
                    -{formatEuro(totalExpenseAll)} € spese totali
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={toggleTodayNoSpend}
                  className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-2xl text-xs font-semibold border transition-all cursor-pointer ${
                    isTodayNoSpend
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                      : 'glass-subtle hover:bg-white/60 dark:hover:bg-slate-800/70'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {isTodayNoSpend ? 'Oggi è No-Spend Day' : 'Segna oggi No-Spend'} ({state.finance.noSpendDates.length}g)
                  </span>
                </button>
              </div>
            </div>

            {editingBalanceConfig && (
              <form
                onSubmit={saveBalanceConfig}
                className="mt-5 pt-5 border-t border-zinc-200/60 dark:border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-3 items-end"
              >
                <label className="block space-y-1 text-xs">
                  <span className="font-medium text-zinc-600 dark:text-slate-300">
                    Saldo iniziale di partenza (€)
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    value={initialBalanceDraft}
                    onChange={(e) => setInitialBalanceDraft(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl glass-input text-sm font-mono tabular-nums outline-none"
                  />
                </label>
                <label className="block space-y-1 text-xs">
                  <span className="font-medium text-zinc-600 dark:text-slate-300">
                    Budget massimo spese mensili (€)
                  </span>
                  <input
                    type="number"
                    step="10"
                    min="1"
                    value={monthlyBudgetDraft}
                    onChange={(e) => setMonthlyBudgetDraft(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl glass-input text-sm font-mono tabular-nums outline-none"
                  />
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="submit"
                    className="flex-1 min-h-[38px] px-4 py-2 rounded-xl bg-violet-600 dark:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Salva</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingBalanceConfig(false)}
                    className="min-h-[38px] px-3 py-2 rounded-xl border border-zinc-300/60 dark:border-white/10 text-xs cursor-pointer"
                  >
                    Annulla
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* 4 Separate Finance KPI Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* 1. Entrate del mese */}
            <div className="glass-card rounded-3xl p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-500 dark:text-slate-400">
                  Entrate del mese
                </span>
                <span className="w-8 h-8 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
                  <ArrowUpRight className="w-4 h-4" />
                </span>
              </div>
              <div className="font-display text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                +{formatEuro(monthIncome)} €
              </div>
              <div className="text-[11px] text-zinc-500 dark:text-slate-400 capitalize">
                {monthIncomeCount} movimenti in {monthTitleLabel}
              </div>
            </div>

            {/* 2. Uscite / Spese del mese */}
            <div className="glass-card rounded-3xl p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-500 dark:text-slate-400">
                  Spese del mese
                </span>
                <span className="w-8 h-8 rounded-xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center">
                  <ArrowDownRight className="w-4 h-4" />
                </span>
              </div>
              <div className="font-display text-2xl font-bold tabular-nums text-rose-600 dark:text-rose-400">
                -{formatEuro(monthExpenses)} €
              </div>
              <div className="space-y-1">
                <div className="h-1.5 rounded-full bg-zinc-200/70 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      budgetPct >= 90 ? 'bg-rose-500' : 'bg-amber-500'
                    }`}
                    style={{ width: `${budgetPct}%` }}
                  />
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-slate-400 tabular-nums">
                  {monthExpenseCount} spese · {budgetPct}% del budget ({state.finance.monthlyBudget} €)
                </div>
              </div>
            </div>

            {/* 3. Saldo netto del mese */}
            <div className="glass-card rounded-3xl p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-500 dark:text-slate-400">
                  Saldo netto mese
                </span>
                <span
                  className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                    monthNet >= 0
                      ? 'bg-sky-500/15 text-sky-600 dark:text-sky-400'
                      : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {monthNet >= 0 ? (
                    <TrendingUp className="w-4 h-4" />
                  ) : (
                    <TrendingDown className="w-4 h-4" />
                  )}
                </span>
              </div>
              <div
                className={`font-display text-2xl font-bold tabular-nums ${
                  monthNet >= 0
                    ? 'text-zinc-900 dark:text-white'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {monthNet >= 0 ? '+' : ''}
                {formatEuro(monthNet)} €
              </div>
              <div className="text-[11px] text-zinc-500 dark:text-slate-400">
                Differenza Entrate − Spese del mese
              </div>
            </div>

            {/* 4. Percentuale di risparmio + No-Spend */}
            <div className="glass-card rounded-3xl p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-500 dark:text-slate-400">
                  Tasso di risparmio
                </span>
                <span className="w-8 h-8 rounded-xl bg-violet-500/15 text-violet-600 dark:text-indigo-400 flex items-center justify-center">
                  <PiggyBank className="w-4 h-4" />
                </span>
              </div>
              <div className="font-display text-2xl font-bold tabular-nums text-violet-600 dark:text-indigo-400">
                {savingsRatePct}%
              </div>
              <div className="text-[11px] text-zinc-500 dark:text-slate-400 tabular-nums">
                {state.finance.noSpendDates.length} giorni No-Spend registrati
              </div>
            </div>
          </section>

          {/* Quick Add / Edit Transaction Form + Monthly Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Quick Form */}
            <section className="lg:col-span-5 glass-card rounded-3xl p-5 md:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-semibold">
                    {editingId ? 'Modifica Movimento' : 'Aggiungi Movimento'}
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-slate-400">
                    {editingId
                      ? 'Aggiorna importo, tipo o categoria: il saldo si ricalcola subito'
                      : 'Ogni entrata somma e ogni spesa sottrae dal saldo totale'}
                  </p>
                </div>
                {editingId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="p-2 rounded-xl border border-zinc-200 dark:border-white/10 text-zinc-500 hover:text-zinc-900 dark:hover:text-white cursor-pointer"
                    aria-label="Annulla modifica"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <form onSubmit={handleSaveEntry} className="space-y-3.5">
                {/* Entrata (+) vs Spesa (-) Segmented Toggle */}
                <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl glass-subtle">
                  <button
                    type="button"
                    onClick={() => handleKindChange('entrata')}
                    className={`min-h-[40px] rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      kind === 'entrata'
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'text-zinc-600 dark:text-slate-300 hover:bg-white/40 dark:hover:bg-white/5'
                    }`}
                  >
                    <ArrowUpRight className="w-4 h-4" />
                    <span>Entrata (+)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleKindChange('spesa')}
                    className={`min-h-[40px] rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      kind === 'spesa'
                        ? 'bg-rose-600 text-white shadow-sm'
                        : 'text-zinc-600 dark:text-slate-300 hover:bg-white/40 dark:hover:bg-white/5'
                    }`}
                  >
                    <ArrowDownRight className="w-4 h-4" />
                    <span>Spesa (-)</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block space-y-1 text-xs">
                    <span className="font-medium text-zinc-600 dark:text-slate-300">Importo (€)</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="0.00"
                      className="w-full px-3 py-2.5 text-sm font-mono tabular-nums rounded-xl glass-input outline-none"
                      required
                    />
                  </label>

                  <label className="block space-y-1 text-xs">
                    <span className="font-medium text-zinc-600 dark:text-slate-300">Data</span>
                    <input
                      type="date"
                      value={txDate}
                      onChange={(e) => setTxDate(e.target.value)}
                      className="w-full px-3 py-2.5 text-xs rounded-xl glass-input outline-none"
                      required
                    />
                  </label>
                </div>

                <label className="block space-y-1 text-xs">
                  <span className="font-medium text-zinc-600 dark:text-slate-300">Categoria</span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs rounded-xl glass-input outline-none"
                  >
                    {availableCategories.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="font-medium text-zinc-600 dark:text-slate-300">
                    Descrizione breve
                  </span>
                  <input
                    type="text"
                    value={desc}
                    onChange={(e) => setDesc(e.target.value)}
                    placeholder={
                      kind === 'entrata'
                        ? 'Es. Stipendio, rimborso o consulenza...'
                        : 'Es. Spesa supermercato, palestra...'
                    }
                    className="w-full px-3 py-2.5 text-xs rounded-xl glass-input outline-none"
                    required
                  />
                </label>

                <button
                  type="submit"
                  className={`w-full min-h-[44px] px-4 py-2.5 rounded-2xl text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-95 cursor-pointer shadow-md ${
                    kind === 'entrata'
                      ? 'bg-gradient-to-r from-emerald-600 to-teal-500'
                      : 'bg-gradient-to-r from-rose-600 to-pink-500'
                  }`}
                >
                  <Plus className="w-4 h-4" />
                  <span>
                    {editingId
                      ? 'Salva Modifiche'
                      : kind === 'entrata'
                      ? 'Aggiungi Entrata (+)'
                      : 'Aggiungi Spesa (-)'}
                  </span>
                </button>
              </form>
            </section>

            {/* Monthly Bar Chart (Entrate vs Spese) + Category Donut */}
            <div className="lg:col-span-7 grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Bar Chart: Entrate vs Spese */}
              <section className="glass-card rounded-3xl p-5 flex flex-col justify-between space-y-4">
                <div>
                  <h2 className="font-display text-base font-semibold">
                    Entrate vs Spese Mensili
                  </h2>
                  <p className="text-xs text-zinc-500 dark:text-slate-400">
                    Confronto flussi per mese
                  </p>
                </div>

                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyFinanceChart} barGap={6}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.16)" />
                      <XAxis dataKey="label" tick={{ fill: '#94A3B8', fontSize: 11 }} />
                      <YAxis tick={{ fill: '#94A3B8', fontSize: 11 }} width={42} />
                      <Tooltip
                        formatter={(value) => `${formatEuro(Number(value ?? 0))} €`}
                        contentStyle={{
                          backgroundColor: 'rgba(15, 23, 42, 0.92)',
                          borderColor: 'rgba(255,255,255,0.12)',
                          borderRadius: '14px',
                          fontSize: '12px',
                          color: '#F8FAFC',
                        }}
                      />
                      <Bar
                        dataKey="entrate"
                        name="Entrate"
                        fill="#10B981"
                        radius={[6, 6, 0, 0]}
                      />
                      <Bar
                        dataKey="spese"
                        name="Spese"
                        fill="#F43F5E"
                        radius={[6, 6, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="flex items-center justify-center gap-5 text-[11px] text-zinc-500 dark:text-slate-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                    Entrate
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                    Spese
                  </span>
                </div>
              </section>

              {/* Donut Chart: Spese per Categoria */}
              <section className="glass-card rounded-3xl p-5 flex flex-col justify-between space-y-4">
                <div>
                  <h2 className="font-display text-base font-semibold">Spese per Categoria</h2>
                  <p className="text-xs text-zinc-500 dark:text-slate-400">
                    Ripartizione uscite registrate
                  </p>
                </div>

                {expenseCategoryData.length === 0 ? (
                  <div className="h-56 flex items-center justify-center text-xs text-zinc-500 dark:text-slate-400 text-center px-4">
                    Nessuna spesa registrata. Aggiungi un movimento per vedere la suddivisione.
                  </div>
                ) : (
                  <>
                    <div className="h-44 w-full relative">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={expenseCategoryData}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="50%"
                            innerRadius={48}
                            outerRadius={74}
                            paddingAngle={3}
                            stroke="none"
                          >
                            {expenseCategoryData.map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip
                            formatter={(value) => `${formatEuro(Number(value ?? 0))} €`}
                            contentStyle={{
                              backgroundColor: 'rgba(15, 23, 42, 0.92)',
                              borderColor: 'rgba(255,255,255,0.12)',
                              borderRadius: '14px',
                              fontSize: '12px',
                              color: '#F8FAFC',
                            }}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-[10px] text-zinc-500 dark:text-slate-400">
                          Tot. Spese
                        </span>
                        <span className="font-mono text-xs font-bold tabular-nums">
                          {formatEuro(totalExpenseAll)} €
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5 max-h-28 overflow-y-auto pr-1">
                      {expenseCategoryData.map((item) => (
                        <div
                          key={item.name}
                          className="flex items-center justify-between text-xs tabular-nums"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: item.color }}
                            />
                            <span className="truncate text-zinc-700 dark:text-slate-200">
                              {item.name}
                            </span>
                          </span>
                          <span className="font-mono text-[11px] text-zinc-500 dark:text-slate-400 shrink-0">
                            {formatEuro(item.value)} € ({item.pct}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </section>
            </div>
          </div>

          {/* Chronological Transactions List */}
          <section className="glass-card rounded-3xl p-5 md:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold">Ultimi Movimenti</h2>
                <p className="text-xs text-zinc-500 dark:text-slate-400">
                  Elenco cronologico con modifica ed eliminazione istantanea
                </p>
              </div>

              <div className="flex items-center p-1 rounded-2xl glass-subtle self-start">
                {[
                  { id: 'all' as const, label: 'Tutti' },
                  { id: 'entrata' as const, label: 'Entrate (+)' },
                  { id: 'spesa' as const, label: 'Spese (-)' },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => setTxFilter(f.id)}
                    className={`px-3 py-1 rounded-xl text-xs font-medium transition-all cursor-pointer ${
                      txFilter === f.id
                        ? 'bg-white dark:bg-slate-800 text-zinc-900 dark:text-white shadow-sm'
                        : 'text-zinc-500 dark:text-slate-400'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {sortedEntries.length === 0 ? (
              <p className="text-xs text-zinc-500 dark:text-slate-400 py-8 text-center">
                Nessun movimento registrato per questo filtro. Usa il modulo sopra per aggiungere il primo movimento.
              </p>
            ) : (
              <div className="divide-y divide-zinc-200/60 dark:divide-white/[0.06]">
                {sortedEntries.map((entry) => {
                  const isIncome = entry.kind === 'entrata';
                  const formattedDate = new Intl.DateTimeFormat('it-IT', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  }).format(new Date(`${entry.date}T12:00:00`));

                  return (
                    <div
                      key={entry.id}
                      className="py-3 flex items-center justify-between gap-3 hover:bg-white/40 dark:hover:bg-white/[0.03] px-2.5 -mx-2.5 rounded-2xl transition-colors"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div
                          className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${
                            isIncome
                              ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                              : 'bg-rose-500/15 text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {isIncome ? (
                            <ArrowUpRight className="w-4 h-4" />
                          ) : (
                            <ArrowDownRight className="w-4 h-4" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-zinc-900 dark:text-slate-100 truncate">
                            {entry.description}
                          </div>
                          <div className="text-xs text-zinc-500 dark:text-slate-400 truncate">
                            {entry.category} · {formattedDate}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span
                          className={`font-mono text-sm font-bold tabular-nums ${
                            isIncome
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {isIncome ? '+' : '-'}
                          {formatEuro(entry.amount)} €
                        </span>

                        <button
                          onClick={() => startEditEntry(entry)}
                          aria-label={`Modifica ${entry.description}`}
                          className="p-2 rounded-xl text-zinc-400 hover:text-violet-600 dark:hover:text-indigo-400 hover:bg-violet-500/10 transition-colors cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => deleteEntry(entry.id)}
                          aria-label={`Elimina ${entry.description}`}
                          className="p-2 rounded-xl text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* LIFE ANALYTICS CHARTS */}
      {(activeTab === 'all' || activeTab === 'analytics') && (
        <div className="space-y-4 pt-2">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-violet-500" />
              <div>
                <h2 className="font-display text-lg font-bold">
                  Analytics Disciplina, Sonno & Energia
                </h2>
                <p className="text-xs text-zinc-500 dark:text-slate-400">
                  Correlazione tra costanza delle abitudini e recupero psicofisico
                </p>
              </div>
            </div>

            <div className="flex items-center p-1 rounded-2xl glass-subtle self-start">
              <button
                onClick={() => setRange('7d')}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-all ${
                  range === '7d'
                    ? 'bg-white dark:bg-slate-800 text-zinc-900 dark:text-white shadow-sm'
                    : 'text-zinc-500 dark:text-slate-400'
                }`}
              >
                Ultimi 7 Giorni
              </button>
              <button
                onClick={() => setRange('14d')}
                className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-all ${
                  range === '14d'
                    ? 'bg-white dark:bg-slate-800 text-zinc-900 dark:text-white shadow-sm'
                    : 'text-zinc-500 dark:text-slate-400'
                }`}
              >
                14 Giorni
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="glass-card rounded-3xl p-5 md:p-6 space-y-4">
              <div>
                <h3 className="font-display text-base font-semibold">
                  Andamento Disciplina (%) & Energia
                </h3>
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
                        backgroundColor: 'rgba(15, 23, 42, 0.92)',
                        borderColor: 'rgba(255,255,255,0.12)',
                        borderRadius: '14px',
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

            <section className="glass-card rounded-3xl p-5 md:p-6 space-y-4">
              <div>
                <h3 className="font-display text-base font-semibold">
                  Ore di Sonno & Punteggio Umore (1–5)
                </h3>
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
                        backgroundColor: 'rgba(15, 23, 42, 0.92)',
                        borderColor: 'rgba(255,255,255,0.12)',
                        borderRadius: '14px',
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
        </div>
      )}
    </div>
  );
};
