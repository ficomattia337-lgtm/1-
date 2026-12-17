import React, { useMemo, useState } from 'react';
import {
  Flame,
  Plus,
  RotateCcw,
  Trash2,
  Check,
  ShieldCheck,
  TrendingUp,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { AppState, Habit } from '../types/os';
import { formatISODate, getLastNDates, getMonthDates } from '../data/mockData';
import {
  computeDailyDisciplineScore,
  computeDaysBetween,
  computeHabitStreak,
  computeWeeklyDisciplineScore,
} from '../utils/metrics';

interface DisciplineViewProps {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
}

export const DisciplineView: React.FC<DisciplineViewProps> = ({ state, onUpdateState }) => {
  const now = new Date();
  const [matrixMode, setMatrixMode] = useState<'month' | 'week'>('month');
  const [selectedYear, setSelectedYear] = useState(now.getFullYear());
  const [selectedMonth, setSelectedMonth] = useState(now.getMonth()); // 0 - 11

  const [newHabitName, setNewHabitName] = useState('');
  const [newHabitCat, setNewHabitCat] = useState<Habit['category']>('Focus');
  const [newHabitEssential, setNewHabitEssential] = useState(true);
  const [addingHabit, setAddingHabit] = useState(false);

  const [addingDaysWithout, setAddingDaysWithout] = useState(false);
  const [newDwTitle, setNewDwTitle] = useState('');
  const [newDwSub, setNewDwSub] = useState('');

  const todayIso = formatISODate(now);
  const daysToShow = useMemo(
    () =>
      matrixMode === 'week'
        ? getLastNDates(7)
        : getMonthDates(selectedYear, selectedMonth),
    [matrixMode, selectedYear, selectedMonth]
  );

  const monthLabel = useMemo(
    () =>
      new Intl.DateTimeFormat('it-IT', {
        month: 'long',
        year: 'numeric',
      }).format(new Date(selectedYear, selectedMonth, 1)),
    [selectedYear, selectedMonth]
  );

  const goPrevMonth = () => {
    if (selectedMonth === 0) {
      setSelectedMonth(11);
      setSelectedYear((y) => y - 1);
    } else {
      setSelectedMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (selectedMonth === 11) {
      setSelectedMonth(0);
      setSelectedYear((y) => y + 1);
    } else {
      setSelectedMonth((m) => m + 1);
    }
  };

  const dailyScore = computeDailyDisciplineScore(state, todayIso);
  const weeklyScore = computeWeeklyDisciplineScore(state);

  const toggleCell = (habitId: string, dateIso: string) => {
    onUpdateState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) =>
        h.id === habitId
          ? {
              ...h,
              completions: {
                ...h.completions,
                [dateIso]: !h.completions[dateIso],
              },
            }
          : h
      ),
    }));
  };

  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabitName.trim()) return;
    const habit: Habit = {
      id: `hab-${Date.now()}`,
      name: newHabitName.trim(),
      category: newHabitCat,
      targetPerWeek: 6,
      minimumDayEssential: newHabitEssential,
      completions: {},
    };
    onUpdateState((prev) => ({
      ...prev,
      habits: [...prev.habits, habit],
    }));
    setNewHabitName('');
    setAddingHabit(false);
  };

  const removeHabit = (habitId: string) => {
    onUpdateState((prev) => ({
      ...prev,
      habits: prev.habits.filter((h) => h.id !== habitId),
    }));
  };

  const resetDaysWithout = (dwId: string) => {
    onUpdateState((prev) => ({
      ...prev,
      daysWithout: prev.daysWithout.map((dw) => {
        if (dw.id !== dwId) return dw;
        const currentDays = computeDaysBetween(dw.startDate);
        return {
          ...dw,
          bestStreak: Math.max(dw.bestStreak, currentDays),
          startDate: todayIso,
        };
      }),
    }));
  };

  const handleAddDaysWithout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDwTitle.trim()) return;
    onUpdateState((prev) => ({
      ...prev,
      daysWithout: [
        ...prev.daysWithout,
        {
          id: `dw-${Date.now()}`,
          title: newDwTitle.trim(),
          subtitle: newDwSub.trim() || 'Impegno personale attivo',
          startDate: todayIso,
          bestStreak: 0,
        },
      ],
    }));
    setNewDwTitle('');
    setNewDwSub('');
    setAddingDaysWithout(false);
  };

  return (
    <div className="space-y-6">
      {/* 1% Better Banner */}
      <section className="rounded-2xl p-5 md:p-6 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="md:col-span-2 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-violet-600 dark:text-indigo-400">
              <TrendingUp className="w-4 h-4" />
              <span>Metodo Atomic Habits · 1,01³⁶⁵ = 37,78×</span>
            </div>
            <h1 className="font-display text-2xl font-bold">
              Cuore 1% Better & Tabella di Disciplina
            </h1>
            <p className="text-sm text-zinc-600 dark:text-slate-300 leading-relaxed">
              Naviga mese per mese per spuntare le tue abitudini giorno dopo giorno e monitorare costanza reale, completamento mensile e streak.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-slate-900/70 border border-zinc-200/70 dark:border-slate-800">
              <div className="text-xs text-zinc-500 dark:text-slate-400">Aderenza Oggi</div>
              <div className="mt-1 font-display text-2xl font-bold tabular-nums text-violet-600 dark:text-indigo-400">
                {dailyScore}%
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-slate-900/70 border border-zinc-200/70 dark:border-slate-800">
              <div className="text-xs text-zinc-500 dark:text-slate-400">Media 7 Giorni</div>
              <div className="mt-1 font-display text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {weeklyScore}%
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Month-by-Month Habit Matrix */}
      <section className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold">
              Matrice di Disciplina {matrixMode === 'month' ? `· ${monthLabel}` : '· Ultimi 7 Giorni'}
            </h2>
            <p className="text-xs text-zinc-500 dark:text-slate-400">
              Tocca qualsiasi giorno del mese per registrare o modificare il completamento
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {matrixMode === 'month' && (
              <div className="flex items-center gap-1 rounded-xl border border-zinc-200 dark:border-slate-700 p-1 bg-zinc-50 dark:bg-slate-900/50">
                <button
                  onClick={goPrevMonth}
                  aria-label="Mese precedente"
                  className="p-1.5 rounded-lg hover:bg-zinc-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="px-2 text-xs font-semibold capitalize min-w-[118px] text-center">
                  {monthLabel}
                </span>
                <button
                  onClick={goNextMonth}
                  aria-label="Mese successivo"
                  className="p-1.5 rounded-lg hover:bg-zinc-200 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="flex items-center p-1 rounded-xl bg-zinc-100 dark:bg-slate-800/80">
              <button
                onClick={() => setMatrixMode('month')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  matrixMode === 'month'
                    ? 'bg-white dark:bg-[#121622] text-zinc-900 dark:text-white shadow-sm'
                    : 'text-zinc-500 dark:text-slate-400'
                }`}
              >
                Mese
              </button>
              <button
                onClick={() => setMatrixMode('week')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  matrixMode === 'week'
                    ? 'bg-white dark:bg-[#121622] text-zinc-900 dark:text-white shadow-sm'
                    : 'text-zinc-500 dark:text-slate-400'
                }`}
              >
                7 Giorni
              </button>
            </div>

            <button
              onClick={() => setAddingHabit((v) => !v)}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-violet-600 dark:bg-indigo-500 text-white hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nuova abitudine</span>
            </button>
          </div>
        </div>

        {addingHabit && (
          <form
            onSubmit={handleAddHabit}
            className="p-4 rounded-xl bg-zinc-50 dark:bg-slate-900/60 border border-zinc-200 dark:border-slate-800 flex flex-col sm:flex-row gap-3 items-start sm:items-center"
          >
            <input
              type="text"
              value={newHabitName}
              onChange={(e) => setNewHabitName(e.target.value)}
              placeholder="Es. Meditazione 10 minuti al risveglio"
              className="flex-1 w-full px-3 py-2 text-sm rounded-xl bg-white dark:bg-[#121622] border border-zinc-200 dark:border-slate-700 outline-none"
              required
            />
            <select
              value={newHabitCat}
              onChange={(e) => setNewHabitCat(e.target.value as Habit['category'])}
              className="px-3 py-2 text-xs rounded-xl bg-white dark:bg-[#121622] border border-zinc-200 dark:border-slate-700"
            >
              <option value="Focus">Focus</option>
              <option value="Corpo">Corpo</option>
              <option value="Mente">Mente</option>
              <option value="Sera">Sera</option>
            </select>
            <label className="flex items-center gap-2 text-xs text-zinc-600 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={newHabitEssential}
                onChange={(e) => setNewHabitEssential(e.target.checked)}
                className="rounded"
              />
              <span>Essenziale in Minimum Day</span>
            </label>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white cursor-pointer"
            >
              Aggiungi
            </button>
          </form>
        )}

        {state.habits.length === 0 ? (
          <div className="p-8 text-center rounded-xl border border-dashed border-zinc-200 dark:border-slate-800 space-y-2">
            <p className="text-sm font-medium text-zinc-700 dark:text-slate-200">
              Nessuna abitudine nella matrice.
            </p>
            <p className="text-xs text-zinc-500 dark:text-slate-400">
              Usa il pulsante &ldquo;Nuova abitudine&rdquo; per aggiungere la prima abitudine quotidiana.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-zinc-200/80 dark:border-slate-800 text-[11px] font-medium text-zinc-500 dark:text-slate-400">
                  <th className="py-2.5 pr-4 min-w-[190px] sticky left-0 bg-white/95 dark:bg-[#121622]/95 z-10">
                    Abitudine
                  </th>
                  {daysToShow.map((d) => {
                    const dt = new Date(`${d}T12:00:00`);
                    const dayNum = dt.getDate();
                    const weekday = new Intl.DateTimeFormat('it-IT', { weekday: 'narrow' }).format(dt);
                    const isToday = d === todayIso;
                    return (
                      <th key={d} className="py-2 px-0.5 text-center font-mono tabular-nums">
                        <div
                          className={`text-[10px] ${
                            isToday ? 'text-violet-600 dark:text-indigo-400 font-bold' : ''
                          }`}
                        >
                          {matrixMode === 'week' ? `${weekday} ${dayNum}` : dayNum}
                        </div>
                      </th>
                    );
                  })}
                  <th className="py-2.5 pl-3 text-right whitespace-nowrap">Mese</th>
                  <th className="py-2.5 pl-3 text-right whitespace-nowrap">Streak</th>
                  <th className="py-2.5 pl-2"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-slate-800/70">
                {state.habits.map((habit) => {
                  const doneCount = daysToShow.filter((d) => habit.completions[d]).length;
                  const pct = Math.round((doneCount / daysToShow.length) * 100);
                  const streak = computeHabitStreak(habit);

                  return (
                    <tr
                      key={habit.id}
                      className="hover:bg-zinc-50/70 dark:hover:bg-slate-800/20 transition-colors"
                    >
                      <td className="py-3 pr-4 sticky left-0 bg-white/95 dark:bg-[#121622]/95 z-10">
                        <div className="text-sm font-medium text-zinc-900 dark:text-slate-100">
                          {habit.name}
                        </div>
                        <div className="text-[11px] text-zinc-500 dark:text-slate-400">
                          {habit.category}
                          {habit.minimumDayEssential ? ' · Essenziale' : ''}
                        </div>
                      </td>

                      {daysToShow.map((d) => {
                        const checked = Boolean(habit.completions[d]);
                        return (
                          <td key={d} className="py-2 px-0.5 text-center">
                            <button
                              onClick={() => toggleCell(habit.id, d)}
                              aria-label={`${habit.name} - ${d}`}
                              className={`inline-flex items-center justify-center rounded-md transition-all cursor-pointer ${
                                matrixMode === 'week' ? 'w-8 h-8' : 'w-6 h-6'
                              } ${
                                checked
                                  ? 'bg-violet-600 dark:bg-indigo-500 text-white'
                                  : 'bg-zinc-100 dark:bg-slate-800/80 text-transparent hover:bg-zinc-200 dark:hover:bg-slate-700'
                              }`}
                            >
                              <Check className={matrixMode === 'week' ? 'w-4 h-4' : 'w-3 h-3'} />
                            </button>
                          </td>
                        );
                      })}

                      <td className="py-3 pl-3 text-right font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
                        <span>{doneCount}/{daysToShow.length}</span>
                        <span className="ml-1.5 text-zinc-400 dark:text-slate-500">({pct}%)</span>
                      </td>
                      <td className="py-3 pl-3 text-right">
                        <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold tabular-nums text-amber-600 dark:text-amber-400">
                          <Flame className="w-3.5 h-3.5" />
                          {streak}g
                        </span>
                      </td>
                      <td className="py-3 pl-2 text-right">
                        <button
                          onClick={() => removeHabit(habit.id)}
                          aria-label={`Elimina ${habit.name}`}
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Days Without Counters */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold">Contatori &ldquo;Days Without&rdquo;</h2>
            <p className="text-xs text-zinc-500 dark:text-slate-400">
              Giorni consecutivi senza abitudini che drenano energia o focus
            </p>
          </div>
          <button
            onClick={() => setAddingDaysWithout((v) => !v)}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium bg-zinc-100 dark:bg-slate-800 hover:bg-zinc-200 dark:hover:bg-slate-700 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nuovo contatore</span>
          </button>
        </div>

        {addingDaysWithout && (
          <form
            onSubmit={handleAddDaysWithout}
            className="p-4 rounded-2xl bg-white/85 dark:bg-[#121622] border border-zinc-200 dark:border-slate-800 flex flex-col sm:flex-row gap-3"
          >
            <input
              type="text"
              value={newDwTitle}
              onChange={(e) => setNewDwTitle(e.target.value)}
              placeholder="Es. Zero caffè dopo le 14:00"
              className="flex-1 px-3 py-2 text-sm rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 outline-none"
              required
            />
            <input
              type="text"
              value={newDwSub}
              onChange={(e) => setNewDwSub(e.target.value)}
              placeholder="Regola o nota breve..."
              className="flex-1 px-3 py-2 text-sm rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-violet-600 dark:bg-indigo-500 text-white cursor-pointer"
            >
              Attiva
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {state.daysWithout.map((dw) => {
            const days = computeDaysBetween(dw.startDate);
            const record = Math.max(dw.bestStreak, days);
            return (
              <div
                key={dw.id}
                className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      <ShieldCheck className="w-4 h-4" />
                      Serie pulita
                    </span>
                    <span className="text-xs font-mono tabular-nums text-zinc-400 dark:text-slate-500">
                      Record: {record}g
                    </span>
                  </div>
                  <h3 className="mt-2 font-display text-base font-semibold">{dw.title}</h3>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-slate-400">{dw.subtitle}</p>
                </div>

                <div className="flex items-end justify-between pt-2 border-t border-zinc-100 dark:border-slate-800">
                  <div>
                    <span className="font-display text-3xl font-bold tabular-nums">{days}</span>
                    <span className="ml-1.5 text-xs text-zinc-500 dark:text-slate-400">giorni</span>
                  </div>
                  <button
                    onClick={() => resetDaysWithout(dw.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-zinc-500 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    title="Segna interruzione oggi e riparti da zero"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Azzera</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
