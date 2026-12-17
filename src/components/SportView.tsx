import React, { useMemo, useState } from 'react';
import {
  Dumbbell,
  Flame,
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  Timer,
  Check,
  Clock,
  Calendar,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { AppState, SportExercise, SportWeeklyPlanItem } from '../types/os';

interface SportViewProps {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
}

const WEEK_DAYS = ['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'] as const;
const DURATION_PRESETS = [15, 30, 45, 60] as const;
const TIME_FASCIA_PRESETS = ['Mattina', 'Pomeriggio', 'Sera'] as const;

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

function isClockFormat(val: string): boolean {
  return /^\d{2}:\d{2}$/.test(val.trim());
}

export const SportView: React.FC<SportViewProps> = ({ state, onUpdateState }) => {
  const { sport } = state;

  // Weekly Planner add form state
  const [addingSession, setAddingSession] = useState(false);
  const [newDayLabel, setNewDayLabel] = useState<string>('Lun');
  const [newActivity, setNewActivity] = useState('');
  const [newType, setNewType] = useState<SportWeeklyPlanItem['type']>('Palestra');
  const [newDuration, setNewDuration] = useState<number>(45);
  const [newTimeSlot, setNewTimeSlot] = useState<string>('18:30');

  // Expanded time editor row id
  const [expandedTimeId, setExpandedTimeId] = useState<string | null>(null);

  // Exercise Tracker state
  const [exName, setExName] = useState('');
  const [exSets, setExSets] = useState('3 x 12');
  const [exLoad, setExLoad] = useState('Corpo libero');

  // Sort weeklyPlan chronologically by WEEK_DAYS order
  const sortedWeeklyPlan = useMemo(() => {
    const order = new Map<string, number>(WEEK_DAYS.map((d, idx) => [d, idx]));
    return [...sport.weeklyPlan].sort((a, b) => {
      const ia = order.get(a.dayLabel) ?? 99;
      const ib = order.get(b.dayLabel) ?? 99;
      return ia - ib;
    });
  }, [sport.weeklyPlan]);

  // Live weekly & daily summaries recalculated on every edit
  const {
    completedPlanCount,
    plannedMinutesWeek,
    completedPlanMinutes,
    dailySummary,
  } = useMemo(() => {
    let planned = 0;
    let completedMin = 0;
    let completedCnt = 0;

    const perDay = new Map<
      string,
      { totalMin: number; completedMin: number; count: number; completedCount: number }
    >();
    WEEK_DAYS.forEach((d) => {
      perDay.set(d, { totalMin: 0, completedMin: 0, count: 0, completedCount: 0 });
    });

    for (const item of sport.weeklyPlan) {
      const dur = Math.max(0, Number(item.durationMin) || 0);
      planned += dur;
      if (item.completed) {
        completedMin += dur;
        completedCnt++;
      }
      const bucket = perDay.get(item.dayLabel);
      if (bucket) {
        bucket.totalMin += dur;
        bucket.count += 1;
        if (item.completed) {
          bucket.completedMin += dur;
          bucket.completedCount += 1;
        }
      }
    }

    return {
      completedPlanCount: completedCnt,
      plannedMinutesWeek: planned,
      completedPlanMinutes: completedMin,
      dailySummary: WEEK_DAYS.map((d) => ({
        dayLabel: d,
        ...perDay.get(d)!,
      })),
    };
  }, [sport.weeklyPlan]);

  const plannedHoursLabel = (plannedMinutesWeek / 60).toFixed(1);
  const completedHoursLabel = (completedPlanMinutes / 60).toFixed(1);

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
    onUpdateState((prev) => {
      const current = prev.sport.weeklyPlan.find((p) => p.id === id);
      if (!current) return prev;

      const nextDuration =
        patch.durationMin !== undefined
          ? Math.max(1, Math.min(360, Number(patch.durationMin) || 1))
          : current.durationMin;

      const durationDelta = current.completed ? nextDuration - current.durationMin : 0;

      return {
        ...prev,
        sport: {
          ...prev.sport,
          activeMinutesWeek: Math.max(0, prev.sport.activeMinutesWeek + durationDelta),
          weeklyPlan: prev.sport.weeklyPlan.map((p) =>
            p.id === id
              ? {
                  ...p,
                  ...patch,
                  durationMin: nextDuration,
                }
              : p
          ),
        },
      };
    });
  };

  const handleAddPlanSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newActivity.trim()) return;
    const dur = Math.max(5, Math.min(360, Number(newDuration) || 30));
    const item: SportWeeklyPlanItem = {
      id: `sp-${Date.now()}`,
      dayLabel: newDayLabel,
      activity: newActivity.trim(),
      type: newType,
      durationMin: dur,
      timeSlot: newTimeSlot.trim() || 'Orario libero',
      completed: false,
    };
    onUpdateState((prev) => ({
      ...prev,
      sport: {
        ...prev.sport,
        weeklyPlan: [...prev.sport.weeklyPlan, item],
      },
    }));
    setNewActivity('');
    setAddingSession(false);
  };

  const deletePlanSession = (id: string) => {
    if (expandedTimeId === id) setExpandedTimeId(null);
    onUpdateState((prev) => {
      const target = prev.sport.weeklyPlan.find((p) => p.id === id);
      const subtract = target && target.completed ? target.durationMin : 0;
      return {
        ...prev,
        sport: {
          ...prev.sport,
          activeMinutesWeek: Math.max(0, prev.sport.activeMinutesWeek - subtract),
          weeklyPlan: prev.sport.weeklyPlan.filter((p) => p.id !== id),
        },
      };
    });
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
        <div className="rounded-3xl p-5 md:p-6 glass-card">
          <div className="text-xs text-zinc-500 dark:text-slate-400">Allenamenti Settimana</div>
          <div className="mt-1 font-display text-3xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
            {completedPlanCount}/{sport.weeklyPlan.length}
          </div>
          <div className="mt-1 text-xs text-zinc-500 dark:text-slate-400">
            sessioni pianificate completate
          </div>
        </div>

        <div className="rounded-3xl p-5 md:p-6 glass-card">
          <div className="text-xs text-zinc-500 dark:text-slate-400">
            Volume Settimanale (Ore & Minuti)
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-display text-3xl font-bold tabular-nums">
              {plannedMinutesWeek} min
            </span>
            <span className="font-mono text-xs font-semibold tabular-nums text-violet-600 dark:text-indigo-400">
              ({plannedHoursLabel} h)
            </span>
          </div>
          <div className="mt-1 text-xs text-zinc-500 dark:text-slate-400 tabular-nums">
            Completati: <strong>{completedPlanMinutes} min</strong> ({completedHoursLabel} h) · Oggi:{' '}
            {state.wellness.workoutMinutesToday} min
          </div>
        </div>

        <div className="rounded-3xl p-5 md:p-6 glass-card">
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
        <section className="lg:col-span-7 rounded-3xl p-5 md:p-6 glass-card space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Dumbbell className="w-5 h-5 text-emerald-500 shrink-0" />
              <div>
                <h2 className="font-display text-lg font-semibold">
                  Planner Settimanale Allenamenti
                </h2>
                <p className="text-xs text-zinc-500 dark:text-slate-400">
                  Modifica giorno, orario/fascia e durata in qualsiasi momento
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setAddingSession((v) => !v)}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-violet-600 dark:bg-indigo-500 text-white text-xs font-semibold hover:opacity-90 transition-opacity cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nuova sessione</span>
            </button>
          </div>

          {/* Live Daily Summary Strip (Lun - Dom) */}
          <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
            {dailySummary.map((d) => {
              const allDone = d.count > 0 && d.completedCount === d.count;
              const hasSessions = d.count > 0;
              return (
                <button
                  key={d.dayLabel}
                  type="button"
                  onClick={() => {
                    setNewDayLabel(d.dayLabel);
                    setAddingSession(true);
                  }}
                  title={`Aggiungi sessione per ${d.dayLabel}`}
                  className={`p-2 rounded-2xl border text-center transition-all cursor-pointer ${
                    allDone
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300'
                      : hasSessions
                      ? 'glass-subtle hover:border-violet-400/50'
                      : 'border-dashed border-zinc-200/70 dark:border-white/10 opacity-70 hover:opacity-100'
                  }`}
                >
                  <div className="text-[11px] font-bold font-mono">{d.dayLabel}</div>
                  <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums">
                    {d.totalMin > 0 ? `${d.totalMin}m` : '—'}
                  </div>
                  <div className="text-[10px] text-zinc-500 dark:text-slate-400 tabular-nums">
                    {d.count > 0 ? `${d.completedCount}/${d.count}` : 'Riposo'}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Add New Session Form */}
          {addingSession && (
            <form
              onSubmit={handleAddPlanSession}
              className="p-4 rounded-2xl glass-subtle space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold">Nuovo allenamento settimanale</span>
                <button
                  type="button"
                  onClick={() => setAddingSession(false)}
                  className="text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  Chiudi
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                <select
                  value={newDayLabel}
                  onChange={(e) => setNewDayLabel(e.target.value)}
                  aria-label="Giorno della settimana"
                  className="px-3 py-2 text-xs rounded-xl glass-input outline-none"
                >
                  {WEEK_DAYS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newActivity}
                  onChange={(e) => setNewActivity(e.target.value)}
                  placeholder="Nome allenamento (es. Corsa 10 km)..."
                  className="sm:col-span-2 px-3 py-2 text-xs rounded-xl glass-input outline-none"
                  required
                />
                <select
                  value={newType}
                  onChange={(e) => setNewType(e.target.value as SportWeeklyPlanItem['type'])}
                  aria-label="Disciplina"
                  className="px-3 py-2 text-xs rounded-xl glass-input outline-none"
                >
                  {WORKOUT_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                {/* Time / Fascia Picker */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-zinc-500 dark:text-slate-400">
                    Orario o fascia prevista
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {TIME_FASCIA_PRESETS.map((fascia) => (
                      <button
                        key={fascia}
                        type="button"
                        onClick={() => setNewTimeSlot(fascia)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                          newTimeSlot === fascia
                            ? 'bg-violet-600 dark:bg-indigo-500 text-white'
                            : 'glass-input hover:opacity-90'
                        }`}
                      >
                        {fascia}
                      </button>
                    ))}
                    <input
                      type="time"
                      value={isClockFormat(newTimeSlot) ? newTimeSlot : ''}
                      onChange={(e) => {
                        if (e.target.value) setNewTimeSlot(e.target.value);
                      }}
                      aria-label="Orario preciso"
                      className="px-2 py-1 text-[11px] font-mono rounded-lg glass-input outline-none"
                    />
                  </div>
                </div>

                {/* Duration Picker */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-medium text-zinc-500 dark:text-slate-400">
                    Durata (minuti)
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {DURATION_PRESETS.map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setNewDuration(m)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold transition-colors cursor-pointer ${
                          newDuration === m
                            ? 'bg-emerald-600 text-white'
                            : 'glass-input hover:opacity-90'
                        }`}
                      >
                        {m}m
                      </button>
                    ))}
                    <input
                      type="number"
                      min={5}
                      max={300}
                      value={newDuration}
                      onChange={(e) => setNewDuration(Math.max(1, Number(e.target.value) || 0))}
                      aria-label="Durata personalizzata in minuti"
                      className="w-16 px-2 py-1 text-[11px] font-mono rounded-lg glass-input outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  Aggiungi al planner
                </button>
              </div>
            </form>
          )}

          {/* Sessions List */}
          {sortedWeeklyPlan.length === 0 ? (
            <p className="text-xs text-zinc-500 dark:text-slate-400 text-center py-6">
              Nessuna sessione pianificata nella settimana. Clicca &ldquo;Nuova sessione&rdquo; per iniziare.
            </p>
          ) : (
            <div className="divide-y divide-zinc-200/60 dark:divide-white/[0.06]">
              {sortedWeeklyPlan.map((day) => {
                const isExpanded = expandedTimeId === day.id;
                return (
                  <div key={day.id} className="py-3 space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 justify-between">
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <button
                          type="button"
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

                        {/* Quick Reschedule Day Select */}
                        <select
                          value={day.dayLabel}
                          onChange={(e) => updatePlanItem(day.id, { dayLabel: e.target.value })}
                          aria-label={`Giorno per ${day.activity}`}
                          className="font-mono text-xs font-bold px-2 py-1 rounded-lg glass-input shrink-0 cursor-pointer outline-none"
                        >
                          {WEEK_DAYS.map((wd) => (
                            <option key={wd} value={wd}>
                              {wd}
                            </option>
                          ))}
                        </select>

                        {/* Editable Activity Name */}
                        <input
                          type="text"
                          value={day.activity}
                          onChange={(e) => updatePlanItem(day.id, { activity: e.target.value })}
                          aria-label="Nome allenamento"
                          className={`flex-1 min-w-0 bg-transparent text-sm font-medium outline-none border-b border-transparent focus:border-violet-400 ${
                            day.completed ? 'line-through opacity-60' : ''
                          }`}
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 pl-7 sm:pl-0 shrink-0">
                        <select
                          value={day.type}
                          onChange={(e) =>
                            updatePlanItem(day.id, {
                              type: e.target.value as SportWeeklyPlanItem['type'],
                            })
                          }
                          aria-label={`Tipo attività per ${day.activity}`}
                          className="px-2.5 py-1 text-xs rounded-lg glass-input outline-none cursor-pointer"
                        >
                          {WORKOUT_TYPES.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>

                        {/* Clickable Time & Duration Button -> opens inline time editor */}
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedTimeId((curr) => (curr === day.id ? null : day.id))
                          }
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-mono tabular-nums border transition-colors cursor-pointer ${
                            isExpanded
                              ? 'bg-violet-600/15 dark:bg-indigo-500/20 border-violet-500/40 text-violet-700 dark:text-indigo-200'
                              : 'glass-subtle text-zinc-700 dark:text-slate-200 hover:border-violet-400/50'
                          }`}
                          title="Modifica durata, orario o fascia oraria"
                        >
                          <Clock className="w-3 h-3 text-violet-500 shrink-0" />
                          <span>{day.timeSlot || 'Orario'}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold">{day.durationMin}m</span>
                          {isExpanded ? (
                            <ChevronUp className="w-3 h-3 opacity-70" />
                          ) : (
                            <ChevronDown className="w-3 h-3 opacity-70" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => deletePlanSession(day.id)}
                          aria-label={`Elimina ${day.activity}`}
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Expanded Inline Time, Fascia, Duration & Day Editor */}
                    {isExpanded && (
                      <div className="ml-7 p-3.5 rounded-2xl glass-subtle space-y-3 animate-section-enter">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {/* Duration Controls */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-500 dark:text-slate-400">
                              <span>Durata allenamento</span>
                              <span className="font-mono text-zinc-800 dark:text-slate-200">
                                {day.durationMin} minuti
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {DURATION_PRESETS.map((presetMin) => (
                                <button
                                  key={presetMin}
                                  type="button"
                                  onClick={() =>
                                    updatePlanItem(day.id, { durationMin: presetMin })
                                  }
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-semibold transition-colors cursor-pointer ${
                                    day.durationMin === presetMin
                                      ? 'bg-emerald-600 text-white'
                                      : 'glass-input hover:opacity-90'
                                  }`}
                                >
                                  {presetMin} min
                                </button>
                              ))}
                              <div className="flex items-center gap-1">
                                <input
                                  type="number"
                                  min={1}
                                  max={360}
                                  value={day.durationMin}
                                  onChange={(e) =>
                                    updatePlanItem(day.id, {
                                      durationMin: Math.max(1, Number(e.target.value) || 1),
                                    })
                                  }
                                  aria-label="Durata personalizzata"
                                  className="w-16 px-2 py-1 text-[11px] font-mono tabular-nums rounded-lg glass-input outline-none"
                                />
                                <span className="text-[11px] text-zinc-500">m</span>
                              </div>
                            </div>
                          </div>

                          {/* Time / Fascia Controls */}
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between text-[11px] font-semibold text-zinc-500 dark:text-slate-400">
                              <span>Orario / Fascia prevista</span>
                              <span className="font-mono text-zinc-800 dark:text-slate-200">
                                {day.timeSlot}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {TIME_FASCIA_PRESETS.map((fascia) => (
                                <button
                                  key={fascia}
                                  type="button"
                                  onClick={() => updatePlanItem(day.id, { timeSlot: fascia })}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                                    day.timeSlot === fascia
                                      ? 'bg-violet-600 dark:bg-indigo-500 text-white'
                                      : 'glass-input hover:opacity-90'
                                  }`}
                                >
                                  {fascia}
                                </button>
                              ))}
                              <input
                                type="time"
                                value={isClockFormat(day.timeSlot) ? day.timeSlot : ''}
                                onChange={(e) => {
                                  if (e.target.value) {
                                    updatePlanItem(day.id, { timeSlot: e.target.value });
                                  }
                                }}
                                aria-label="Scegli orario specifico"
                                className="px-2 py-1 text-[11px] font-mono rounded-lg glass-input outline-none"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Quick Reschedule Day Row */}
                        <div className="pt-2 border-t border-zinc-200/60 dark:border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-zinc-500 dark:text-slate-400">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>Sposta su altro giorno:</span>
                          </span>
                          <div className="flex flex-wrap gap-1">
                            {WEEK_DAYS.map((wd) => (
                              <button
                                key={wd}
                                type="button"
                                onClick={() => updatePlanItem(day.id, { dayLabel: wd })}
                                className={`px-2 py-1 rounded-lg text-[11px] font-mono font-semibold transition-colors cursor-pointer ${
                                  day.dayLabel === wd
                                    ? 'bg-zinc-900 dark:bg-indigo-500 text-white'
                                    : 'glass-input hover:opacity-90'
                                }`}
                              >
                                {wd}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Quick Workout Cards (5-20 min) */}
        <section className="lg:col-span-5 rounded-3xl p-5 md:p-6 glass-card space-y-4">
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
                className="p-3.5 rounded-2xl glass-subtle flex items-center justify-between gap-3"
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
      <section className="rounded-3xl p-5 md:p-6 glass-card space-y-4">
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
            className="sm:col-span-2 px-3 py-2 text-xs rounded-xl glass-input outline-none"
            required
          />
          <input
            type="text"
            value={exSets}
            onChange={(e) => setExSets(e.target.value)}
            placeholder="Serie / rip (es. 4 x 10)"
            className="px-3 py-2 text-xs rounded-xl glass-input outline-none"
          />
          <div className="flex gap-2">
            <input
              type="text"
              value={exLoad}
              onChange={(e) => setExLoad(e.target.value)}
              placeholder="Peso o durata"
              className="flex-1 min-w-0 px-3 py-2 text-xs rounded-xl glass-input outline-none"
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
                className={`p-3.5 rounded-2xl border flex items-center justify-between gap-3 ${
                  ex.completedToday
                    ? 'bg-emerald-500/10 border-emerald-500/30'
                    : 'glass-subtle'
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
