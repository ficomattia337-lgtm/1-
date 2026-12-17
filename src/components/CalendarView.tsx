import React, { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react';
import { AppState, CalendarEvent, EventCategory } from '../types/os';
import { addDays, formatISODate } from '../data/mockData';

interface CalendarViewProps {
  state: AppState;
  onUpdateState: (updater: (prev: AppState) => AppState) => void;
}

const CATEGORIES: EventCategory[] = ['Lavoro', 'Sport', 'Famiglia', 'Obiettivi', 'Personale'];

const CATEGORY_DOT: Record<EventCategory, string> = {
  Lavoro: 'bg-indigo-500',
  Sport: 'bg-emerald-500',
  Famiglia: 'bg-rose-500',
  Obiettivi: 'bg-violet-500',
  Personale: 'bg-amber-500',
};

export const CalendarView: React.FC<CalendarViewProps> = ({ state, onUpdateState }) => {
  const [viewMode, setViewMode] = useState<'month' | 'week'>('month');
  const [activeCat, setActiveCat] = useState<'Tutte' | EventCategory>('Tutte');
  const [cursorDate, setCursorDate] = useState(new Date());
  const [selectedIso, setSelectedIso] = useState(formatISODate(new Date()));

  const [newTitle, setNewTitle] = useState('');
  const [newTime, setNewTime] = useState('10:00');
  const [newCat, setNewCat] = useState<EventCategory>('Lavoro');

  const filteredEvents = useMemo(
    () =>
      activeCat === 'Tutte'
        ? state.calendarEvents
        : state.calendarEvents.filter((e) => e.category === activeCat),
    [state.calendarEvents, activeCat]
  );

  // Month grid cells (Monday-first)
  const monthDays = useMemo(() => {
    const year = cursorDate.getFullYear();
    const month = cursorDate.getMonth();
    const first = new Date(year, month, 1);
    const startOffset = (first.getDay() + 6) % 7; // Mon=0
    const startDate = addDays(first, -startOffset);
    return Array.from({ length: 35 }, (_, idx) => addDays(startDate, idx));
  }, [cursorDate]);

  // Week grid cells (Monday-first)
  const weekDays = useMemo(() => {
    const ref = new Date(cursorDate);
    const dayIdx = (ref.getDay() + 6) % 7;
    const monday = addDays(ref, -dayIdx);
    return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  }, [cursorDate]);

  const selectedDayEvents = filteredEvents.filter((e) => e.date === selectedIso);

  const addEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const ev: CalendarEvent = {
      id: `ev-${Date.now()}`,
      date: selectedIso,
      time: newTime,
      title: newTitle.trim(),
      category: newCat,
    };
    onUpdateState((prev) => ({
      ...prev,
      calendarEvents: [...prev.calendarEvents, ev],
    }));
    setNewTitle('');
  };

  const deleteEvent = (id: string) => {
    onUpdateState((prev) => ({
      ...prev,
      calendarEvents: prev.calendarEvents.filter((e) => e.id !== id),
    }));
  };

  const monthTitle = new Intl.DateTimeFormat('it-IT', {
    month: 'long',
    year: 'numeric',
  }).format(cursorDate);

  return (
    <div className="space-y-6">
      <section className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <CalendarDays className="w-5 h-5 text-violet-500" />
            <div>
              <h1 className="font-display text-xl font-bold capitalize">{monthTitle}</h1>
              <p className="text-xs text-zinc-500 dark:text-slate-400">
                Pianificazione mensile e settimanale per aree di vita
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center p-1 rounded-xl bg-zinc-100 dark:bg-slate-800/80">
              <button
                onClick={() => setViewMode('month')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  viewMode === 'month'
                    ? 'bg-white dark:bg-[#121622] text-zinc-900 dark:text-white shadow-sm'
                    : 'text-zinc-500 dark:text-slate-400'
                }`}
              >
                Mese
              </button>
              <button
                onClick={() => setViewMode('week')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                  viewMode === 'week'
                    ? 'bg-white dark:bg-[#121622] text-zinc-900 dark:text-white shadow-sm'
                    : 'text-zinc-500 dark:text-slate-400'
                }`}
              >
                Settimana
              </button>
            </div>

            <div className="flex items-center gap-1">
              <button
                onClick={() =>
                  setCursorDate((d) =>
                    viewMode === 'month'
                      ? new Date(d.getFullYear(), d.getMonth() - 1, 1)
                      : addDays(d, -7)
                  )
                }
                className="p-2 rounded-xl border border-zinc-200 dark:border-slate-700 hover:bg-zinc-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Periodo precedente"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  const now = new Date();
                  setCursorDate(now);
                  setSelectedIso(formatISODate(now));
                }}
                className="px-3 py-1.5 rounded-xl border border-zinc-200 dark:border-slate-700 text-xs font-medium hover:bg-zinc-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Oggi
              </button>
              <button
                onClick={() =>
                  setCursorDate((d) =>
                    viewMode === 'month'
                      ? new Date(d.getFullYear(), d.getMonth() + 1, 1)
                      : addDays(d, 7)
                  )
                }
                className="p-2 rounded-xl border border-zinc-200 dark:border-slate-700 hover:bg-zinc-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Periodo successivo"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Category Filter */}
        <div className="flex flex-wrap gap-1.5">
          {(['Tutte', ...CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setActiveCat(cat)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                activeCat === cat
                  ? 'bg-zinc-900 dark:bg-indigo-500 text-white'
                  : 'bg-zinc-100 dark:bg-slate-800/70 text-zinc-600 dark:text-slate-300'
              }`}
            >
              {cat !== 'Tutte' && <span className={`w-2 h-2 rounded-full ${CATEGORY_DOT[cat]}`} />}
              <span>{cat}</span>
            </button>
          ))}
        </div>

        {/* Calendar Grid */}
        {viewMode === 'month' ? (
          <div>
            <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-zinc-400 dark:text-slate-500 pb-2">
              {['Lun', 'Mar', 'Mer', 'Gio', 'Ven', 'Sab', 'Dom'].map((w) => (
                <div key={w}>{w}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {monthDays.map((day) => {
                const iso = formatISODate(day);
                const isCurrentMonth = day.getMonth() === cursorDate.getMonth();
                const isSelected = iso === selectedIso;
                const isToday = iso === formatISODate(new Date());
                const evs = filteredEvents.filter((e) => e.date === iso);

                return (
                  <button
                    key={iso}
                    onClick={() => setSelectedIso(iso)}
                    className={`min-h-[68px] md:min-h-[84px] p-1.5 rounded-xl border text-left flex flex-col justify-between transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-violet-500 bg-violet-500/10 dark:bg-indigo-500/15'
                        : 'border-zinc-200/60 dark:border-slate-800/80 hover:bg-zinc-50 dark:hover:bg-slate-800/30'
                    } ${!isCurrentMonth ? 'opacity-40' : ''}`}
                  >
                    <span
                      className={`text-xs font-mono tabular-nums ${
                        isToday ? 'font-bold text-violet-600 dark:text-indigo-400' : ''
                      }`}
                    >
                      {day.getDate()}
                    </span>
                    <div className="space-y-0.5 w-full">
                      {evs.slice(0, 2).map((ev) => (
                        <div
                          key={ev.id}
                          className="flex items-center gap-1 text-[10px] truncate text-zinc-700 dark:text-slate-200"
                        >
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${CATEGORY_DOT[ev.category]}`} />
                          <span className="truncate">{ev.title}</span>
                        </div>
                      ))}
                      {evs.length > 2 && (
                        <div className="text-[10px] text-zinc-400">+{evs.length - 2} altri</div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-7 gap-2">
            {weekDays.map((day) => {
              const iso = formatISODate(day);
              const isSelected = iso === selectedIso;
              const evs = filteredEvents.filter((e) => e.date === iso);
              return (
                <div
                  key={iso}
                  onClick={() => setSelectedIso(iso)}
                  className={`p-3 rounded-xl border min-h-[140px] cursor-pointer space-y-2 ${
                    isSelected
                      ? 'border-violet-500 bg-violet-500/10 dark:bg-indigo-500/15'
                      : 'border-zinc-200/70 dark:border-slate-800'
                  }`}
                >
                  <div className="text-xs font-semibold">
                    {new Intl.DateTimeFormat('it-IT', { weekday: 'short', day: 'numeric' }).format(
                      day
                    )}
                  </div>
                  <div className="space-y-1.5">
                    {evs.map((ev) => (
                      <div
                        key={ev.id}
                        className="p-1.5 rounded-lg bg-white/80 dark:bg-slate-900/70 border border-zinc-200/60 dark:border-slate-800 text-[11px]"
                      >
                        <div className="flex items-center gap-1 font-mono text-[10px] text-zinc-500">
                          <span className={`w-1.5 h-1.5 rounded-full ${CATEGORY_DOT[ev.category]}`} />
                          <span>{ev.time}</span>
                        </div>
                        <div className="font-medium truncate">{ev.title}</div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Selected Day Events & Quick Add */}
      <section className="rounded-2xl p-5 bg-white/85 dark:bg-[#121622] border border-zinc-200/80 dark:border-slate-800/80 grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="space-y-3">
          <h2 className="font-display text-base font-semibold">
            Impegni ·{' '}
            <span className="capitalize">
              {new Intl.DateTimeFormat('it-IT', { dateStyle: 'full' }).format(
                new Date(`${selectedIso}T12:00:00`)
              )}
            </span>
          </h2>
          {selectedDayEvents.length === 0 ? (
            <p className="text-xs text-zinc-500 dark:text-slate-400">
              Nessun evento pianificato per questa data. Aggiungine uno a fianco.
            </p>
          ) : (
            <div className="space-y-2">
              {selectedDayEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between gap-3 p-3 rounded-xl bg-zinc-50 dark:bg-slate-900/60 border border-zinc-200/60 dark:border-slate-800"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${CATEGORY_DOT[ev.category]}`} />
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{ev.title}</div>
                      <div className="text-xs text-zinc-500 dark:text-slate-400 font-mono tabular-nums">
                        {ev.time} · {ev.category}
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => deleteEvent(ev.id)}
                    aria-label="Rimuovi evento"
                    className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={addEvent} className="space-y-3">
          <h3 className="font-display text-base font-semibold">Aggiungi al {selectedIso}</h3>
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Titolo appuntamento o sessione..."
            className="w-full px-3 py-2 text-sm rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-700 outline-none"
            required
          />
          <div className="flex items-center gap-2">
            <input
              type="time"
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-700"
            />
            <select
              value={newCat}
              onChange={(e) => setNewCat(e.target.value as EventCategory)}
              className="flex-1 px-3 py-2 text-xs rounded-xl bg-zinc-50 dark:bg-slate-900 border border-zinc-200 dark:border-slate-700"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-violet-600 dark:bg-indigo-500 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Aggiungi</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
