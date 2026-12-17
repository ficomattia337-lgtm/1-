import { AppState } from '../types/os';

export function formatISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(base: Date, offset: number): Date {
  const copy = new Date(base);
  copy.setDate(copy.getDate() + offset);
  return copy;
}

export function getLastNDates(n: number, endDate: Date = new Date()): string[] {
  const dates: string[] = [];
  for (let i = n - 1; i >= 0; i--) {
    dates.push(formatISODate(addDays(endDate, -i)));
  }
  return dates;
}

export function getMonthDates(year: number, monthZeroIndexed: number): string[] {
  const totalDays = new Date(year, monthZeroIndexed + 1, 0).getDate();
  const list: string[] = [];
  for (let d = 1; d <= totalDays; d++) {
    list.push(formatISODate(new Date(year, monthZeroIndexed, d)));
  }
  return list;
}

export function createInitialAppState(): AppState {
  const today = new Date();
  const todayIso = formatISODate(today);
  const last30 = getLastNDates(30, today);

  const buildCompletions = (pattern: number[], skipToday = false): Record<string, boolean> => {
    const map: Record<string, boolean> = {};
    last30.forEach((d, idx) => {
      if (skipToday && idx === last30.length - 1) {
        map[d] = false;
        return;
      }
      map[d] = pattern[idx % pattern.length] === 1;
    });
    return map;
  };

  const history = last30.slice(-14).map((date, idx) => {
    const sleepBase = [7.2, 6.8, 7.6, 7.4, 6.5, 8.0, 7.5, 7.1, 7.8, 6.9, 7.4, 7.9, 7.3, 7.5][idx];
    const energyBase = [72, 64, 80, 78, 58, 86, 82, 70, 84, 68, 76, 85, 79, 78][idx];
    const moodBase = [4, 3, 5, 4, 3, 5, 4, 4, 5, 3, 4, 5, 4, 4][idx];
    const habitBase = [71, 57, 86, 86, 43, 100, 86, 71, 86, 57, 86, 100, 71, 71][idx];
    return {
      date,
      sleepHours: sleepBase,
      energy: energyBase,
      moodScore: moodBase,
      habitScore: habitBase,
    };
  });

  return {
    version: 2,
    lastUpdated: new Date().toISOString(),
    profile: {
      name: 'Marco',
      motto: 'Non puntare alla perfezione: vinci la giornata di oggi per l’1%.',
      zodiacSign: 'Bilancia',
      birthDate: '1994-10-08',
      customStarMessage:
        'Cerca equilibrio tra azione e silenzio: una decisione chiara oggi vale più di dieci bozze.',
      theme: 'dark',
      roughDayMode: false,
      autoResetOnOpen: false,
      optionalModules: {
        supplements: true,
        people: true,
        stars: true,
        cycle: false,
        gratitude: true,
        focusTimer: true,
        onePercentToday: true,
      },
    },
    checkIn: {
      date: todayIso,
      energy: 78,
      mood: 'buono',
      moodNote: 'Mente lucida dopo la camminata mattutina. Priorità sul blocco Focus.',
      gratitudeLines: [
        'Caffè caldo in silenzio prima che inizi la giornata',
        'Supporto del team sul rilascio della nuova dashboard',
        'Aria fresca durante la corsa di ieri sera',
      ],
      onePercentToday: 'Chiudere il blocco Deep Work senza aprire le email prima delle 11:00.',
    },
    schedule: [
      {
        id: 'sch-1',
        timeStart: '07:30',
        timeEnd: '08:15',
        title: 'Routine mattutina, acqua e mobilità 10 min',
        type: 'impegno',
        completed: true,
        minimumDayEssential: true,
      },
      {
        id: 'sch-2',
        timeStart: '09:00',
        timeEnd: '11:00',
        title: 'Deep Work: Progettazione architettura prodotto Q1',
        type: 'focus',
        completed: true,
        minimumDayEssential: true,
      },
      {
        id: 'sch-3',
        timeStart: '11:30',
        timeEnd: '12:30',
        title: 'Allineamento team e revisione roadmap',
        type: 'impegno',
        completed: false,
        minimumDayEssential: false,
      },
      {
        id: 'sch-4',
        timeStart: '14:30',
        timeEnd: '16:00',
        title: 'Deep Work: Studio strategico e scrittura report',
        type: 'focus',
        completed: false,
        minimumDayEssential: true,
      },
      {
        id: 'sch-5',
        timeStart: '18:30',
        timeEnd: '19:30',
        title: 'Allenamento forza o corsa leggera',
        type: 'impegno',
        completed: false,
        minimumDayEssential: false,
      },
      {
        id: 'sch-6',
        timeStart: 'Anytime',
        timeEnd: '',
        title: 'Leggere almeno 20 pagine prima di dormire',
        type: 'anytime',
        completed: false,
        minimumDayEssential: true,
      },
      {
        id: 'sch-7',
        timeStart: 'Anytime',
        timeEnd: '',
        title: 'Chiamare papà e fissare cena di domenica',
        type: 'anytime',
        completed: false,
        minimumDayEssential: false,
      },
    ],
    habits: [
      {
        id: 'hab-1',
        name: '500 ml acqua al risveglio',
        category: 'Corpo',
        targetPerWeek: 7,
        minimumDayEssential: true,
        completions: buildCompletions([1, 1, 1, 1, 1, 0, 1], false),
      },
      {
        id: 'hab-2',
        name: 'Deep Work 90 min senza distrazioni',
        category: 'Focus',
        targetPerWeek: 5,
        minimumDayEssential: true,
        completions: buildCompletions([1, 1, 1, 0, 1, 1, 1], false),
      },
      {
        id: 'hab-3',
        name: 'Allenamento o 8.000 passi',
        category: 'Corpo',
        targetPerWeek: 5,
        minimumDayEssential: false,
        completions: buildCompletions([1, 0, 1, 1, 1, 1, 0], true),
      },
      {
        id: 'hab-4',
        name: 'Lettura 20 pagine (no schermi)',
        category: 'Mente',
        targetPerWeek: 6,
        minimumDayEssential: true,
        completions: buildCompletions([1, 1, 0, 1, 1, 1, 1], true),
      },
      {
        id: 'hab-5',
        name: 'Zero notifiche dopo le 21:30',
        category: 'Sera',
        targetPerWeek: 6,
        minimumDayEssential: true,
        completions: buildCompletions([1, 1, 1, 1, 0, 1, 1], true),
      },
      {
        id: 'hab-6',
        name: 'Journaling e pianificazione domani',
        category: 'Sera',
        targetPerWeek: 7,
        minimumDayEssential: false,
        completions: buildCompletions([1, 0, 1, 1, 1, 1, 1], true),
      },
    ],
    daysWithout: [
      {
        id: 'dw-1',
        title: 'Niente scroll serale dopo le 21:00',
        subtitle: 'Telefono fuori dalla camera da letto',
        startDate: formatISODate(addDays(today, -14)),
        bestStreak: 21,
      },
      {
        id: 'dw-2',
        title: 'Zero zuccheri aggiunti',
        subtitle: 'Solo frutta fresca e snack integrali',
        startDate: formatISODate(addDays(today, -9)),
        bestStreak: 18,
      },
      {
        id: 'dw-3',
        title: 'Nessun ordine delivery d’impulso',
        subtitle: 'Cucina semplice e spesa pianificata',
        startDate: formatISODate(addDays(today, -19)),
        bestStreak: 26,
      },
    ],
    wellness: {
      date: todayIso,
      sleepHours: 7.5,
      bedTime: '22:50',
      wakeTime: '06:20',
      sleepQuality: 'Buono',
      sleepChecklist: {
        bedBefore23: true,
        noPhone30m: true,
        noCaffeine14: true,
      },
      waterMl: 1500,
      waterGoalMl: 2500,
      readingPages: 14,
      readingGoalPages: 25,
      steps: 6400,
      stepsGoal: 9000,
      workoutMinutesToday: 20,
    },
    study: {
      courses: [
        {
          id: 'st-1',
          title: 'Architettura Frontend & Pattern React Avanzati',
          category: 'Tecnologia',
          progress: 65,
          status: 'In corso',
          readingGoal: '2 capitoli a settimana + 1 progetto pratico',
        },
        {
          id: 'st-2',
          title: 'Inglese Business & Conversazione C1',
          category: 'Lingue',
          progress: 40,
          status: 'In corso',
          readingGoal: '20 min ascolto attivo + 15 vocaboli al giorno',
        },
        {
          id: 'st-3',
          title: 'Fondamenti di Finanza Personale & ETF',
          category: 'Finanza',
          progress: 100,
          status: 'Completato',
          readingGoal: 'Riepilogo strategico archiviato',
        },
        {
          id: 'st-4',
          title: 'Neuroscienze della Concentrazione',
          category: 'Crescita',
          progress: 0,
          status: 'Da iniziare',
          readingGoal: 'Iniziare lunedì con 25 min al mattino',
        },
      ],
      weeklyStudyMinutes: 310,
      sessionsCompletedThisWeek: 7,
      studyNotes:
        'Concetto chiave della settimana: la tecnica Feynman funziona meglio se scrivi una spiegazione di 5 righe a memoria subito dopo la sessione Pomodoro.',
      reviewChecklist: [
        { id: 'rev-1', topic: 'Ripasso flashcard vocaboli Inglese C1', done: true },
        { id: 'rev-2', topic: 'Sintesi modulo State Management e Hook', done: false },
        { id: 'rev-3', topic: 'Esercizio pratico di 25 min senza appunti', done: false },
      ],
    },
    sport: {
      weeklyPlan: [
        {
          id: 'sp-1',
          dayLabel: 'Lun',
          activity: 'Forza parte superiore + core',
          type: 'Palestra',
          durationMin: 45,
          timeSlot: '18:30',
          completed: true,
        },
        {
          id: 'sp-2',
          dayLabel: 'Mar',
          activity: 'Corsa aerobica zona 2 (8 km)',
          type: 'Corsa',
          durationMin: 48,
          timeSlot: '07:30',
          completed: true,
        },
        {
          id: 'sp-3',
          dayLabel: 'Mer',
          activity: 'Mobilità articolare & decompressione schiena',
          type: 'Stretching',
          durationMin: 20,
          timeSlot: 'Mattina',
          completed: true,
        },
        {
          id: 'sp-4',
          dayLabel: 'Gio',
          activity: 'Forza gambe e catena posteriore',
          type: 'Palestra',
          durationMin: 50,
          timeSlot: '18:30',
          completed: false,
        },
        {
          id: 'sp-5',
          dayLabel: 'Ven',
          activity: 'Circuito corpo libero ad alta densità',
          type: 'Corpo libero',
          durationMin: 25,
          timeSlot: 'Pomeriggio',
          completed: false,
        },
        {
          id: 'sp-6',
          dayLabel: 'Sab',
          activity: 'Camminata attiva o recupero leggero',
          type: 'Riposo attivo',
          durationMin: 35,
          timeSlot: '10:00',
          completed: false,
        },
        {
          id: 'sp-7',
          dayLabel: 'Dom',
          activity: 'Lungo progressivo 14 km',
          type: 'Corsa',
          durationMin: 75,
          timeSlot: '08:00',
          completed: false,
        },
      ],
      exercises: [
        {
          id: 'ex-1',
          name: 'Squat con bilanciere',
          setsReps: '4 x 8',
          loadOrDuration: '70 kg',
          completedToday: false,
        },
        {
          id: 'ex-2',
          name: 'Trazioni alla sbarra (o lat machine)',
          setsReps: '4 x 6',
          loadOrDuration: 'Corpo libero',
          completedToday: true,
        },
        {
          id: 'ex-3',
          name: 'Piegamenti controllati',
          setsReps: '3 x 15',
          loadOrDuration: 'Tempo 3-1-1',
          completedToday: false,
        },
        {
          id: 'ex-4',
          name: 'Plank isometrico + stretching flessori',
          setsReps: '3 serie',
          loadOrDuration: '60 sec',
          completedToday: false,
        },
      ],
      sportStreakDays: 6,
      activeMinutesWeek: 113,
    },
    history,
    goals: [
      {
        id: 'goal-1',
        area: 'salute',
        title: 'Correre la mezza maratona sotto 1h 50m',
        progress: 68,
        deadline: 'Ottobre 2026',
        weeklyFocusAction: 'Completare 3 uscite: 2 da 8 km ritmo lento + 1 lungo da 14 km domenica',
        weeklyActionDone: false,
      },
      {
        id: 'goal-2',
        area: 'lavoro',
        title: 'Lanciare la nuova piattaforma clienti B2B',
        progress: 74,
        deadline: 'Giugno 2026',
        weeklyFocusAction: 'Chiudere i test di onboarding con 5 clienti pilota entro giovedì',
        weeklyActionDone: true,
      },
      {
        id: 'goal-3',
        area: 'soldi',
        title: 'Costruire fondo emergenze di 6 mesi (18.000 €)',
        progress: 82,
        deadline: 'Dicembre 2026',
        weeklyFocusAction: 'Bonifico automatico di 450 € sul conto deposito e 4 giorni No-Spend',
        weeklyActionDone: false,
      },
      {
        id: 'goal-4',
        area: 'crescita',
        title: 'Leggere 24 libri di saggistica e biografie',
        progress: 58,
        deadline: 'Dicembre 2026',
        weeklyFocusAction: 'Terminare gli ultimi 3 capitoli di "Atomic Habits" e scrivere 5 appunti',
        weeklyActionDone: false,
      },
      {
        id: 'goal-5',
        area: 'relazioni',
        title: 'Una serata di qualità a settimana senza smartphone',
        progress: 75,
        deadline: 'Continuo',
        weeklyFocusAction: 'Organizzare cena venerdì sera con Giulia al ristorante sul lungofiume',
        weeklyActionDone: true,
      },
      {
        id: 'goal-6',
        area: 'tempo_libero',
        title: 'Riprendere lezioni di fotografia analogica',
        progress: 45,
        deadline: 'Settembre 2026',
        weeklyFocusAction: 'Sviluppare il rullino in bianco e nero e scegliere 4 scatti da stampare',
        weeklyActionDone: false,
      },
    ],
    lifeWheel: [
      { area: 'salute', label: 'Salute & Energia', score: 8 },
      { area: 'lavoro', label: 'Lavoro & Impatto', score: 8 },
      { area: 'soldi', label: 'Finanze', score: 7 },
      { area: 'crescita', label: 'Crescita Personale', score: 9 },
      { area: 'relazioni', label: 'Relazioni', score: 7 },
      { area: 'tempo_libero', label: 'Tempo Libero', score: 6 },
    ],
    calendarEvents: [
      {
        id: 'ev-1',
        date: todayIso,
        time: '09:00',
        title: 'Sessione Deep Work Q1',
        category: 'Lavoro',
      },
      {
        id: 'ev-2',
        date: todayIso,
        time: '18:30',
        title: 'Corsa progressiva 8 km',
        category: 'Sport',
      },
      {
        id: 'ev-3',
        date: formatISODate(addDays(today, 1)),
        time: '10:30',
        title: 'Revisione trimestrale KPI',
        category: 'Lavoro',
      },
      {
        id: 'ev-4',
        date: formatISODate(addDays(today, 1)),
        time: '20:00',
        title: 'Cena con Giulia (No-Phone)',
        category: 'Famiglia',
      },
      {
        id: 'ev-5',
        date: formatISODate(addDays(today, 2)),
        time: '17:30',
        title: 'Check settimanale obiettivi e budget',
        category: 'Obiettivi',
      },
      {
        id: 'ev-6',
        date: formatISODate(addDays(today, 3)),
        time: '08:00',
        title: 'Lungo domenicale 14 km',
        category: 'Sport',
      },
      {
        id: 'ev-7',
        date: formatISODate(addDays(today, -1)),
        time: '19:00',
        title: 'Laboratorio camera oscura',
        category: 'Personale',
      },
    ],
    notes: [
      {
        id: 'note-1',
        title: 'Principio dei 2 minuti (Atomic Habits)',
        content:
          'Quando la motivazione è bassa, riduci l’abitudine alla sua versione da 120 secondi: apri il libro, indossa le scarpe, scrivi una riga.',
        kind: 'nota',
        done: false,
        createdAt: formatISODate(addDays(today, -2)),
      },
      {
        id: 'note-2',
        title: 'Spesa intelligente domenica',
        content: 'Avena integrale, salmone selvaggio, mirtilli, noci, yogurt greco 0%, verdure di stagione.',
        kind: 'todo',
        done: false,
        createdAt: formatISODate(addDays(today, -1)),
      },
      {
        id: 'note-3',
        title: 'Idea: Rituale chiusura giornata lavorativa',
        content:
          'Alle 18:15 chiudere tutte le schede del browser, annotare le 3 priorità di domani su carta e disattivare le notifiche.',
        kind: 'idea',
        done: false,
        createdAt: todayIso,
      },
    ],
    finance: {
      initialBalance: 2450,
      monthlyBudget: 1650,
      entries: [
        {
          id: 'fin-1',
          date: todayIso,
          description: 'Spesa settimanale mercato biologico',
          amount: 54.8,
          category: 'Cibo',
          kind: 'spesa',
        },
        {
          id: 'fin-2',
          date: formatISODate(addDays(today, -1)),
          description: 'Abbonamento palestra e piscina',
          amount: 65,
          category: 'Sport',
          kind: 'spesa',
        },
        {
          id: 'fin-3',
          date: formatISODate(addDays(today, -2)),
          description: 'Libri saggistica e appunti',
          amount: 34,
          category: 'Shopping',
          kind: 'spesa',
        },
        {
          id: 'fin-4',
          date: formatISODate(addDays(today, -3)),
          description: 'Abbonamento cloud e musica',
          amount: 19.99,
          category: 'Abbonamenti',
          kind: 'spesa',
        },
        {
          id: 'fin-5',
          date: formatISODate(addDays(today, -4)),
          description: 'Consulenza progetto freelance',
          amount: 420,
          category: 'Extra',
          kind: 'entrata',
        },
        {
          id: 'fin-6',
          date: formatISODate(addDays(today, -10)),
          description: 'Stipendio mensile',
          amount: 2150,
          category: 'Stipendio',
          kind: 'entrata',
        },
        {
          id: 'fin-7',
          date: formatISODate(addDays(today, -12)),
          description: 'Accantonamento fondo emergenze',
          amount: 300,
          category: 'Risparmio',
          kind: 'spesa',
        },
      ],
      noSpendDates: [
        formatISODate(addDays(today, -3)),
        formatISODate(addDays(today, -5)),
        formatISODate(addDays(today, -6)),
      ],
    },
    supplements: [
      {
        id: 'sup-1',
        name: 'Vitamina D3 + K2',
        dosage: '2000 UI',
        timeOfDay: '08:00 · Colazione',
        takenToday: true,
      },
      {
        id: 'sup-2',
        name: 'Omega-3 EPA/DHA',
        dosage: '1000 mg',
        timeOfDay: '13:00 · Pranzo',
        takenToday: false,
      },
      {
        id: 'sup-3',
        name: 'Magnesio Bisglicinato',
        dosage: '300 mg',
        timeOfDay: '21:30 · Pre-sonno',
        takenToday: false,
      },
    ],
    lovedPeople: [
      {
        id: 'ppl-1',
        name: 'Giulia',
        relation: 'Partner',
        lastContactDaysAgo: 0,
        lastContactDate: todayIso,
        nextGesture: 'Prenotare cena di venerdì senza telefoni',
      },
      {
        id: 'ppl-2',
        name: 'Papà',
        relation: 'Famiglia',
        lastContactDaysAgo: 4,
        lastContactDate: formatISODate(addDays(today, -4)),
        nextGesture: 'Chiamata stasera alle 19:45 per organizzare domenica',
      },
      {
        id: 'ppl-3',
        name: 'Lorenzo',
        relation: 'Amici',
        lastContactDaysAgo: 11,
        lastContactDate: formatISODate(addDays(today, -11)),
        nextGesture: 'Mandare vocale per caffè sabato mattina',
      },
    ],
    cycle: {
      enabledPhaseTracking: false,
      dayOfCycle: 14,
      phase: 'Follicolare',
      note: 'Energia alta e ottima tolleranza allo sforzo fisico.',
    },
  };
}

/**
 * Crea uno stato azzerato pronto per ripartire da zero
 * (mantiene tema, preferenza autoResetOnOpen e struttura pulita).
 */
export function createBlankAppState(previous?: AppState): AppState {
  const todayIso = formatISODate(new Date());
  return {
    version: 2,
    lastUpdated: new Date().toISOString(),
    profile: {
      name: previous?.profile.name || 'Utente',
      motto: 'Ogni giorno è una nuova pagina bianca: scegli un passo concreto.',
      zodiacSign: previous?.profile.zodiacSign || 'Bilancia',
      birthDate: previous?.profile.birthDate || '',
      customStarMessage: 'Prenditi cinque minuti di calma prima di decidere la priorità di oggi.',
      theme: previous?.profile.theme || 'dark',
      roughDayMode: false,
      autoResetOnOpen: previous?.profile.autoResetOnOpen ?? false,
      optionalModules: previous?.profile.optionalModules || {
        supplements: true,
        people: true,
        stars: true,
        cycle: false,
        gratitude: true,
        focusTimer: true,
        onePercentToday: true,
      },
    },
    checkIn: {
      date: todayIso,
      energy: 50,
      mood: 'neutro',
      moodNote: '',
      gratitudeLines: ['', '', ''],
      onePercentToday: '',
    },
    schedule: [],
    habits: [],
    daysWithout: [],
    wellness: {
      date: todayIso,
      sleepHours: 7,
      bedTime: '23:00',
      wakeTime: '06:30',
      sleepQuality: 'Discreto',
      sleepChecklist: {
        bedBefore23: false,
        noPhone30m: false,
        noCaffeine14: false,
      },
      waterMl: 0,
      waterGoalMl: previous?.wellness.waterGoalMl || 2500,
      readingPages: 0,
      readingGoalPages: 20,
      steps: 0,
      stepsGoal: 8000,
      workoutMinutesToday: 0,
    },
    study: {
      courses: [],
      weeklyStudyMinutes: 0,
      sessionsCompletedThisWeek: 0,
      studyNotes: '',
      reviewChecklist: [],
    },
    sport: {
      weeklyPlan: [
        { id: 'sp-lun', dayLabel: 'Lun', activity: 'Allenamento libero', type: 'Palestra', durationMin: 45, timeSlot: '18:30', completed: false },
        { id: 'sp-mar', dayLabel: 'Mar', activity: 'Corsa o camminata', type: 'Corsa', durationMin: 30, timeSlot: '07:30', completed: false },
        { id: 'sp-mer', dayLabel: 'Mer', activity: 'Stretching', type: 'Stretching', durationMin: 15, timeSlot: 'Mattina', completed: false },
        { id: 'sp-gio', dayLabel: 'Gio', activity: 'Corpo libero', type: 'Corpo libero', durationMin: 30, timeSlot: 'Pomeriggio', completed: false },
        { id: 'sp-ven', dayLabel: 'Ven', activity: 'Palestra', type: 'Palestra', durationMin: 45, timeSlot: '18:30', completed: false },
        { id: 'sp-sab', dayLabel: 'Sab', activity: 'Recupero attivo', type: 'Riposo attivo', durationMin: 20, timeSlot: 'Mattina', completed: false },
        { id: 'sp-dom', dayLabel: 'Dom', activity: 'Riposo o uscita leggera', type: 'Riposo attivo', durationMin: 30, timeSlot: 'Mattina', completed: false },
      ],
      exercises: [],
      sportStreakDays: 0,
      activeMinutesWeek: 0,
    },
    history: [
      {
        date: todayIso,
        sleepHours: 7,
        energy: 50,
        moodScore: 3,
        habitScore: 0,
      },
    ],
    goals: [],
    lifeWheel: [
      { area: 'salute', label: 'Salute & Energia', score: 5 },
      { area: 'lavoro', label: 'Lavoro & Impatto', score: 5 },
      { area: 'soldi', label: 'Finanze', score: 5 },
      { area: 'crescita', label: 'Crescita Personale', score: 5 },
      { area: 'relazioni', label: 'Relazioni', score: 5 },
      { area: 'tempo_libero', label: 'Tempo Libero', score: 5 },
    ],
    calendarEvents: [],
    notes: [],
    finance: {
      initialBalance: 0,
      monthlyBudget: 1500,
      entries: [],
      noSpendDates: [],
    },
    supplements: [],
    lovedPeople: [],
    cycle: {
      enabledPhaseTracking: false,
      dayOfCycle: 1,
      phase: 'Follicolare',
      note: '',
    },
  };
}
