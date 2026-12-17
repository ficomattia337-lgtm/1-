import { AppState, Habit } from '../types/os';
import { addDays, formatISODate, getLastNDates } from '../data/mockData';

export function computeHabitStreak(habit: Habit, referenceDate: Date = new Date()): number {
  let streak = 0;
  const todayIso = formatISODate(referenceDate);
  let cursor = habit.completions[todayIso] ? referenceDate : addDays(referenceDate, -1);

  for (let i = 0; i < 365; i++) {
    const iso = formatISODate(cursor);
    if (habit.completions[iso]) {
      streak++;
      cursor = addDays(cursor, -1);
    } else {
      break;
    }
  }
  return streak;
}

export function computeDailyDisciplineScore(state: AppState, dateIso: string): number {
  const activeHabits = state.profile.roughDayMode
    ? state.habits.filter((h) => h.minimumDayEssential)
    : state.habits;

  if (activeHabits.length === 0) return 0;
  const done = activeHabits.filter((h) => Boolean(h.completions[dateIso])).length;
  return Math.round((done / activeHabits.length) * 100);
}

export function computeWeeklyDisciplineScore(state: AppState): number {
  const dates = getLastNDates(7);
  const activeHabits = state.profile.roughDayMode
    ? state.habits.filter((h) => h.minimumDayEssential)
    : state.habits;

  if (activeHabits.length === 0) return 0;
  let totalChecks = 0;
  const totalSlots = activeHabits.length * dates.length;
  for (const h of activeHabits) {
    for (const d of dates) {
      if (h.completions[d]) totalChecks++;
    }
  }
  return totalSlots === 0 ? 0 : Math.round((totalChecks / totalSlots) * 100);
}

export function computeDaysBetween(startIso: string, endDate: Date = new Date()): number {
  const start = new Date(`${startIso}T00:00:00`);
  const end = new Date(`${formatISODate(endDate)}T00:00:00`);
  const diffMs = end.getTime() - start.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

export function getItalianGreeting(name: string): string {
  const cleanName = (name || '').trim();
  const hour = new Date().getHours();
  const base =
    hour < 12 ? 'Buongiorno' : hour < 18 ? 'Buon pomeriggio' : 'Buonasera';
  return cleanName ? `${base}, ${cleanName}` : base;
}

export interface WeekLetterSummary {
  adherencePercent: number;
  strongestHabit: string;
  weakestHabit: string;
  avgSleep: string;
  avgEnergy: number;
  whatWentWell: string;
  whereItDipped: string;
  nextWeekTip: string;
}

export function generateWeekLetter(state: AppState): WeekLetterSummary {
  const last7 = getLastNDates(7);
  const adherencePercent = computeWeeklyDisciplineScore(state);

  const habitStats = state.habits.map((h) => {
    const count = last7.filter((d) => h.completions[d]).length;
    return { name: h.name, count, pct: Math.round((count / 7) * 100) };
  });

  habitStats.sort((a, b) => b.pct - a.pct);
  const strongest = habitStats[0] ?? null;
  const weakest = habitStats[habitStats.length - 1] ?? null;

  const recentHist = state.history.slice(-7);
  const avgSleepVal =
    recentHist.length > 0
      ? recentHist.reduce((acc, p) => acc + p.sleepHours, 0) / recentHist.length
      : state.wellness.sleepHours;
  const avgEnergyVal =
    recentHist.length > 0
      ? Math.round(recentHist.reduce((acc, p) => acc + p.energy, 0) / recentHist.length)
      : state.checkIn.energy;

  const doneGoalsCount = state.goals.filter((g) => g.weeklyActionDone).length;

  const whatWentWell = strongest
    ? `Questa settimana hai mantenuto una costanza del ${adherencePercent}% sulle tue abitudini chiave. Il tuo pilastro più solido è stato "${strongest.name}" (${strongest.pct}% di completamento) e hai chiuso ${doneGoalsCount} micro-azioni settimanali sui tuoi obiettivi.`
    : `Hai avviato una nuova fase pulita: aggiungi 2 o 3 abitudini essenziali nella sezione Disciplina 1% per iniziare a misurare la tua costanza settimanale.`;

  const whereItDipped = !weakest
    ? `Non ci sono ancora abbastanza dati storici per individuare cali: continua a compilare il check-in quotidiano di energia e sonno.`
    : weakest.pct < 75
    ? `Il punto di maggiore attrito è stato "${weakest.name}" (${weakest.pct}%), spesso legato alle giornate con energia sotto il 65% o con meno di 7 ore di sonno.`
    : `Nessun calo significativo: anche nelle giornate più piene sei riuscito a proteggere il ritmo minimo senza spezzare la serie.`;

  const nextWeekTip =
    avgSleepVal < 7.2
      ? `Proteggi la finestra serale: anticipa di 20 minuti lo stop agli schermi per portare la media del sonno oltre 7,5 ore e sbloccare energia stabile al mattino.`
      : weakest
      ? `Applica la regola dei 2 minuti su "${weakest.name}": riduci la soglia di ingresso nei giorni più impegnativi invece di saltare del tutto.`
      : `Scegli una singola azione concreta da 15 minuti ogni mattina prima di aprire messaggi o social.`;

  return {
    adherencePercent,
    strongestHabit: strongest ? strongest.name : 'Da definire',
    weakestHabit: weakest ? weakest.name : 'Da definire',
    avgSleep: avgSleepVal.toFixed(1),
    avgEnergy: avgEnergyVal,
    whatWentWell,
    whereItDipped,
    nextWeekTip,
  };
}
