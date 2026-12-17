import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Circle,
  Clock,
  Edit3,
  Check,
  Plus,
  ShieldAlert,
  Smile,
  Meh,
  Frown,
  BatteryCharging,
  Sun,
  ArrowRight,
  Pill,
  Heart,
  Star,
  CalendarHeart,
  Trash2,
  Sparkles,
  Timer,
  Play,
  Pause,
  RotateCcw,
  TrendingUp,
} from 'lucide-react';
import {
  AppState,
  LovedPerson,
  LovedRelation,
  MoodLevel,
  NavSection,
  ScheduleBlock,
} from '../types/os';
import { formatISODate } from '../data/mockData';
import {
  computeDailyDisciplineScore,
  computeWeeklyDisciplineScore,
  getItalianGreeting,
} from '../utils/metrics';

interface TodayDashboardProps {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
  onNavigate: (section: NavSection) => void;
}

const MOOD_OPTIONS: {
  id: MoodLevel;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'ottimo', label: 'Ottimo', icon: Sun },
  { id: 'buono', label: 'Buono', icon: Smile },
  { id: 'neutro', label: 'Neutro', icon: Meh },
  { id: 'stanco', label: 'Stanco', icon: BatteryCharging },
  { id: 'giu', label: 'Giù', icon: Frown },
];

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

const ZODIAC_THOUGHTS: Record<string, string> = {
  Bilancia: 'Cerca equilibrio tra azione e silenzio: una decisione chiara oggi vale più di dieci bozze.',
  Ariete: 'Incanala lo slancio iniziale in un singolo blocco di lavoro profondo prima di mezzogiorno.',
  Toro: 'La costanza lenta batte sempre la fretta: proteggi i tuoi ritmi fisici e il buon cibo.',
  Gemelli: 'Riduci le schede aperte e scegli una conversazione autentica invece di cinque messaggi veloci.',
  Cancro: 'Proteggi il tuo spazio emotivo: dire un no gentile oggi ti regalerà energia domani.',
  Leone: 'Guidare significa prima di tutto mantenere le promesse fatte a te stesso.',
  Vergine: 'Non lasciare che il perfezionismo blocchi il progresso: basta chiudere l’1% oggi.',
  Scorpione: 'Osserva ciò che ti drena attenzione e taglialo senza esitazioni.',
  Sagittario: 'L’orizzonte si allarga quando impari qualcosa di nuovo per venti minuti.',
  Capricorno: 'Ogni mattoncino posato con disciplina oggi costruisce la libertà di domani.',
  Acquario: 'Un’idea originale ha bisogno di struttura pratica per diventare reale.',
  Pesci: 'Concediti dieci minuti di pausa senza schermi per ritrovare chiarezza.',
};

export const TodayDashboard: React.FC<TodayDashboardProps> = ({
  state,
  onUpdateState,
  onNavigate,
}) => {
  const [editingMotto, setEditingMotto] = useState(false);
  const [mottoDraft, setMottoDraft] = useState(state.profile.motto);
  const [addingBlock, setAddingBlock] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newStart, setNewStart] = useState('16:30');
  const [newEnd, setNewEnd] = useState('17:30');
  const [newType, setNewType] = useState<ScheduleBlock['type']>('focus');

  // People I Love editable state
  const [addingPerson, setAddingPerson] = useState(false);
  const [personName, setPersonName] = useState('');
  const [personRelation, setPersonRelation] = useState<LovedRelation>('Famiglia');
  const [personNote, setPersonNote] = useState('');
  const [editingPersonId, setEditingPersonId] = useState<string | null>(null);

  // Dashboard Focus Timer (25 / 50 min)
  const [focusPreset, setFocusPreset] = useState<25 | 50>(25);
  const [focusSeconds, setFocusSeconds] = useState(25 * 60);
  const [focusRunning, setFocusRunning] = useState(false);

  useEffect(() => {
    if (!focusRunning) return;
    const id = window.setInterval(() => {
      setFocusSeconds((prev) => {
        if (prev <= 1) {
          setFocusRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusRunning]);

  const formatTimer = (sec: number) => {
    const m = String(Math.floor(sec / 60)).padStart(2, '0');
    const s = String(sec % 60).padStart(2, '0');
    return `${m}:${s}`;
  };

  const todayIso = formatISODate(new Date());
  const dailyScore = computeDailyDisciplineScore(state, todayIso);
  const weeklyScore = computeWeeklyDisciplineScore(state);
  const roughMode = state.profile.roughDayMode;

  const visibleSchedule = roughMode
    ? state.schedule.filter((b) => b.minimumDayEssential)
    : state.schedule;

  const timedBlocks = visibleSchedule.filter((b) => b.type !== 'anytime');
  const anytimeBlocks = visibleSchedule.filter((b) => b.type === 'anytime');

  const visibleHabits = roughMode
    ? state.habits.filter((h) => h.minimumDayEssential)
    : state.habits;

  const completedTasksCount = visibleSchedule.filter((s) => s.completed).length;

  const saveMotto = () => {
    const trimmed = mottoDraft.trim();
    if (trimmed) {
      onUpdateState((prev) => ({
        ...prev,
        profile: { ...prev.profile, motto: trimmed },
      }));
    }
    setEditingMotto(false);
  };

  const toggleRoughDay = () => {
    onUpdateState((prev) => ({
      ...prev,
      profile: { ...prev.profile, roughDayMode: !prev.profile.roughDayMode },
    }));
  };

  const toggleBlock = (id: string) => {
    onUpdateState((prev) => ({
      ...prev,
      schedule: prev.schedule.map((b) =>
        b.id === id ? { ...b, completed: !b.completed } : b
      ),
    }));
  };

  const addScheduleBlock = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const item: ScheduleBlock = {
      id: `sch-${Date.now()}`,
      timeStart: newType === 'anytime' ? 'Anytime' : newStart,
      timeEnd: newType === 'anytime' ? '' : newEnd,
      title: newTitle.trim(),
      type: newType,
      completed: false,
      minimumDayEssential: newType === 'focus',
    };
    onUpdateState((prev) => ({
      ...prev,
      schedule: [...prev.schedule, item],
    }));
    setNewTitle('');
    setAddingBlock(false);
  };

  const toggleTodayHabit = (habitId: string) => {
    onUpdateState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) =>
        h.id === habitId
          ? {
              ...h,
              completions: {
                ...h.completions,
                [todayIso]: !h.completions[todayIso],
              },
            }
          : h
      ),
    }));
  };

  const toggleSupplement = (supId: string) => {
    onUpdateState((prev) => ({
      ...prev,
      supplements: prev.supplements.map((s) =>
        s.id === supId ? { ...s, takenToday: !s.takenToday } : s
      ),
    }));
  };

  const handleSavePerson = (e: React.FormEvent) => {
    e.preventDefault();
    if (!personName.trim()) return;

    if (editingPersonId) {
      onUpdateState((prev) => ({
        ...prev,
        lovedPeople: prev.lovedPeople.map((p) =>
          p.id === editingPersonId
            ? {
                ...p,
                name: personName.trim(),
                relation: personRelation,
                nextGesture: personNote.trim() || 'Messaggio rapido',
              }
            : p
        ),
      }));
    } else {
      const newPerson: LovedPerson = {
        id: `ppl-${Date.now()}`,
        name: personName.trim(),
        relation: personRelation,
        lastContactDaysAgo: 0,
        lastContactDate: todayIso,
        nextGesture: personNote.trim() || 'Chiamata o caffè insieme',
      };
      onUpdateState((prev) => ({
        ...prev,
        lovedPeople: [...prev.lovedPeople, newPerson],
      }));
    }

    setPersonName('');
    setPersonNote('');
    setEditingPersonId(null);
    setAddingPerson(false);
  };

  const startEditPerson = (p: LovedPerson) => {
    setEditingPersonId(p.id);
    setPersonName(p.name);
    setPersonRelation(p.relation);
    setPersonNote(p.nextGesture);
    setAddingPerson(true);
  };

  const deletePerson = (id: string) => {
    onUpdateState((prev) => ({
      ...prev,
      lovedPeople: prev.lovedPeople.filter((p) => p.id !== id),
    }));
  };

  const formattedDate = new Intl.DateTimeFormat('it-IT', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());

  return (
    <div className="space-y-6">
      {/* Hero Greeting + Rough Day Toggle */}
      <section className="rounded-2xl p-5 md:p-6 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 backdrop-blur-md">
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="text-xs font-medium text-zinc-500 dark:text-slate-400 capitalize">
              {formattedDate}
            </div>
            <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-zinc-900 dark:text-slate-50">
              {getItalianGreeting(state.profile.name)}
            </h1>

            {editingMotto ? (
              <div className="flex items-center gap-2 pt-1">
                <input
                  type="text"
                  value={mottoDraft}
                  onChange={(e) => setMottoDraft(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && saveMotto()}
                  className="flex-1 px-3 py-1.5 text-sm rounded-xl bg-zinc-100 dark:bg-slate-800 border border-zinc-300 dark:border-slate-700 outline-none"
                  autoFocus
                />
                <button
                  onClick={saveMotto}
                  className="min-h-[36px] px-3 rounded-xl bg-violet-600 dark:bg-indigo-500 text-white text-xs font-medium flex items-center gap-1 cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  Salva
                </button>
              </div>
            ) : (
              <div className="flex items-start gap-2">
                <p className="text-sm text-zinc-600 dark:text-slate-300 leading-relaxed">
                  &ldquo;{state.profile.motto}&rdquo;
                </p>
                <button
                  onClick={() => {
                    setMottoDraft(state.profile.motto);
                    setEditingMotto(true);
                  }}
                  aria-label="Modifica motto del giorno"
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-slate-200 hover:bg-zinc-100 dark:hover:bg-slate-800 transition-colors shrink-0 cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={toggleRoughDay}
              className={`inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                roughMode
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-700 dark:text-amber-300'
                  : 'bg-zinc-50 dark:bg-slate-800/60 border-zinc-200 dark:border-slate-700 text-zinc-700 dark:text-slate-300 hover:bg-zinc-100 dark:hover:bg-slate-800'
              }`}
            >
              <ShieldAlert className="w-4 h-4" />
              <span>{roughMode ? 'Minimum Day Attivo' : 'Rough Day / Minimum'}</span>
            </button>
          </div>
        </div>

        {roughMode && (
          <div className="mt-4 pt-3 border-t border-amber-500/20 text-xs text-amber-700 dark:text-amber-300">
            Modalità Giornata Difficile attiva: mostriamo solo le abitudini e i blocchi essenziali per proteggere la tua costanza senza sovraccaricarti.
          </div>
        )}
      </section>

      {/* Top KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl p-4 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80">
          <div className="text-xs text-zinc-500 dark:text-slate-400">1% Meglio Oggi</div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="font-display text-2xl font-bold tabular-nums text-violet-700 dark:text-indigo-400">
              {dailyScore}%
            </span>
            <span className="text-xs text-zinc-500 dark:text-slate-400 tabular-nums">
              {visibleHabits.filter((h) => h.completions[todayIso]).length}/{visibleHabits.length} abitudini
            </span>
          </div>
          <div className="mt-3 h-1.5 rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-violet-500 to-rose-500 dark:from-indigo-500 dark:to-violet-400 transition-all duration-300"
              style={{ width: `${dailyScore}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl p-4 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80">
          <div className="text-xs text-zinc-500 dark:text-slate-400">Settimana in corso</div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="font-display text-2xl font-bold tabular-nums">{weeklyScore}%</span>
            <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
              Costanza 7g
            </span>
          </div>
          <div className="mt-3 h-1.5 rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${weeklyScore}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl p-4 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80">
          <div className="text-xs text-zinc-500 dark:text-slate-400">Agenda completata</div>
          <div className="mt-1.5 flex items-baseline justify-between">
            <span className="font-display text-2xl font-bold tabular-nums">
              {completedTasksCount}/{visibleSchedule.length}
            </span>
            <span className="text-xs text-zinc-500 dark:text-slate-400">blocchi oggi</span>
          </div>
          <div className="mt-3 h-1.5 rounded-full bg-zinc-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-sky-500 transition-all duration-300"
              style={{
                width: `${
                  visibleSchedule.length === 0
                    ? 0
                    : Math.round((completedTasksCount / visibleSchedule.length) * 100)
                }%`,
              }}
            />
          </div>
        </div>

        <button
          onClick={() => onNavigate('wellness')}
          className="rounded-2xl p-4 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 text-left hover:border-violet-400/50 dark:hover:border-indigo-500/50 transition-colors cursor-pointer"
        >
          <div className="text-xs text-zinc-500 dark:text-slate-400 flex items-center justify-between">
            <span>Benessere oggi</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </div>
          <div className="mt-1.5 font-display text-2xl font-bold tabular-nums">
            {state.wellness.sleepHours}h{' '}
            <span className="text-xs font-normal text-zinc-500 dark:text-slate-400">sonno</span>
          </div>
          <div className="mt-2.5 text-xs text-zinc-500 dark:text-slate-400 tabular-nums truncate">
            {(state.wellness.waterMl / 1000).toFixed(1)} L acqua · {state.wellness.steps.toLocaleString('it-IT')} passi
          </div>
        </button>
      </section>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Operational Agenda, Today Habits & Optional Focus/1%/Gratitude */}
        <div className="lg:col-span-7 space-y-6">
          {/* Optional: 1% di Oggi single-line prompt */}
          {state.profile.optionalModules.onePercentToday && (
            <div className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-violet-500" />
                <h2 className="font-display text-base font-semibold">1% di Oggi</h2>
              </div>
              <input
                type="text"
                value={state.checkIn.onePercentToday}
                onChange={(e) =>
                  onUpdateState((prev) => ({
                    ...prev,
                    checkIn: { ...prev.checkIn, onePercentToday: e.target.value },
                  }))
                }
                placeholder="Qual è il piccolo miglioramento concreto di oggi?"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-zinc-50 dark:bg-slate-900/60 border border-zinc-200 dark:border-slate-800 outline-none focus:border-violet-400"
              />
            </div>
          )}

          {/* Timeline */}
          <div className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80">
            <div className="flex items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="font-display text-lg font-semibold">Timeline di oggi</h2>
                <p className="text-xs text-zinc-500 dark:text-slate-400">
                  Blocchi orari Focus e impegni operativi
                </p>
              </div>
              <button
                onClick={() => setAddingBlock((v) => !v)}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-medium bg-zinc-100 dark:bg-slate-800 hover:bg-zinc-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Aggiungi blocco</span>
              </button>
            </div>

            {addingBlock && (
              <form
                onSubmit={addScheduleBlock}
                className="mb-4 p-3.5 rounded-xl bg-zinc-50 dark:bg-slate-900/70 border border-zinc-200 dark:border-slate-800 space-y-3"
              >
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="Titolo blocco o attività..."
                  className="w-full px-3 py-2 text-sm rounded-xl bg-white dark:bg-[#121622] border border-zinc-200 dark:border-slate-700 outline-none"
                  required
                />
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={newType}
                    onChange={(e) => setNewType(e.target.value as ScheduleBlock['type'])}
                    className="px-3 py-2 text-xs rounded-xl bg-white dark:bg-[#121622] border border-zinc-200 dark:border-slate-700 outline-none"
                  >
                    <option value="focus">Focus / Deep Work</option>
                    <option value="impegno">Impegno orario</option>
                    <option value="anytime">Attività Anytime</option>
                  </select>
                  {newType !== 'anytime' && (
                    <>
                      <input
                        type="time"
                        value={newStart}
                        onChange={(e) => setNewStart(e.target.value)}
                        className="px-2.5 py-2 text-xs rounded-xl bg-white dark:bg-[#121622] border border-zinc-200 dark:border-slate-700"
                      />
                      <span className="text-xs text-zinc-400">→</span>
                      <input
                        type="time"
                        value={newEnd}
                        onChange={(e) => setNewEnd(e.target.value)}
                        className="px-2.5 py-2 text-xs rounded-xl bg-white dark:bg-[#121622] border border-zinc-200 dark:border-slate-700"
                      />
                    </>
                  )}
                  <button
                    type="submit"
                    className="ml-auto px-4 py-2 rounded-xl text-xs font-semibold bg-violet-600 dark:bg-indigo-500 text-white cursor-pointer"
                  >
                    Salva
                  </button>
                </div>
              </form>
            )}

            {visibleSchedule.length === 0 ? (
              <p className="text-xs text-zinc-500 dark:text-slate-400 py-4 text-center">
                Nessun blocco in agenda per oggi. Aggiungi il primo blocco orario o attività Anytime.
              </p>
            ) : (
              <>
                <div className="divide-y divide-zinc-100 dark:divide-slate-800/80">
                  {timedBlocks.map((block) => (
                    <button
                      key={block.id}
                      onClick={() => toggleBlock(block.id)}
                      className="w-full py-3 flex items-center gap-3 text-left hover:bg-zinc-50/80 dark:hover:bg-slate-800/30 px-2 rounded-xl transition-colors cursor-pointer"
                    >
                      {block.completed ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                      ) : (
                        <Circle className="w-5 h-5 text-zinc-300 dark:text-slate-600 shrink-0" />
                      )}
                      <div className="w-24 shrink-0 text-xs font-mono tabular-nums text-zinc-500 dark:text-slate-400 flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        <span>{block.timeStart}</span>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div
                          className={`text-sm font-medium truncate ${
                            block.completed
                              ? 'line-through text-zinc-400 dark:text-slate-500'
                              : 'text-zinc-900 dark:text-slate-100'
                          }`}
                        >
                          {block.title}
                        </div>
                        <div className="text-xs text-zinc-500 dark:text-slate-400">
                          {block.type === 'focus' ? 'Focus / Deep Work' : 'Impegno'} · {block.timeStart}–{block.timeEnd}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>

                {anytimeBlocks.length > 0 && (
                  <div className="mt-5 pt-4 border-t border-zinc-100 dark:border-slate-800">
                    <div className="text-xs font-semibold text-zinc-500 dark:text-slate-400 mb-2">
                      Attività Anytime
                    </div>
                    <div className="space-y-1">
                      {anytimeBlocks.map((block) => (
                        <button
                          key={block.id}
                          onClick={() => toggleBlock(block.id)}
                          className="w-full py-2.5 px-2 flex items-center gap-3 text-left rounded-xl hover:bg-zinc-50 dark:hover:bg-slate-800/30 transition-colors cursor-pointer"
                        >
                          {block.completed ? (
                            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-zinc-300 dark:text-slate-600 shrink-0" />
                          )}
                          <span
                            className={`text-sm ${
                              block.completed
                                ? 'line-through text-zinc-400 dark:text-slate-500'
                                : 'text-zinc-800 dark:text-slate-200'
                            }`}
                          >
                            {block.title}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Quick Habit Check-in for Today */}
          <div className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="font-display text-lg font-semibold">Check-in Abitudini di Oggi</h2>
                <p className="text-xs text-zinc-500 dark:text-slate-400">
                  Ogni spunta aggiorna in tempo reale la Matrice di Disciplina
                </p>
              </div>
              <button
                onClick={() => onNavigate('discipline')}
                className="text-xs font-medium text-violet-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                Apri Matrice →
              </button>
            </div>
            {visibleHabits.length === 0 ? (
              <p className="text-xs text-zinc-500 dark:text-slate-400 py-3">
                Nessuna abitudine configurata. Aggiungine una nella sezione Disciplina 1%.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {visibleHabits.map((habit) => {
                  const done = Boolean(habit.completions[todayIso]);
                  return (
                    <button
                      key={habit.id}
                      onClick={() => toggleTodayHabit(habit.id)}
                      className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all min-h-[48px] cursor-pointer ${
                        done
                          ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
                          : 'bg-zinc-50/70 dark:bg-slate-900/40 border-zinc-200/80 dark:border-slate-800 hover:border-violet-400/50'
                      }`}
                    >
                      {done ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-zinc-400 dark:text-slate-600 shrink-0" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold truncate">{habit.name}</div>
                        <div className="text-[11px] text-zinc-500 dark:text-slate-400">
                          {habit.category}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Optional: Gratitudine del Giorno */}
          {state.profile.optionalModules.gratitude && (
            <div className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <h2 className="font-display text-base font-semibold">Gratitudine del Giorno</h2>
              </div>
              <div className="space-y-2">
                {[0, 1, 2].map((idx) => (
                  <input
                    key={idx}
                    type="text"
                    value={state.checkIn.gratitudeLines[idx] || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      onUpdateState((prev) => {
                        const updated: [string, string, string] = [
                          prev.checkIn.gratitudeLines[0] || '',
                          prev.checkIn.gratitudeLines[1] || '',
                          prev.checkIn.gratitudeLines[2] || '',
                        ];
                        updated[idx] = val;
                        return {
                          ...prev,
                          checkIn: { ...prev.checkIn, gratitudeLines: updated },
                        };
                      });
                    }}
                    placeholder={`${idx + 1}. Cosa apprezzi oggi...`}
                    className="w-full px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-slate-900/60 border border-zinc-200 dark:border-slate-800 outline-none focus:border-violet-400"
                  />
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Energy/Mood, Focus Timer, A Week Ahead & Optional Editable Modules */}
        <div className="lg:col-span-5 space-y-6">
          {/* Energy & Mood Card */}
          <div className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-5">
            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-display text-base font-semibold">Livello di Energia</h2>
                <span className="font-mono text-sm font-semibold tabular-nums text-violet-600 dark:text-indigo-400">
                  {state.checkIn.energy}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={state.checkIn.energy}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  onUpdateState((prev) => ({
                    ...prev,
                    checkIn: { ...prev.checkIn, energy: val },
                  }));
                }}
                aria-label="Livello di energia"
                className="w-full os-slider rounded-full"
                style={{
                  background: `linear-gradient(to right, #6366F1 ${state.checkIn.energy}%, rgba(148,163,184,0.25) ${state.checkIn.energy}%)`,
                }}
              />
              <div className="flex justify-between text-[11px] text-zinc-400 dark:text-slate-500 mt-1">
                <span>Riserva bassa</span>
                <span>Bilanciata</span>
                <span>Massima spinta</span>
              </div>
            </div>

            <div className="pt-4 border-t border-zinc-100 dark:border-slate-800">
              <div className="text-sm font-semibold mb-2.5">Umore / Mood Counter</div>
              <div className="grid grid-cols-5 gap-1.5">
                {MOOD_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = state.checkIn.mood === opt.id;
                  return (
                    <button
                      key={opt.id}
                      onClick={() =>
                        onUpdateState((prev) => ({
                          ...prev,
                          checkIn: { ...prev.checkIn, mood: opt.id },
                        }))
                      }
                      className={`flex flex-col items-center justify-center py-2.5 px-1 rounded-xl border text-center transition-all cursor-pointer min-h-[56px] ${
                        active
                          ? 'bg-violet-600/10 dark:bg-indigo-500/20 border-violet-500 dark:border-indigo-400 text-violet-700 dark:text-indigo-200'
                          : 'border-zinc-200/80 dark:border-slate-800 text-zinc-500 dark:text-slate-400 hover:bg-zinc-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <Icon className="w-4 h-4 mb-1" />
                      <span className="text-[11px] font-medium">{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              <textarea
                rows={2}
                value={state.checkIn.moodNote}
                onChange={(e) =>
                  onUpdateState((prev) => ({
                    ...prev,
                    checkIn: { ...prev.checkIn, moodNote: e.target.value },
                  }))
                }
                placeholder="Nota rapida su come ti senti oggi..."
                className="mt-3 w-full px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-slate-900/60 border border-zinc-200 dark:border-slate-800 outline-none focus:border-violet-400 dark:focus:border-indigo-500 resize-none"
              />
            </div>
          </div>

          {/* Optional: Dashboard Focus Timer */}
          {state.profile.optionalModules.focusTimer && (
            <div className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Timer className="w-4 h-4 text-violet-500" />
                  <h2 className="font-display text-base font-semibold">Focus Timer</h2>
                </div>
                <div className="flex items-center gap-1">
                  {([25, 50] as const).map((m) => (
                    <button
                      key={m}
                      onClick={() => {
                        setFocusRunning(false);
                        setFocusPreset(m);
                        setFocusSeconds(m * 60);
                      }}
                      className={`px-2 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                        focusPreset === m
                          ? 'bg-violet-600 dark:bg-indigo-500 text-white'
                          : 'bg-zinc-100 dark:bg-slate-800 text-zinc-500'
                      }`}
                    >
                      {m}m
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl bg-zinc-50 dark:bg-slate-900/60 border border-zinc-200/70 dark:border-slate-800">
                <span className="font-mono text-2xl font-bold tabular-nums">
                  {formatTimer(focusSeconds)}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setFocusRunning((r) => !r)}
                    className="px-3.5 py-2 rounded-xl bg-violet-600 dark:bg-indigo-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {focusRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{focusRunning ? 'Pausa' : 'Avvia'}</span>
                  </button>
                  <button
                    onClick={() => {
                      setFocusRunning(false);
                      setFocusSeconds(focusPreset * 60);
                    }}
                    aria-label="Reset Focus Timer"
                    className="p-2 rounded-xl border border-zinc-200 dark:border-slate-700 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* A Week Ahead */}
          <div className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold">A Week Ahead</h2>
              <button
                onClick={() => onNavigate('goals')}
                className="text-xs font-medium text-violet-600 dark:text-indigo-400 hover:underline cursor-pointer"
              >
                Obiettivi →
              </button>
            </div>
            <p className="text-xs text-zinc-500 dark:text-slate-400">
              Prossimi impegni e micro-azioni chiave della settimana
            </p>
            {state.goals.length === 0 ? (
              <p className="text-xs text-zinc-500 dark:text-slate-400">
                Nessun obiettivo impostato al momento.
              </p>
            ) : (
              <div className="space-y-2 pt-1">
                {state.goals.slice(0, 3).map((g) => (
                  <div
                    key={g.id}
                    className="p-3 rounded-xl bg-zinc-50/80 dark:bg-slate-900/50 border border-zinc-200/60 dark:border-slate-800/80"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-zinc-800 dark:text-slate-200 truncate">
                        {g.title}
                      </span>
                      <span className="font-mono tabular-nums text-violet-600 dark:text-indigo-400 shrink-0">
                        {g.progress}%
                      </span>
                    </div>
                    <div className="mt-1 text-[11px] text-zinc-500 dark:text-slate-400">
                      Focus: {g.weeklyFocusAction}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Optional: Supplements */}
          {state.profile.optionalModules.supplements && (
            <div className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Pill className="w-4 h-4 text-emerald-500" />
                  <h2 className="font-display text-base font-semibold">Integratori & Vitamine</h2>
                </div>
                <span className="text-xs text-zinc-500 dark:text-slate-400 tabular-nums">
                  {state.supplements.filter((s) => s.takenToday).length}/{state.supplements.length}
                </span>
              </div>
              <div className="space-y-2">
                {state.supplements.map((sup) => (
                  <button
                    key={sup.id}
                    onClick={() => toggleSupplement(sup.id)}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl bg-zinc-50/70 dark:bg-slate-900/50 border border-zinc-200/60 dark:border-slate-800 hover:border-emerald-500/40 text-left cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      {sup.takenToday ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                      ) : (
                        <Circle className="w-4 h-4 text-zinc-400 shrink-0" />
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">
                          {sup.name} · {sup.dosage}
                        </div>
                        <div className="text-[11px] text-zinc-500 dark:text-slate-400">
                          {sup.timeOfDay}
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Optional: Editable People I Love */}
          {state.profile.optionalModules.people && (
            <div className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Heart className="w-4 h-4 text-rose-500" />
                  <h2 className="font-display text-base font-semibold">People I Love · Relazioni</h2>
                </div>
                <button
                  onClick={() => {
                    setEditingPersonId(null);
                    setPersonName('');
                    setPersonNote('');
                    setAddingPerson((v) => !v);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-zinc-100 dark:bg-slate-800 hover:bg-zinc-200 dark:hover:bg-slate-700 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Aggiungi</span>
                </button>
              </div>

              {addingPerson && (
                <form
                  onSubmit={handleSavePerson}
                  className="p-3 rounded-xl bg-zinc-50 dark:bg-slate-900/60 border border-zinc-200 dark:border-slate-800 space-y-2"
                >
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={personName}
                      onChange={(e) => setPersonName(e.target.value)}
                      placeholder="Nome..."
                      className="flex-1 px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-[#121622] border border-zinc-200 dark:border-slate-700 outline-none"
                      required
                    />
                    <select
                      value={personRelation}
                      onChange={(e) => setPersonRelation(e.target.value as LovedRelation)}
                      className="px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-[#121622] border border-zinc-200 dark:border-slate-700"
                    >
                      <option value="Famiglia">Famiglia</option>
                      <option value="Partner">Partner</option>
                      <option value="Amici">Amici</option>
                      <option value="Altro">Altro</option>
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={personNote}
                      onChange={(e) => setPersonNote(e.target.value)}
                      placeholder="Nota breve o prossimo gesto..."
                      className="flex-1 px-2.5 py-1.5 text-xs rounded-lg bg-white dark:bg-[#121622] border border-zinc-200 dark:border-slate-700 outline-none"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-rose-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      {editingPersonId ? 'Aggiorna' : 'Salva'}
                    </button>
                  </div>
                </form>
              )}

              <div className="space-y-2">
                {state.lovedPeople.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 p-2.5 rounded-xl bg-zinc-50/70 dark:bg-slate-900/50 border border-zinc-200/60 dark:border-slate-800"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold truncate">
                        {p.name}{' '}
                        <span className="font-normal text-zinc-500 dark:text-slate-400">
                          · {p.relation}
                        </span>
                      </div>
                      <div className="text-[11px] text-zinc-500 dark:text-slate-400 truncate">
                        {p.nextGesture}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() =>
                          onUpdateState((prev) => ({
                            ...prev,
                            lovedPeople: prev.lovedPeople.map((item) =>
                              item.id === p.id
                                ? { ...item, lastContactDaysAgo: 0, lastContactDate: todayIso }
                                : item
                            ),
                          }))
                        }
                        className="px-2 py-1.5 rounded-lg text-[11px] font-medium bg-rose-500/10 text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                      >
                        {p.lastContactDaysAgo === 0
                          ? 'Sentito oggi'
                          : `Sentito / Visto oggi (${p.lastContactDaysAgo}g fa)`}
                      </button>
                      <button
                        onClick={() => startEditPerson(p)}
                        aria-label={`Modifica ${p.name}`}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-700 dark:hover:text-slate-200 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deletePerson(p.id)}
                        aria-label={`Rimuovi ${p.name}`}
                        className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Optional: Editable & Clear Your Stars */}
          {state.profile.optionalModules.stars && (
            <div className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Star className="w-4 h-4 text-amber-400" />
                  <h2 className="font-display text-base font-semibold">
                    Your Stars · {state.profile.zodiacSign}
                  </h2>
                </div>
                <span className="text-[11px] text-zinc-400 dark:text-slate-500">
                  Solo per divertimento
                </span>
              </div>

              <p className="text-[11px] text-zinc-500 dark:text-slate-400 leading-relaxed">
                Spunto leggero e motivazionale inserito esclusivamente per divertimento: non rappresenta un consiglio su salute, soldi o decisioni importanti.
              </p>

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={state.profile.zodiacSign}
                  onChange={(e) => {
                    const sign = e.target.value;
                    onUpdateState((prev) => ({
                      ...prev,
                      profile: {
                        ...prev.profile,
                        zodiacSign: sign,
                        customStarMessage: ZODIAC_THOUGHTS[sign] || prev.profile.customStarMessage,
                      },
                    }));
                  }}
                  aria-label="Segno zodiacale"
                  className="px-2.5 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-700"
                >
                  {ZODIAC_LIST.map((z) => (
                    <option key={z} value={z}>
                      {z}
                    </option>
                  ))}
                </select>
                <input
                  type="date"
                  value={state.profile.birthDate}
                  onChange={(e) =>
                    onUpdateState((prev) => ({
                      ...prev,
                      profile: { ...prev.profile, birthDate: e.target.value },
                    }))
                  }
                  aria-label="Data di nascita"
                  className="px-2.5 py-1.5 text-xs rounded-lg bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-700"
                />
              </div>

              <textarea
                rows={2}
                value={state.profile.customStarMessage}
                onChange={(e) =>
                  onUpdateState((prev) => ({
                    ...prev,
                    profile: { ...prev.profile, customStarMessage: e.target.value },
                  }))
                }
                placeholder="Personalizza il pensiero motivazionale del giorno..."
                className="w-full px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-slate-900/60 border border-zinc-200 dark:border-slate-800 outline-none resize-none"
              />
            </div>
          )}

          {state.profile.optionalModules.cycle && (
            <div className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CalendarHeart className="w-4 h-4 text-pink-500" />
                  <h2 className="font-display text-base font-semibold">Check-in Ciclo</h2>
                </div>
                <span className="text-xs font-mono tabular-nums text-pink-600 dark:text-pink-300">
                  Giorno {state.cycle.dayOfCycle} · {state.cycle.phase}
                </span>
              </div>
              <p className="text-xs text-zinc-500 dark:text-slate-400">{state.cycle.note}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
