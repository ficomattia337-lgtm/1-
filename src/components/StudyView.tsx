import React, { useEffect, useState } from 'react';
import {
  GraduationCap,
  Play,
  Pause,
  RotateCcw,
  Plus,
  CheckCircle2,
  Circle,
  Trash2,
  BookOpen,
  Clock,
} from 'lucide-react';
import { AppState, StudyCourse } from '../types/os';

interface StudyViewProps {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
}

export const StudyView: React.FC<StudyViewProps> = ({ state, onUpdateState }) => {
  const { study } = state;

  // Pomodoro Timer
  const [presetMin, setPresetMin] = useState<25 | 50>(25);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);

  // Add Course Form
  const [addingCourse, setAddingCourse] = useState(false);
  const [courseTitle, setCourseTitle] = useState('');
  const [courseCat, setCourseCat] = useState('Tecnologia');
  const [courseGoal, setCourseGoal] = useState('');

  // Add Review Item
  const [newReviewTopic, setNewReviewTopic] = useState('');

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          onUpdateState((s) => ({
            ...s,
            study: {
              ...s.study,
              weeklyStudyMinutes: s.study.weeklyStudyMinutes + presetMin,
              sessionsCompletedThisWeek: s.study.sessionsCompletedThisWeek + 1,
            },
          }));
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, presetMin, onUpdateState]);

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const logManualSession = (minutes: number) => {
    onUpdateState((prev) => ({
      ...prev,
      study: {
        ...prev.study,
        weeklyStudyMinutes: prev.study.weeklyStudyMinutes + minutes,
        sessionsCompletedThisWeek: prev.study.sessionsCompletedThisWeek + 1,
      },
    }));
  };

  const handleAddCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!courseTitle.trim()) return;
    const item: StudyCourse = {
      id: `st-${Date.now()}`,
      title: courseTitle.trim(),
      category: courseCat.trim() || 'Generale',
      progress: 0,
      status: 'Da iniziare',
      readingGoal: courseGoal.trim() || '25 min di studio al giorno',
    };
    onUpdateState((prev) => ({
      ...prev,
      study: { ...prev.study, courses: [item, ...prev.study.courses] },
    }));
    setCourseTitle('');
    setCourseGoal('');
    setAddingCourse(false);
  };

  const updateCourse = (id: string, patch: Partial<StudyCourse>) => {
    onUpdateState((prev) => ({
      ...prev,
      study: {
        ...prev.study,
        courses: prev.study.courses.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      },
    }));
  };

  const deleteCourse = (id: string) => {
    onUpdateState((prev) => ({
      ...prev,
      study: {
        ...prev.study,
        courses: prev.study.courses.filter((c) => c.id !== id),
      },
    }));
  };

  const handleAddReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReviewTopic.trim()) return;
    onUpdateState((prev) => ({
      ...prev,
      study: {
        ...prev.study,
        reviewChecklist: [
          ...prev.study.reviewChecklist,
          { id: `rev-${Date.now()}`, topic: newReviewTopic.trim(), done: false },
        ],
      },
    }));
    setNewReviewTopic('');
  };

  const hoursStudied = (study.weeklyStudyMinutes / 60).toFixed(1);

  return (
    <div className="space-y-6">
      {/* Header & Weekly Study KPI */}
      <section className="rounded-2xl p-5 md:p-6 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
          <div className="md:col-span-2 space-y-1.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-violet-600 dark:text-indigo-400">
              <GraduationCap className="w-4 h-4" />
              <span>Studio & Apprendimento Continuo</span>
            </div>
            <h1 className="font-display text-2xl font-bold">
              Corsi, Sessioni Pomodoro & Ripassi
            </h1>
            <p className="text-sm text-zinc-600 dark:text-slate-300">
              Organizza materie, monitora le ore studiate nella settimana e fissa i concetti chiave con appunti e checklist di ripasso.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-slate-900/70 border border-zinc-200/70 dark:border-slate-800">
              <div className="text-xs text-zinc-500 dark:text-slate-400">Ore settimana</div>
              <div className="mt-1 font-display text-2xl font-bold tabular-nums text-violet-600 dark:text-indigo-400">
                {hoursStudied}h
              </div>
              <div className="text-[11px] text-zinc-500 dark:text-slate-400 tabular-nums">
                {study.weeklyStudyMinutes} min totali
              </div>
            </div>
            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-slate-900/70 border border-zinc-200/70 dark:border-slate-800">
              <div className="text-xs text-zinc-500 dark:text-slate-400">Sessioni</div>
              <div className="mt-1 font-display text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                {study.sessionsCompletedThisWeek}
              </div>
              <div className="text-[11px] text-zinc-500 dark:text-slate-400">completate 7g</div>
            </div>
          </div>
        </div>
      </section>

      {/* Pomodoro Tracker + Notes & Review Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-violet-500" />
              <h2 className="font-display text-lg font-semibold">Timer Sessione Studio</h2>
            </div>
            <span className="text-xs text-zinc-500 dark:text-slate-400">Metodo Pomodoro</span>
          </div>

          <div className="flex items-center gap-2">
            {([25, 50] as const).map((min) => (
              <button
                key={min}
                onClick={() => {
                  setRunning(false);
                  setPresetMin(min);
                  setSecondsLeft(min * 60);
                }}
                className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                  presetMin === min
                    ? 'bg-violet-600/15 dark:bg-indigo-500/20 border-violet-500/40 text-violet-700 dark:text-indigo-200'
                    : 'border-zinc-200 dark:border-slate-800 text-zinc-500 dark:text-slate-400'
                }`}
              >
                Pomodoro {min} min
              </button>
            ))}
          </div>

          <div className="p-5 rounded-2xl bg-zinc-50 dark:bg-slate-900/60 border border-zinc-200/70 dark:border-slate-800 text-center space-y-4">
            <div className="font-mono text-4xl font-bold tabular-nums">
              {formatTimer(secondsLeft)}
            </div>
            <div className="flex items-center justify-center gap-2">
              <button
                onClick={() => setRunning((r) => !r)}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-violet-600 dark:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{running ? 'Pausa' : 'Avvia'}</span>
              </button>
              <button
                onClick={() => {
                  setRunning(false);
                  setSecondsLeft(presetMin * 60);
                }}
                aria-label="Reset timer studio"
                className="min-h-[42px] px-3 py-2 rounded-xl border border-zinc-200 dark:border-slate-700 text-xs cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                onClick={() => logManualSession(presetMin)}
                className="min-h-[42px] px-3 py-2 rounded-xl bg-emerald-600/15 text-emerald-700 dark:text-emerald-300 text-xs font-semibold cursor-pointer"
              >
                + Registra {presetMin}m
              </button>
            </div>
          </div>

          {/* Review Checklist */}
          <div className="pt-2 space-y-3">
            <div className="text-xs font-semibold text-zinc-500 dark:text-slate-400">
              Checklist Ripassi
            </div>
            <form onSubmit={handleAddReview} className="flex gap-2">
              <input
                type="text"
                value={newReviewTopic}
                onChange={(e) => setNewReviewTopic(e.target.value)}
                placeholder="Argomento da ripassare..."
                className="flex-1 px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 outline-none"
              />
              <button
                type="submit"
                className="px-3 py-2 rounded-xl bg-zinc-900 dark:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
              >
                +
              </button>
            </form>
            <div className="space-y-1.5">
              {study.reviewChecklist.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 p-2 rounded-xl bg-zinc-50/70 dark:bg-slate-900/40"
                >
                  <button
                    onClick={() =>
                      onUpdateState((prev) => ({
                        ...prev,
                        study: {
                          ...prev.study,
                          reviewChecklist: prev.study.reviewChecklist.map((r) =>
                            r.id === item.id ? { ...r, done: !r.done } : r
                          ),
                        },
                      }))
                    }
                    className="flex items-center gap-2 text-left text-xs flex-1 cursor-pointer"
                  >
                    {item.done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                    ) : (
                      <Circle className="w-4 h-4 text-zinc-400 shrink-0" />
                    )}
                    <span className={item.done ? 'line-through opacity-60' : ''}>
                      {item.topic}
                    </span>
                  </button>
                  <button
                    onClick={() =>
                      onUpdateState((prev) => ({
                        ...prev,
                        study: {
                          ...prev.study,
                          reviewChecklist: prev.study.reviewChecklist.filter(
                            (r) => r.id !== item.id
                          ),
                        },
                      }))
                    }
                    aria-label="Rimuovi ripasso"
                    className="p-1 text-zinc-400 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Right: Study Notes & Courses */}
        <section className="lg:col-span-7 space-y-6">
          {/* Synthesis Notes */}
          <div className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-3">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-amber-500" />
              <h2 className="font-display text-base font-semibold">
                Note Sintetiche & Obiettivi di Lettura
              </h2>
            </div>
            <textarea
              rows={4}
              value={study.studyNotes}
              onChange={(e) =>
                onUpdateState((prev) => ({
                  ...prev,
                  study: { ...prev.study, studyNotes: e.target.value },
                }))
              }
              placeholder="Annota sintesi dei capitoli, formule, citazioni o domande aperte..."
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-zinc-50 dark:bg-slate-900/60 border border-zinc-200 dark:border-slate-800 outline-none focus:border-violet-400 resize-none"
            />
          </div>

          {/* Courses / Subjects List */}
          <div className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold">Materie, Corsi & Argomenti</h2>
                <p className="text-xs text-zinc-500 dark:text-slate-400">
                  Trascina la barra per aggiornare l&apos;avanzamento di ogni percorso
                </p>
              </div>
              <button
                onClick={() => setAddingCourse((v) => !v)}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 rounded-xl bg-violet-600 dark:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Nuova materia</span>
              </button>
            </div>

            {addingCourse && (
              <form
                onSubmit={handleAddCourse}
                className="p-4 rounded-xl bg-zinc-50 dark:bg-slate-900/60 border border-zinc-200 dark:border-slate-800 space-y-2.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={courseTitle}
                    onChange={(e) => setCourseTitle(e.target.value)}
                    placeholder="Nome corso o materia..."
                    className="sm:col-span-2 px-3 py-2 text-xs rounded-xl bg-white dark:bg-[#121622] border border-zinc-200 dark:border-slate-700 outline-none"
                    required
                  />
                  <input
                    type="text"
                    value={courseCat}
                    onChange={(e) => setCourseCat(e.target.value)}
                    placeholder="Categoria (es. Lingue)"
                    className="px-3 py-2 text-xs rounded-xl bg-white dark:bg-[#121622] border border-zinc-200 dark:border-slate-700 outline-none"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={courseGoal}
                    onChange={(e) => setCourseGoal(e.target.value)}
                    placeholder="Obiettivo lettura / pratica (es. 2 moduli a settimana)..."
                    className="flex-1 px-3 py-2 text-xs rounded-xl bg-white dark:bg-[#121622] border border-zinc-200 dark:border-slate-700 outline-none"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    Salva
                  </button>
                </div>
              </form>
            )}

            {study.courses.length === 0 ? (
              <p className="text-xs text-zinc-500 dark:text-slate-400 py-4 text-center">
                Nessuna materia inserita. Aggiungi il primo corso o argomento di studio.
              </p>
            ) : (
              <div className="space-y-3">
                {study.courses.map((course) => (
                  <div
                    key={course.id}
                    className="p-4 rounded-xl bg-zinc-50/70 dark:bg-slate-900/50 border border-zinc-200/70 dark:border-slate-800 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-zinc-900 dark:text-slate-100">
                          {course.title}
                        </div>
                        <div className="text-xs text-zinc-500 dark:text-slate-400">
                          {course.category} · {course.readingGoal}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <select
                          value={course.status}
                          onChange={(e) => {
                            const status = e.target.value as StudyCourse['status'];
                            updateCourse(course.id, {
                              status,
                              progress: status === 'Completato' ? 100 : course.progress,
                            });
                          }}
                          className="px-2.5 py-1 text-xs rounded-lg bg-white dark:bg-[#121622] border border-zinc-200 dark:border-slate-700"
                        >
                          <option value="Da iniziare">Da iniziare</option>
                          <option value="In corso">In corso</option>
                          <option value="Completato">Completato</option>
                        </select>
                        <button
                          onClick={() => deleteCourse(course.id)}
                          aria-label="Rimuovi materia"
                          className="p-1 text-zinc-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={course.progress}
                        onChange={(e) => {
                          const p = Number(e.target.value);
                          updateCourse(course.id, {
                            progress: p,
                            status: p === 100 ? 'Completato' : p === 0 ? 'Da iniziare' : 'In corso',
                          });
                        }}
                        className="flex-1 os-slider rounded-full"
                        style={{
                          background: `linear-gradient(to right, #7C3AED ${course.progress}%, rgba(148,163,184,0.25) ${course.progress}%)`,
                        }}
                      />
                      <span className="font-mono text-xs font-semibold tabular-nums w-10 text-right">
                        {course.progress}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
