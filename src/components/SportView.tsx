import React, { useState } from 'react';
import {
  Dumbbell,
  Flame,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Timer,
  Check,
} from 'lucide-react';
import { AppState, SportExercise, SportWeeklyPlanItem } from '../types/os';

interface SportViewProps {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
}

const WORKOUT_TYPES: SportWeeklyPlanItem['type'][] = [
  'Palestra',
  'Corsa',
  'Stretching',
  'Corpo libero',
  'Riposo attivo',
];

const QUICK_WORKOUT_CARDS = [
  { id: 'qw-5', title: 'Mobilità & Colonna', min: 5, focus: 'Collo, spalle, bacino' },
  { id: 'qw-10', title: 'Core & Stabilità', min: 10, focus: 'Plank, hollow, glute bridge' },
  { id: 'qw-15', title: 'Circuito Corpo Libero', min: 15, focus: 'Squat, piegamenti, affondi' },
  { id: 'qw-20', title: 'Condizionamento Rapido', min: 20, focus: 'EMOM 20 minuti full body' },
];

export const SportView: React.FC<SportViewProps> = ({ state, onUpdateState }) => {
  const { sport } = state;

  const [exName, setExName] = useState('');
  const [exSets, setExSets] = useState('3 x 12');
  const [exLoad, setExLoad] = useState('Corpo libero');

  const completedPlanCount = sport.weeklyPlan.filter((p) => p.completed).length;

  const toggleWeeklyDay = (id: string) => {
    onUpdateState((prev) => {
      const target = prev.sport.weeklyPlan.find((p) => p.id === id);
      if (!target) return prev;
      const nextDone = !target.completed;
      const deltaMin = nextDone ? target.durationMin : -target.durationMin;
      return {
        ...prev,
        sport: {
          ...prev.sport,
          activeMinutesWeek: Math.max(0, prev.sport.activeMinutesWeek + deltaMin),
          sportStreakDays: nextDone
            ? prev.sport.sportStreakDays + 1
            : Math.max(0, prev.sport.sportStreakDays - 1),
          weeklyPlan: prev.sport.weeklyPlan.map((p) =>
            p.id === id ? { ...p, completed: nextDone } : p
          ),
        },
      };
    });
  };

  const updatePlanItem = (id: string, patch: Partial<SportWeeklyPlanItem>) => {
    onUpdateState((prev) => ({
      ...prev,
      sport: {
        ...prev.sport,
        weeklyPlan: prev.sport.weeklyPlan.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      },
    }));
  };

  const toggleExerciseDone = (id: string) => {
    onUpdateState((prev) => {
      const ex = prev.sport.exercises.find((e) => e.id === id);
      if (!ex) return prev;
      const nextDone = !ex.completedToday;
      return {
        ...prev,
        wellness: {
          ...prev.wellness,
          workoutMinutesToday: Math.max(
            0,
            prev.wellness.workoutMinutesToday + (nextDone ? 5 : -5)
          ),
        },
        sport: {
          ...prev.sport,
          activeMinutesWeek: Math.max(0, prev.sport.activeMinutesWeek + (nextDone ? 5 : -5)),
          exercises: prev.sport.exercises.map((item) =>
            item.id === id ? { ...item, completedToday: nextDone } : item
          ),
        },
      };
    });
  };

  const handleAddExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exName.trim()) return;
    const ex: SportExercise = {
      id: `ex-${Date.now()}`,
      name: exName.trim(),
      setsReps: exSets.trim() || '3 x 10',
      loadOrDuration: exLoad.trim() || 'Corpo libero',
      completedToday: false,
    };
    onUpdateState((prev) => ({
      ...prev,
      sport: {
        ...prev.sport,
        exercises: [...prev.sport.exercises, ex],
      },
    }));
    setExName('');
  };

  const logQuickWorkout = (min: number) => {
    onUpdateState((prev) => ({
      ...prev,
      wellness: {
        ...prev.wellness,
        workoutMinutesToday: prev.wellness.workoutMinutesToday + min,
      },
      sport: {
        ...prev.sport,
        activeMinutesWeek: prev.sport.activeMinutesWeek + min,
        sportStreakDays: Math.max(1, prev.sport.sportStreakDays),
      },
    }));
  };

  return (
    <div className="space-y-6">
      {/* Summary KPI Row */}
      <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80">
          <div className="text-xs text-zinc-500 dark:text-slate-400">Allenamenti Settimana</div>
          <div className="mt-1 font-display text-3xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {completedPlanCount}/{sport.weeklyPlan.length}
          </div>
          <div className="mt-1 text-xs text-zinc-500 dark:text-slate-400">
            sessioni pianificate completate
          </div>
        </div>

        <div className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80">
          <div className="text-xs text-zinc-500 dark:text-slate-400">Minuti Attivi (7g)</div>
          <div className="mt-1 font-display text-3xl font-bold tabular-nums">
            {sport.activeMinutesWeek} min
          </div>
          <div className="mt-1 text-xs text-zinc-500 dark:text-slate-400 tabular-nums">
            Oggi: {state.wellness.workoutMinutesToday} min registrati
          </div>
        </div>

        <div className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80">
          <div className="text-xs text-zinc-500 dark:text-slate-400">Streak Sportiva</div>
          <div className="mt-1 font-display text-3xl font-bold tabular-nums text-amber-500 flex items-center gap-2">
            <Flame className="w-6 h-6" />
            <span>{sport.sportStreakDays} giorni</span>
          </div>
          <div className="mt-1 text-xs text-zinc-500 dark:text-slate-400">
            continuità movimento
          </div>
        </div>
      </section>

      {/* Weekly Workout Planner + Quick Workout Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Weekly Planner */}
        <section className="lg:col-span-7 rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-4">
          <div className="flex items-center gap-2">
            <Dumbbell className="w-5 h-5 text-emerald-500" />
            <div>
              <h2 className="font-display text-lg font-semibold">Planner Settimanale Allenamenti</h2>
              <p className="text-xs text-zinc-500 dark:text-slate-400">
                Spunta il giorno completato o modifica disciplina e durata
              </p>
            </div>
          </div>

          <div className="divide-y divide-zinc-100 dark:divide-slate-800/80">
            {sport.weeklyPlan.map((day) => (
              <div
                key={day.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center gap-2.5 justify-between"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <button
                    onClick={() => toggleWeeklyDay(day.id)}
                    aria-label={`Segna ${day.dayLabel} completato`}
                    className="shrink-0 cursor-pointer"
                  >
                    {day.completed ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-500" />
                    ) : (
                      <Circle className="w-5 h-5 text-zinc-400 dark:text-slate-600" />
                    )}
                  </button>
                  <span className="font-mono text-xs font-bold w-8 shrink-0 text-zinc-500 dark:text-slate-400">
                    {day.dayLabel}
                  </span>
                  <input
                    type="text"
                    value={day.activity}
                    onChange={(e) => updatePlanItem(day.id, { activity: e.target.value })}
                    className={`flex-1 min-w-0 bg-transparent text-sm font-medium outline-none border-b border-transparent focus:border-violet-400 ${
                      day.completed ? 'line-through opacity-60' : ''
                    }`}
                  />
                </div>

                <div className="flex items-center gap-2 pl-8 sm:pl-0 shrink-0">
                  <select
                    value={day.type}
                    onChange={(e) =>
                      updatePlanItem(day.id, {
                        type: e.target.value as SportWeeklyPlanItem['type'],
                      })
                    }
                    className="px-2.5 py-1 text-xs rounded-lg bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-700"
                  >
                    {WORKOUT_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                  <span className="font-mono text-xs tabular-nums text-zinc-500 dark:text-slate-400">
                    {day.durationMin}m
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Quick Workout Cards (5-20 min) */}
        <section className="lg:col-span-5 rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-4">
          <div className="flex items-center gap-2">
            <Timer className="w-5 h-5 text-rose-500" />
            <div>
              <h2 className="font-display text-lg font-semibold">Schede Quick Workout (5–20 min)</h2>
              <p className="text-xs text-zinc-500 dark:text-slate-400">
                Registra con un tocco nei giorni con poco tempo
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {QUICK_WORKOUT_CARDS.map((card) => (
              <div
                key={card.id}
                className="p-3.5 rounded-xl bg-zinc-50/80 dark:bg-slate-900/50 border border-zinc-200/70 dark:border-slate-800 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold">
                    {card.title}{' '}
                    <span className="font-mono text-xs text-rose-500">· {card.min} min</span>
                  </div>
                  <div className="text-xs text-zinc-500 dark:text-slate-400 truncate">
                    {card.focus}
                  </div>
                </div>
                <button
                  onClick={() => logQuickWorkout(card.min)}
                  className="px-3 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold shrink-0 cursor-pointer"
                >
                  + Completa
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Simple Exercise Tracker */}
      <section className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-4">
        <div>
          <h2 className="font-display text-lg font-semibold">Tracker Esercizi di Oggi</h2>
          <p className="text-xs text-zinc-500 dark:text-slate-400">
            Nome esercizio, serie/ripetizioni, peso o durata
          </p>
        </div>

        <form onSubmit={handleAddExercise} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <input
            type="text"
            value={exName}
            onChange={(e) => setExName(e.target.value)}
            placeholder="Nome esercizio (es. Affondi)"
            className="sm:col-span-2 px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 outline-none"
            required
          />
          <input
            type="text"
            value={exSets}
            onChange={(e) => setExSets(e.target.value)}
            placeholder="Serie / rip (es. 4 x 10)"
            className="px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 outline-none"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={exLoad}
              onChange={(e) => setExLoad(e.target.value)}
              placeholder="Peso o durata"
              className="flex-1 min-w-0 px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 outline-none"
            />
            <button
              type="submit"
              aria-label="Aggiungi esercizio"
              className="px-3 py-2 rounded-xl bg-violet-600 dark:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </form>

        {sport.exercises.length === 0 ? (
          <p className="text-xs text-zinc-500 dark:text-slate-400 text-center py-4">
            Nessun esercizio in lista. Aggiungine uno qui sopra.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {sport.exercises.map((ex) => (
              <div
                key={ex.id}
                className={`p-3.5 rounded-xl border flex items-center justify-between gap-3 ${
                  ex.completedToday
                    ? 'bg-emerald-500/10 border-emerald-500/30'
                    : 'bg-zinc-50/70 dark:bg-slate-900/50 border-zinc-200/70 dark:border-slate-800'
                }`}
              >
                <div className="min-w-0">
                  <div
                    className={`text-sm font-semibold truncate ${
                      ex.completedToday ? 'line-through opacity-75' : ''
                    }`}
                  >
                    {ex.name}
                  </div>
                  <div className="text-xs text-zinc-500 dark:text-slate-400 font-mono tabular-nums">
                    {ex.setsReps} · {ex.loadOrDuration}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    onClick={() => toggleExerciseDone(ex.id)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      ex.completedToday
                        ? 'bg-emerald-600 text-white'
                        : 'bg-zinc-900 dark:bg-indigo-500 text-white'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{ex.completedToday ? 'Completato' : '+ Segna completato'}</span>
                  </button>
                  <button
                    onClick={() =>
                      onUpdateState((prev) => ({
                        ...prev,
                        sport: {
                          ...prev.sport,
                          exercises: prev.sport.exercises.filter((item) => item.id !== ex.id),
                        },
                      }))
                    }
                    aria-label="Elimina esercizio"
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
