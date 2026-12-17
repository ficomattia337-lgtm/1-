import React, { useMemo, useState } from 'react';
import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
} from 'recharts';
import {
  Target,
  CheckCircle2,
  Circle,
  Plus,
  MailOpen,
  Sparkles,
} from 'lucide-react';
import { AppState, Goal, LifeAreaId } from '../types/os';
import { generateWeekLetter } from '../utils/metrics';

interface GoalsLifeWheelViewProps {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
}

const AREA_LABELS: Record<LifeAreaId, string> = {
  salute: 'Salute',
  lavoro: 'Lavoro',
  soldi: 'Soldi',
  crescita: 'Crescita',
  relazioni: 'Relazioni',
  tempo_libero: 'Tempo Libero',
};

export const GoalsLifeWheelView: React.FC<GoalsLifeWheelViewProps> = ({
  state,
  onUpdateState,
}) => {
  const [selectedArea, setSelectedArea] = useState<'all' | LifeAreaId>('all');
  const [addingGoal, setAddingGoal] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalArea, setGoalArea] = useState<LifeAreaId>('crescita');
  const [goalAction, setGoalAction] = useState('');
  const [goalDeadline, setGoalDeadline] = useState('Dicembre 2026');

  const weekLetter = useMemo(() => generateWeekLetter(state), [state]);

  const wheelAvg = useMemo(() => {
    if (state.lifeWheel.length === 0) return '0.0';
    const sum = state.lifeWheel.reduce((acc, item) => acc + item.score, 0);
    return (sum / state.lifeWheel.length).toFixed(1);
  }, [state.lifeWheel]);

  const filteredGoals =
    selectedArea === 'all'
      ? state.goals
      : state.goals.filter((g) => g.area === selectedArea);

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;
    const newGoal: Goal = {
      id: `goal-${Date.now()}`,
      area: goalArea,
      title: goalTitle.trim(),
      progress: 10,
      deadline: goalDeadline,
      weeklyFocusAction: goalAction.trim() || 'Definire il primo passo da 15 minuti',
      weeklyActionDone: false,
    };
    onUpdateState((prev) => ({
      ...prev,
      goals: [newGoal, ...prev.goals],
    }));
    setGoalTitle('');
    setGoalAction('');
    setAddingGoal(false);
  };

  return (
    <div className="space-y-6">
      {/* Life Wheel + Week Letter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Life Wheel Radar */}
        <section className="lg:col-span-6 rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold">Life Wheel · Ruota della Vita</h2>
              <p className="text-xs text-zinc-500 dark:text-slate-400">
                Equilibrio tra le 6 aree fondamentali
              </p>
            </div>
            <div className="text-right">
              <div className="font-display text-2xl font-bold tabular-nums text-violet-600 dark:text-indigo-400">
                {wheelAvg}/10
              </div>
              <div className="text-[11px] text-zinc-500 dark:text-slate-400">Punteggio medio</div>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={state.lifeWheel}>
                <PolarGrid stroke="rgba(148,163,184,0.25)" />
                <PolarAngleAxis
                  dataKey="label"
                  tick={{ fill: '#94A3B8', fontSize: 11 }}
                />
                <PolarRadiusAxis domain={[0, 10]} tick={false} axisLine={false} />
                <Radar
                  name="Equilibrio"
                  dataKey="score"
                  stroke="#7C3AED"
                  fill="#818CF8"
                  fillOpacity={0.35}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-zinc-100 dark:border-slate-800">
            {state.lifeWheel.map((entry) => (
              <div key={entry.area} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-zinc-700 dark:text-slate-300">
                    {entry.label}
                  </span>
                  <span className="font-mono tabular-nums font-semibold">{entry.score}/10</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={10}
                  value={entry.score}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    onUpdateState((prev) => ({
                      ...prev,
                      lifeWheel: prev.lifeWheel.map((w) =>
                        w.area === entry.area ? { ...w, score: val } : w
                      ),
                    }));
                  }}
                  aria-label={entry.label}
                  className="w-full os-slider rounded-full"
                  style={{
                    background: `linear-gradient(to right, #6366F1 ${entry.score * 10}%, rgba(148,163,184,0.25) ${entry.score * 10}%)`,
                  }}
                />
              </div>
            ))}
          </div>
        </section>

        {/* Week Letter (Dynamic Narrative Summary) */}
        <section className="lg:col-span-6 rounded-2xl p-5 md:p-6 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 flex flex-col justify-between gap-4">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MailOpen className="w-4 h-4 text-violet-500" />
                <h2 className="font-display text-lg font-semibold">
                  Week Letter · Lettera della Settimana
                </h2>
              </div>
              <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-slate-400">
                Aderenza {weekLetter.adherencePercent}%
              </span>
            </div>

            <div className="space-y-3 text-sm leading-relaxed text-zinc-700 dark:text-slate-300">
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 mb-1">
                  Cosa ha funzionato bene
                </div>
                <p className="text-xs md:text-sm">{weekLetter.whatWentWell}</p>
              </div>

              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/20">
                <div className="text-xs font-semibold text-amber-700 dark:text-amber-300 mb-1">
                  Dove c&apos;è stato un calo
                </div>
                <p className="text-xs md:text-sm">{weekLetter.whereItDipped}</p>
              </div>

              <div className="p-3.5 rounded-xl bg-violet-500/10 dark:bg-indigo-500/10 border border-violet-500/20">
                <div className="text-xs font-semibold text-violet-700 dark:text-indigo-300 mb-1 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Consiglio pratico per la prossima settimana</span>
                </div>
                <p className="text-xs md:text-sm">{weekLetter.nextWeekTip}</p>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-zinc-100 dark:border-slate-800 grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="text-[11px] text-zinc-500 dark:text-slate-400">Sonno medio</div>
              <div className="font-mono text-sm font-bold tabular-nums">{weekLetter.avgSleep}h</div>
            </div>
            <div>
              <div className="text-[11px] text-zinc-500 dark:text-slate-400">Energia media</div>
              <div className="font-mono text-sm font-bold tabular-nums">{weekLetter.avgEnergy}%</div>
            </div>
            <div>
              <div className="text-[11px] text-zinc-500 dark:text-slate-400">Top abitudine</div>
              <div className="text-xs font-semibold truncate px-1">{weekLetter.strongestHabit}</div>
            </div>
          </div>
        </section>
      </div>

      {/* Top Goals & Weekly Focus */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg font-semibold flex items-center gap-2">
              <Target className="w-4 h-4 text-violet-500" />
              <span>Top Goals & Focus Questa Settimana</span>
            </h2>
            <p className="text-xs text-zinc-500 dark:text-slate-400">
              Obiettivi annuali tradotti in una micro-azione concreta settimanale
            </p>
          </div>
          <button
            onClick={() => setAddingGoal((v) => !v)}
            className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-xl text-xs font-semibold bg-violet-600 dark:bg-indigo-500 text-white cursor-pointer self-start"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Nuovo obiettivo</span>
          </button>
        </div>

        {/* Area Filter Buttons */}
        <div className="flex flex-wrap gap-1.5">
          <button
            onClick={() => setSelectedArea('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
              selectedArea === 'all'
                ? 'bg-zinc-900 dark:bg-indigo-500 text-white'
                : 'bg-white dark:bg-[#121622] border border-zinc-200 dark:border-slate-800 text-zinc-600 dark:text-slate-300'
            }`}
          >
            Tutte le aree
          </button>
          {(Object.keys(AREA_LABELS) as LifeAreaId[]).map((area) => (
            <button
              key={area}
              onClick={() => setSelectedArea(area)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                selectedArea === area
                  ? 'bg-zinc-900 dark:bg-indigo-500 text-white'
                  : 'bg-white dark:bg-[#121622] border border-zinc-200 dark:border-slate-800 text-zinc-600 dark:text-slate-300'
              }`}
            >
              {AREA_LABELS[area]}
            </button>
          ))}
        </div>

        {addingGoal && (
          <form
            onSubmit={handleAddGoal}
            className="p-4 rounded-2xl bg-white/85 dark:bg-[#121622] border border-zinc-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-4 gap-3"
          >
            <input
              type="text"
              value={goalTitle}
              onChange={(e) => setGoalTitle(e.target.value)}
              placeholder="Titolo obiettivo annuale..."
              className="md:col-span-2 px-3 py-2 text-sm rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 outline-none"
              required
            />
            <select
              value={goalArea}
              onChange={(e) => setGoalArea(e.target.value as LifeAreaId)}
              className="px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-700"
            >
              {(Object.keys(AREA_LABELS) as LifeAreaId[]).map((a) => (
                <option key={a} value={a}>
                  {AREA_LABELS[a]}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={goalDeadline}
              onChange={(e) => setGoalDeadline(e.target.value)}
              placeholder="Scadenza (es. Ott 2026)"
              className="px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 outline-none"
            />
            <input
              type="text"
              value={goalAction}
              onChange={(e) => setGoalAction(e.target.value)}
              placeholder="Micro-azione concreta per questa settimana..."
              className="md:col-span-3 px-3 py-2 text-sm rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white cursor-pointer"
            >
              Salva Obiettivo
            </button>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredGoals.map((goal) => (
            <div
              key={goal.id}
              className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs text-zinc-500 dark:text-slate-400">
                    {AREA_LABELS[goal.area]} · {goal.deadline}
                  </div>
                  <h3 className="font-display text-base font-semibold">{goal.title}</h3>
                </div>
                <span className="font-mono text-sm font-bold tabular-nums text-violet-600 dark:text-indigo-400">
                  {goal.progress}%
                </span>
              </div>

              <div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={goal.progress}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    onUpdateState((prev) => ({
                      ...prev,
                      goals: prev.goals.map((g) =>
                        g.id === goal.id ? { ...g, progress: val } : g
                      ),
                    }));
                  }}
                  aria-label={`Avanzamento ${goal.title}`}
                  className="w-full os-slider rounded-full"
                  style={{
                    background: `linear-gradient(to right, #7C3AED ${goal.progress}%, rgba(148,163,184,0.25) ${goal.progress}%)`,
                  }}
                />
              </div>

              <button
                onClick={() =>
                  onUpdateState((prev) => ({
                    ...prev,
                    goals: prev.goals.map((g) =>
                      g.id === goal.id
                        ? { ...g, weeklyActionDone: !g.weeklyActionDone }
                        : g
                    ),
                  }))
                }
                className={`w-full p-3 rounded-xl border text-left flex items-start gap-2.5 transition-colors cursor-pointer ${
                  goal.weeklyActionDone
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
                    : 'bg-zinc-50/70 dark:bg-slate-900/50 border-zinc-200/70 dark:border-slate-800'
                }`}
              >
                {goal.weeklyActionDone ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                ) : (
                  <Circle className="w-4 h-4 text-zinc-400 shrink-0 mt-0.5" />
                )}
                <div className="min-w-0">
                  <div className="text-[11px] font-semibold text-zinc-500 dark:text-slate-400">
                    Focus questa settimana
                  </div>
                  <div className={`text-xs mt-0.5 ${goal.weeklyActionDone ? 'line-through opacity-75' : ''}`}>
                    {goal.weeklyFocusAction}
                  </div>
                </div>
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
