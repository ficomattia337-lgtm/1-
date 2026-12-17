import React, { useEffect, useRef, useState } from 'react';
import {
  Droplets,
  BookOpen,
  Footprints,
  Moon,
  Dumbbell,
  Wind,
  Plus,
  Minus,
  RotateCcw,
  Undo2,
  Play,
  Pause,
  CheckCircle2,
  Circle,
} from 'lucide-react';
import { AppState, WellnessDay } from '../types/os';

interface WellnessWidgetsProps {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
}

const WATER_GOAL_PRESETS = [2000, 2500, 3000, 5000];

export const WellnessWidgets: React.FC<WellnessWidgetsProps> = ({ state, onUpdateState }) => {
  const { wellness } = state;

  const [waterHistory, setWaterHistory] = useState<number[]>([]);
  const [customWaterLiters, setCustomWaterLiters] = useState(
    (wellness.waterGoalMl / 1000).toString()
  );

  const longPressTimerRef = useRef<number | null>(null);

  const [workoutPresetMin, setWorkoutPresetMin] = useState(10);
  const [workoutSecondsLeft, setWorkoutSecondsLeft] = useState(10 * 60);
  const [workoutRunning, setWorkoutRunning] = useState(false);

  const [breathingActive, setBreathingActive] = useState(false);
  const [breathPhase, setBreathPhase] = useState<'Inspira' | 'Espira'>('Inspira');
  const [breathTick, setBreathTick] = useState(4);

  useEffect(() => {
    setCustomWaterLiters((wellness.waterGoalMl / 1000).toString());
  }, [wellness.waterGoalMl]);

  useEffect(() => {
    if (!workoutRunning) return;
    const id = window.setInterval(() => {
      setWorkoutSecondsLeft((prev) => {
        if (prev <= 1) {
          setWorkoutRunning(false);
          onUpdateState((s) => ({
            ...s,
            wellness: {
              ...s.wellness,
              workoutMinutesToday: s.wellness.workoutMinutesToday + workoutPresetMin,
            },
          }));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [workoutRunning, workoutPresetMin, onUpdateState]);

  useEffect(() => {
    if (!breathingActive) return;
    const id = window.setInterval(() => {
      setBreathTick((prev) => {
        if (prev <= 1) {
          setBreathPhase((p) => (p === 'Inspira' ? 'Espira' : 'Inspira'));
          return 4;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [breathingActive]);

  const updateWellness = (patch: Partial<WellnessDay>) => {
    onUpdateState((prev) => ({
      ...prev,
      wellness: { ...prev.wellness, ...patch },
    }));
  };

  const addWater = (ml: number) => {
    setWaterHistory((h) => [...h, wellness.waterMl]);
    updateWellness({ waterMl: Math.min(10000, wellness.waterMl + ml) });
  };

  const undoWater = () => {
    if (waterHistory.length === 0) return;
    const prevVal = waterHistory[waterHistory.length - 1];
    setWaterHistory((h) => h.slice(0, -1));
    updateWellness({ waterMl: prevVal });
  };

  const applyCustomWaterGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const liters = parseFloat(customWaterLiters.replace(',', '.'));
    if (!isNaN(liters) && liters >= 0.5 && liters <= 10) {
      updateWellness({ waterGoalMl: Math.round(liters * 1000) });
    }
  };

  const stepPages = (delta: number) => {
    onUpdateState((prev) => ({
      ...prev,
      wellness: {
        ...prev.wellness,
        readingPages: Math.max(0, prev.wellness.readingPages + delta),
      },
    }));
  };

  const startLongPress = (delta: number) => {
    stepPages(delta);
    stopLongPress();
    longPressTimerRef.current = window.setInterval(() => {
      stepPages(delta);
    }, 120);
  };

  const stopLongPress = () => {
    if (longPressTimerRef.current !== null) {
      window.clearInterval(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const sleepClamped = Math.max(4, Math.min(11, wellness.sleepHours));
  const sleepRatio = (sleepClamped - 4) / 7;
  const semiCircumference = Math.PI * 76;
  const semiDashOffset = semiCircumference * (1 - sleepRatio);

  const safeWaterGoal = Math.max(500, wellness.waterGoalMl);
  const waterPct = Math.min(100, Math.round((wellness.waterMl / safeWaterGoal) * 100));
  const waterGoalReached = wellness.waterMl >= safeWaterGoal;

  const stepsPct = Math.min(100, Math.round((wellness.steps / wellness.stepsGoal) * 100));
  const ringCircumference = 2 * Math.PI * 44;
  const ringOffset = ringCircumference * (1 - stepsPct / 100);

  const readingPct = Math.min(
    100,
    Math.round((wellness.readingPages / Math.max(1, wellness.readingGoalPages)) * 100)
  );

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sleep Counter Card */}
        <section className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Moon className="w-4 h-4 text-indigo-500" />
              <h2 className="font-display text-lg font-semibold">Sleep Counter</h2>
            </div>
            <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-slate-400">
              {wellness.bedTime} → {wellness.wakeTime}
            </span>
          </div>

          <div className="flex flex-col items-center">
            <div className="relative w-48 h-28 flex items-end justify-center">
              <svg viewBox="0 0 180 100" className="w-full h-full overflow-visible">
                <path
                  d="M 14 90 A 76 76 0 0 1 166 90"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="12"
                  strokeLinecap="round"
                  className="text-zinc-200 dark:text-slate-800"
                />
                <path
                  d="M 14 90 A 76 76 0 0 1 166 90"
                  fill="none"
                  stroke="url(#sleepGrad)"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={semiCircumference}
                  strokeDashoffset={semiDashOffset}
                  className="transition-all duration-300"
                />
                <defs>
                  <linearGradient id="sleepGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#6366F1" />
                    <stop offset="100%" stopColor="#38BDF8" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute bottom-1 text-center">
                <div className="font-display text-3xl font-bold tabular-nums">
                  {wellness.sleepHours.toFixed(1)}h
                </div>
                <div className="text-[11px] text-zinc-500 dark:text-slate-400">
                  Qualità: {wellness.sleepQuality}
                </div>
              </div>
            </div>

            <div className="w-full mt-3 space-y-3">
              <input
                type="range"
                min={4}
                max={10.5}
                step={0.5}
                value={wellness.sleepHours}
                onChange={(e) => updateWellness({ sleepHours: Number(e.target.value) })}
                aria-label="Ore dormite"
                className="w-full os-slider rounded-full"
                style={{
                  background: `linear-gradient(to right, #6366F1 ${sleepRatio * 100}%, rgba(148,163,184,0.25) ${sleepRatio * 100}%)`,
                }}
              />

              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col text-[11px] text-zinc-500 dark:text-slate-400">
                  <span>A letto</span>
                  <input
                    type="time"
                    value={wellness.bedTime}
                    onChange={(e) => updateWellness({ bedTime: e.target.value })}
                    className="mt-1 px-2.5 py-1.5 rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 text-xs text-zinc-900 dark:text-slate-100"
                  />
                </label>
                <label className="flex flex-col text-[11px] text-zinc-500 dark:text-slate-400">
                  <span>Sveglia</span>
                  <input
                    type="time"
                    value={wellness.wakeTime}
                    onChange={(e) => updateWellness({ wakeTime: e.target.value })}
                    className="mt-1 px-2.5 py-1.5 rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-800 text-xs text-zinc-900 dark:text-slate-100"
                  />
                </label>
              </div>

              <div className="flex items-center gap-1 p-1 rounded-xl bg-zinc-100 dark:bg-slate-800/80">
                {(['Scarso', 'Discreto', 'Buono'] as const).map((q) => (
                  <button
                    key={q}
                    onClick={() => updateWellness({ sleepQuality: q })}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                      wellness.sleepQuality === q
                        ? 'bg-white dark:bg-[#121622] text-zinc-900 dark:text-white shadow-sm'
                        : 'text-zinc-500 dark:text-slate-400'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-zinc-100 dark:border-slate-800 space-y-2">
            <div className="text-xs font-semibold text-zinc-500 dark:text-slate-400">
              Checklist igiene del sonno
            </div>
            {[
              { key: 'bedBefore23' as const, label: 'A letto entro le 23:00' },
              { key: 'noPhone30m' as const, label: 'No telefono 30 min prima' },
              { key: 'noCaffeine14' as const, label: 'No caffeina dopo le 14:00' },
            ].map((item) => {
              const checked = wellness.sleepChecklist[item.key];
              return (
                <button
                  key={item.key}
                  onClick={() =>
                    updateWellness({
                      sleepChecklist: {
                        ...wellness.sleepChecklist,
                        [item.key]: !checked,
                      },
                    })
                  }
                  className="w-full flex items-center gap-2.5 py-1.5 text-left text-xs cursor-pointer"
                >
                  {checked ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <Circle className="w-4 h-4 text-zinc-400 shrink-0" />
                  )}
                  <span
                    className={
                      checked
                        ? 'text-zinc-900 dark:text-slate-100'
                        : 'text-zinc-500 dark:text-slate-400'
                    }
                  >
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Hydration Glass Widget with Customizable Goal */}
        <section className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Droplets className="w-4 h-4 text-sky-500" />
              <h2 className="font-display text-lg font-semibold">Idratazione</h2>
            </div>
            <span
              className={`font-mono text-xs tabular-nums ${
                waterGoalReached
                  ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                  : 'text-zinc-500 dark:text-slate-400'
              }`}
            >
              {waterGoalReached
                ? `Obiettivo raggiunto (${(safeWaterGoal / 1000).toFixed(1)} L)`
                : `Massimo: ${(safeWaterGoal / 1000).toFixed(1)} L`}
            </span>
          </div>

          <div className="flex items-center justify-center gap-8 py-1">
            <div className="relative w-28 h-40 rounded-b-3xl rounded-t-lg border-2 border-sky-400/50 dark:border-sky-400/40 bg-sky-50/40 dark:bg-slate-900/60 overflow-hidden">
              <div
                className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-sky-500 to-cyan-400 transition-all duration-500 ease-out"
                style={{ height: `${waterPct}%` }}
              >
                <div className="absolute top-0 left-0 right-0 h-2 bg-white/25" />
              </div>
              <div className="relative z-10 h-full flex flex-col items-center justify-center text-center px-2">
                <span className="font-display text-2xl font-bold tabular-nums text-zinc-900 dark:text-white drop-shadow-sm">
                  {waterPct}%
                </span>
              </div>
            </div>

            <div className="space-y-1">
              <div className="text-xs text-zinc-500 dark:text-slate-400">Assunta oggi</div>
              <div className="font-display text-3xl font-bold tabular-nums">
                {(wellness.waterMl / 1000).toFixed(2)} L
              </div>
              <div className="text-xs text-zinc-500 dark:text-slate-400 tabular-nums">
                {wellness.waterMl} / {safeWaterGoal} ml
              </div>
            </div>
          </div>

          {/* Editable Max Hydration Presets & Custom Input */}
          <div className="p-3 rounded-xl bg-zinc-50 dark:bg-slate-900/50 border border-zinc-200/70 dark:border-slate-800 space-y-2">
            <div className="text-[11px] font-semibold text-zinc-500 dark:text-slate-400">
              Obiettivo massimo giornaliero
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {WATER_GOAL_PRESETS.map((ml) => {
                const active = safeWaterGoal === ml;
                return (
                  <button
                    key={ml}
                    type="button"
                    onClick={() => updateWellness({ waterGoalMl: ml })}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-mono tabular-nums font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-sky-500 text-white'
                        : 'bg-white dark:bg-[#121622] border border-zinc-200 dark:border-slate-700 text-zinc-600 dark:text-slate-300'
                    }`}
                  >
                    {(ml / 1000).toFixed(1)} L
                  </button>
                );
              })}

              <form onSubmit={applyCustomWaterGoal} className="flex items-center gap-1 ml-auto">
                <input
                  type="number"
                  step="0.1"
                  min="0.5"
                  max="10"
                  value={customWaterLiters}
                  onChange={(e) => setCustomWaterLiters(e.target.value)}
                  aria-label="Massimo acqua personalizzato in litri"
                  className="w-16 px-2 py-1 text-xs font-mono rounded-lg bg-white dark:bg-[#121622] border border-zinc-200 dark:border-slate-700 outline-none"
                />
                <button
                  type="submit"
                  className="px-2.5 py-1 rounded-lg bg-zinc-900 dark:bg-indigo-500 text-white text-[11px] font-semibold cursor-pointer"
                >
                  Imposta L
                </button>
              </form>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              onClick={() => addWater(250)}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              + Bicchiere
            </button>
            <button
              onClick={() => addWater(500)}
              className="min-h-[44px] px-3 py-2 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-700 dark:text-sky-300 text-xs font-semibold transition-colors cursor-pointer"
            >
              + Bottiglia 0.5 L
            </button>
            <button
              onClick={undoWater}
              disabled={waterHistory.length === 0}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-zinc-200 dark:border-slate-700 text-xs font-medium text-zinc-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-800 disabled:opacity-40 inline-flex items-center justify-center gap-1 cursor-pointer"
            >
              <Undo2 className="w-3.5 h-3.5" />
              <span>Annulla</span>
            </button>
          </div>
        </section>
      </div>

      {/* Second Row: Reading + Steps */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-amber-500" />
              <h2 className="font-display text-lg font-semibold">Lettura Quotidiana</h2>
            </div>
            <span className="text-xs text-zinc-500 dark:text-slate-400 tabular-nums">
              Target: {wellness.readingGoalPages} pagine
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 py-2">
            <button
              onPointerDown={() => startLongPress(-1)}
              onPointerUp={stopLongPress}
              onPointerLeave={stopLongPress}
              onPointerCancel={stopLongPress}
              aria-label="Diminuisci pagine lette"
              className="w-12 h-12 rounded-2xl bg-zinc-100 dark:bg-slate-800 hover:bg-zinc-200 dark:hover:bg-slate-700 flex items-center justify-center active:scale-95 transition-transform cursor-pointer select-none"
            >
              <Minus className="w-5 h-5" />
            </button>

            <div className="text-center">
              <div className="font-display text-4xl font-bold tabular-nums">
                {wellness.readingPages}
              </div>
              <div className="text-xs text-zinc-500 dark:text-slate-400">
                pagine lette oggi (tieni premuto per scorrere)
              </div>
            </div>

            <button
              onPointerDown={() => startLongPress(1)}
              onPointerUp={stopLongPress}
              onPointerLeave={stopLongPress}
              onPointerCancel={stopLongPress}
              aria-label="Aumenta pagine lette"
              className="w-12 h-12 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer select-none"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs tabular-nums">
              <span className="text-zinc-500 dark:text-slate-400">Progresso giornaliero</span>
              <span className="font-semibold">{readingPct}%</span>
            </div>
            <div className="h-2 rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full rounded-full bg-amber-500 transition-all duration-300"
                style={{ width: `${readingPct}%` }}
              />
            </div>
          </div>
        </section>

        <section className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Footprints className="w-4 h-4 text-emerald-500" />
              <h2 className="font-display text-lg font-semibold">Passi Giornalieri</h2>
            </div>
            <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-slate-400">
              Target {wellness.stepsGoal.toLocaleString('it-IT')}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="relative w-28 h-28 flex items-center justify-center shrink-0">
              <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                <circle
                  cx="50"
                  cy="50"
                  r="44"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="8"
                  className="text-zinc-100 dark:text-slate-800"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="44"
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                  className="transition-all duration-300"
                />
              </svg>
              <span className="absolute font-mono text-sm font-bold tabular-nums">
                {stepsPct}%
              </span>
            </div>

            <div className="flex-1 space-y-3">
              <div>
                <div className="font-display text-3xl font-bold tabular-nums">
                  {wellness.steps.toLocaleString('it-IT')}
                </div>
                <div className="text-xs text-zinc-500 dark:text-slate-400">
                  passi registrati oggi
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => updateWellness({ steps: wellness.steps + 1000 })}
                  className="flex-1 min-h-[42px] px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold cursor-pointer"
                >
                  + 1.000
                </button>
                <button
                  onClick={() => updateWellness({ steps: 0 })}
                  className="min-h-[42px] px-3 py-2 rounded-xl border border-zinc-200 dark:border-slate-700 text-xs font-medium text-zinc-600 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-800 inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Third Row: Quick Workout & Guided Breathing */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Dumbbell className="w-4 h-4 text-rose-500" />
              <h2 className="font-display text-lg font-semibold">Quick Workout</h2>
            </div>
            <span className="text-xs font-mono tabular-nums text-zinc-500 dark:text-slate-400">
              Oggi: {wellness.workoutMinutesToday} min
            </span>
          </div>

          <div className="flex items-center gap-2">
            {[5, 10, 15, 20].map((min) => (
              <button
                key={min}
                onClick={() => {
                  setWorkoutRunning(false);
                  setWorkoutPresetMin(min);
                  setWorkoutSecondsLeft(min * 60);
                }}
                className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  workoutPresetMin === min
                    ? 'bg-rose-500/15 border-rose-500/40 text-rose-600 dark:text-rose-300'
                    : 'border-zinc-200 dark:border-slate-800 text-zinc-500 dark:text-slate-400'
                }`}
              >
                {min} min
              </button>
            ))}
          </div>

          <div className="flex items-center justify-between p-4 rounded-2xl bg-zinc-50 dark:bg-slate-900/60 border border-zinc-200/60 dark:border-slate-800">
            <div className="font-mono text-3xl font-bold tabular-nums">
              {formatTimer(workoutSecondsLeft)}
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setWorkoutRunning((r) => !r)}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {workoutRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{workoutRunning ? 'Pausa' : 'Avvia'}</span>
              </button>
              <button
                onClick={() => {
                  setWorkoutRunning(false);
                  setWorkoutSecondsLeft(workoutPresetMin * 60);
                }}
                className="min-h-[42px] px-3 py-2 rounded-xl border border-zinc-200 dark:border-slate-700 text-xs cursor-pointer"
                aria-label="Reset timer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </section>

        <section className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wind className="w-4 h-4 text-violet-500" />
              <h2 className="font-display text-lg font-semibold">Respirazione Guidata (4–4)</h2>
            </div>
            <span className="text-xs text-zinc-500 dark:text-slate-400">
              Reset sistema nervoso
            </span>
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="relative w-32 h-32 flex items-center justify-center mx-auto sm:mx-0">
              <div
                className={`w-24 h-24 rounded-full bg-gradient-to-br from-violet-500/30 to-sky-400/30 border border-violet-400/50 flex flex-col items-center justify-center transition-transform duration-[4000ms] ease-in-out ${
                  breathingActive && breathPhase === 'Inspira' ? 'scale-125' : 'scale-90'
                }`}
              >
                <span className="text-xs font-semibold text-violet-700 dark:text-indigo-200">
                  {breathingActive ? breathPhase : 'Pronto'}
                </span>
                {breathingActive && (
                  <span className="font-mono text-lg font-bold tabular-nums">{breathTick}s</span>
                )}
              </div>
            </div>

            <div className="flex-1 space-y-3">
              <p className="text-xs text-zinc-600 dark:text-slate-300 leading-relaxed">
                4 secondi inspira dal naso, 4 secondi espira lentamente. Ottimo prima di una sessione di Deep Work.
              </p>
              <button
                onClick={() => {
                  if (breathingActive) {
                    setBreathingActive(false);
                  } else {
                    setBreathPhase('Inspira');
                    setBreathTick(4);
                    setBreathingActive(true);
                  }
                }}
                className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-violet-600 dark:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
              >
                {breathingActive ? 'Ferma sessione' : 'Inizia respirazione'}
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
