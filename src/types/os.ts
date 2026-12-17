export type ThemeMode = 'dark' | 'light';

export type NavSection =
  | 'today'
  | 'discipline'
  | 'wellness'
  | 'study'
  | 'sport'
  | 'goals'
  | 'calendar'
  | 'inbox'
  | 'analytics'
  | 'settings';

export type MoodLevel = 'ottimo' | 'buono' | 'neutro' | 'stanco' | 'giu';

export type LifeAreaId =
  | 'salute'
  | 'lavoro'
  | 'soldi'
  | 'crescita'
  | 'relazioni'
  | 'tempo_libero';

export type EventCategory = 'Lavoro' | 'Sport' | 'Famiglia' | 'Obiettivi' | 'Personale';

export interface OptionalModulesConfig {
  supplements: boolean;
  people: boolean;
  stars: boolean;
  cycle: boolean;
  gratitude: boolean;
  focusTimer: boolean;
  onePercentToday: boolean;
}

export interface UserProfile {
  name: string;
  motto: string;
  zodiacSign: string;
  birthDate: string;
  customStarMessage: string;
  theme: ThemeMode;
  roughDayMode: boolean;
  autoResetOnOpen: boolean;
  optionalModules: OptionalModulesConfig;
}

export interface DailyCheckIn {
  date: string;
  energy: number; // 0 - 100
  mood: MoodLevel;
  moodNote: string;
  gratitudeLines: [string, string, string];
  onePercentToday: string;
}

export interface ScheduleBlock {
  id: string;
  timeStart: string;
  timeEnd: string;
  title: string;
  type: 'focus' | 'impegno' | 'anytime';
  completed: boolean;
  minimumDayEssential: boolean;
}

export interface Habit {
  id: string;
  name: string;
  category: 'Mente' | 'Corpo' | 'Focus' | 'Sera';
  targetPerWeek: number;
  minimumDayEssential: boolean;
  completions: Record<string, boolean>; // YYYY-MM-DD -> boolean
}

export interface DaysWithoutCounter {
  id: string;
  title: string;
  subtitle: string;
  startDate: string; // YYYY-MM-DD
  bestStreak: number;
}

export interface SleepChecklist {
  bedBefore23: boolean;
  noPhone30m: boolean;
  noCaffeine14: boolean;
}

export interface WellnessDay {
  date: string;
  sleepHours: number;
  bedTime: string;
  wakeTime: string;
  sleepQuality: 'Scarso' | 'Discreto' | 'Buono';
  sleepChecklist: SleepChecklist;
  waterMl: number;
  waterGoalMl: number;
  readingPages: number;
  readingGoalPages: number;
  steps: number;
  stepsGoal: number;
  workoutMinutesToday: number;
}

export interface StudyCourse {
  id: string;
  title: string;
  category: string;
  progress: number; // 0 - 100
  status: 'Da iniziare' | 'In corso' | 'Completato';
  readingGoal: string;
}

export interface StudyReviewItem {
  id: string;
  topic: string;
  done: boolean;
}

export interface StudyState {
  courses: StudyCourse[];
  weeklyStudyMinutes: number;
  sessionsCompletedThisWeek: number;
  studyNotes: string;
  reviewChecklist: StudyReviewItem[];
}

export interface SportWeeklyPlanItem {
  id: string;
  dayLabel: string; // Lun, Mar...
  activity: string;
  type: 'Palestra' | 'Corsa' | 'Stretching' | 'Corpo libero' | 'Riposo attivo';
  durationMin: number;
  timeSlot: string; // es. '07:30' o 'Mattina' / 'Pomeriggio' / 'Sera'
  completed: boolean;
}

export interface SportExercise {
  id: string;
  name: string;
  setsReps: string;
  loadOrDuration: string;
  completedToday: boolean;
}

export interface SportState {
  weeklyPlan: SportWeeklyPlanItem[];
  exercises: SportExercise[];
  sportStreakDays: number;
  activeMinutesWeek: number;
}

export interface DailyHistoryPoint {
  date: string;
  sleepHours: number;
  energy: number;
  moodScore: number; // 1 - 5
  habitScore: number; // 0 - 100
}

export interface Goal {
  id: string;
  area: LifeAreaId;
  title: string;
  progress: number; // 0 - 100
  deadline: string;
  weeklyFocusAction: string;
  weeklyActionDone: boolean;
}

export interface LifeWheelEntry {
  area: LifeAreaId;
  label: string;
  score: number; // 1 - 10
}

export interface CalendarEvent {
  id: string;
  date: string; // YYYY-MM-DD
  time: string;
  title: string;
  category: EventCategory;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  kind: 'nota' | 'todo' | 'idea';
  done: boolean;
  createdAt: string;
}

export interface FinanceEntry {
  id: string;
  date: string;
  description: string;
  amount: number;
  category: string;
  kind: 'spesa' | 'entrata';
}

export interface SupplementItem {
  id: string;
  name: string;
  dosage: string;
  timeOfDay: string;
  takenToday: boolean;
}

export type LovedRelation = 'Famiglia' | 'Amici' | 'Partner' | 'Altro';

export interface LovedPerson {
  id: string;
  name: string;
  relation: LovedRelation;
  lastContactDaysAgo: number;
  lastContactDate: string;
  nextGesture: string;
}

export interface CycleCheckIn {
  enabledPhaseTracking: boolean;
  dayOfCycle: number;
  phase: 'Mestruale' | 'Follicolare' | 'Ovulazione' | 'Luteale';
  note: string;
}

export interface AppState {
  version: number;
  lastUpdated: string;
  profile: UserProfile;
  checkIn: DailyCheckIn;
  schedule: ScheduleBlock[];
  habits: Habit[];
  daysWithout: DaysWithoutCounter[];
  wellness: WellnessDay;
  study: StudyState;
  sport: SportState;
  history: DailyHistoryPoint[];
  goals: Goal[];
  lifeWheel: LifeWheelEntry[];
  calendarEvents: CalendarEvent[];
  notes: NoteItem[];
  finance: {
    initialBalance: number;
    monthlyBudget: number;
    entries: FinanceEntry[];
    noSpendDates: string[];
  };
  supplements: SupplementItem[];
  lovedPeople: LovedPerson[];
  cycle: CycleCheckIn;
}
