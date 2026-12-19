import { addDays, getTodayDateString, parseLocalDate } from './dates';
import type {
  AppPreferences,
  ConfidenceRating,
  ExamCountdown,
  StudySession,
  StudyWorkspaceData,
} from '../types/study';

export const PREFS_STORAGE_KEY = 'studysprint_prefs_v2';
export const DEMO_STORAGE_KEY = 'studysprint_demo_v2';
export const REAL_STORAGE_KEY = 'studysprint_workspace_v2';
export const DEFAULT_WEEKLY_GOAL_HOURS = 10;

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function createSeedWorkspace(todayStr: string = getTodayDateString()): StudyWorkspaceData {
  const now = Date.now();
  const sessions: StudySession[] = [
    {
      id: 'seed-maths-today',
      date: todayStr,
      subject: 'Maths',
      topic: 'Algebra',
      minutes: 45,
      confidence: 3,
      createdAt: now - 1000 * 60 * 30,
      updatedAt: now - 1000 * 60 * 30,
    },
    {
      id: 'seed-english-today',
      date: todayStr,
      subject: 'English',
      topic: 'Essay Structure',
      minutes: 35,
      confidence: 4,
      createdAt: now - 1000 * 60 * 90,
      updatedAt: now - 1000 * 60 * 90,
    },
    {
      id: 'seed-social-1d',
      date: addDays(todayStr, -1),
      subject: 'Social Science',
      topic: 'Civics & Democracy',
      minutes: 50,
      confidence: 3,
      createdAt: now - 1000 * 60 * 60 * 24,
      updatedAt: now - 1000 * 60 * 60 * 24,
    },
    {
      id: 'seed-hindi-2d',
      date: addDays(todayStr, -2),
      subject: 'Hindi',
      topic: 'Vyakaran & Sahitya',
      minutes: 30,
      confidence: 5,
      createdAt: now - 1000 * 60 * 60 * 48,
      updatedAt: now - 1000 * 60 * 60 * 48,
    },
    {
      id: 'seed-science-3d',
      date: addDays(todayStr, -3),
      subject: 'Science',
      topic: 'Chemical Reactions',
      minutes: 20,
      confidence: 2,
      createdAt: now - 1000 * 60 * 60 * 72,
      updatedAt: now - 1000 * 60 * 60 * 72,
    },
  ];

  const exams: ExamCountdown[] = [
    {
      id: 'seed-exam-maths',
      title: 'Algebra Quiz',
      subject: 'Maths',
      examDate: addDays(todayStr, 5),
      createdAt: now - 1000 * 60 * 120,
    },
    {
      id: 'seed-exam-science',
      title: 'Science Preboard',
      subject: 'Science',
      examDate: addDays(todayStr, 10),
      createdAt: now - 1000 * 60 * 180,
    },
  ];

  return {
    version: 1,
    weeklyGoalHours: DEFAULT_WEEKLY_GOAL_HOURS,
    sessions,
    exams,
  };
}

export function createEmptyWorkspace(): StudyWorkspaceData {
  return {
    version: 1,
    weeklyGoalHours: DEFAULT_WEEKLY_GOAL_HOURS,
    sessions: [],
    exams: [],
  };
}

function isValidConfidence(val: unknown): val is ConfidenceRating {
  return typeof val === 'number' && Number.isInteger(val) && val >= 1 && val <= 5;
}

function sanitizeSession(raw: unknown): StudySession | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;
  if (typeof candidate.id !== 'string' || !candidate.id.trim()) return null;
  if (typeof candidate.date !== 'string' || !parseLocalDate(candidate.date)) return null;
  if (typeof candidate.subject !== 'string' || !candidate.subject.trim()) return null;
  if (
    typeof candidate.minutes !== 'number' ||
    !Number.isFinite(candidate.minutes) ||
    candidate.minutes <= 0 ||
    candidate.minutes > 1440
  ) {
    return null;
  }
  if (!isValidConfidence(candidate.confidence)) return null;

  return {
    id: candidate.id,
    date: candidate.date,
    subject: candidate.subject.trim(),
    topic: typeof candidate.topic === 'string' ? candidate.topic.trim() : '',
    minutes: Math.round(candidate.minutes * 10) / 10,
    confidence: candidate.confidence,
    createdAt: typeof candidate.createdAt === 'number' ? candidate.createdAt : Date.now(),
    updatedAt: typeof candidate.updatedAt === 'number' ? candidate.updatedAt : Date.now(),
  };
}

function sanitizeExam(raw: unknown): ExamCountdown | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;
  if (typeof candidate.id !== 'string' || !candidate.id.trim()) return null;
  if (typeof candidate.title !== 'string' || !candidate.title.trim()) return null;
  if (typeof candidate.subject !== 'string' || !candidate.subject.trim()) return null;
  if (typeof candidate.examDate !== 'string' || !parseLocalDate(candidate.examDate)) return null;

  return {
    id: candidate.id,
    title: candidate.title.trim(),
    subject: candidate.subject.trim(),
    examDate: candidate.examDate,
    createdAt: typeof candidate.createdAt === 'number' ? candidate.createdAt : Date.now(),
  };
}

export function loadPreferences(): AppPreferences {
  const defaults: AppPreferences = { theme: 'dark', demoMode: true, soundEnabled: true };
  if (typeof window === 'undefined' || !window.localStorage) {
    return defaults;
  }
  try {
    const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!raw) {
      savePreferences(defaults);
      return defaults;
    }
    const parsed = JSON.parse(raw) as Partial<AppPreferences>;
    return {
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      demoMode: typeof parsed.demoMode === 'boolean' ? parsed.demoMode : true,
      soundEnabled: typeof parsed.soundEnabled === 'boolean' ? parsed.soundEnabled : true,
    };
  } catch {
    return defaults;
  }
}

export function savePreferences(prefs: AppPreferences): boolean {
  if (typeof window === 'undefined' || !window.localStorage) {
    return false;
  }
  try {
    window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    return true;
  } catch {
    return false;
  }
}

export function getWorkspaceStorageKey(demoMode: boolean): string {
  return demoMode ? DEMO_STORAGE_KEY : REAL_STORAGE_KEY;
}

export function loadWorkspace(
  demoMode: boolean,
  todayStr: string = getTodayDateString(),
): StudyWorkspaceData {
  const fallback = demoMode ? createSeedWorkspace(todayStr) : createEmptyWorkspace();
  if (typeof window === 'undefined' || !window.localStorage) {
    return fallback;
  }

  const key = getWorkspaceStorageKey(demoMode);
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      saveWorkspace(demoMode, fallback);
      return fallback;
    }

    const parsed = JSON.parse(raw) as Partial<StudyWorkspaceData>;
    if (!parsed || typeof parsed !== 'object') {
      saveWorkspace(demoMode, fallback);
      return fallback;
    }

    const weeklyGoalHours =
      typeof parsed.weeklyGoalHours === 'number' &&
      Number.isFinite(parsed.weeklyGoalHours) &&
      parsed.weeklyGoalHours > 0 &&
      parsed.weeklyGoalHours <= 168
        ? Math.round(parsed.weeklyGoalHours * 10) / 10
        : DEFAULT_WEEKLY_GOAL_HOURS;

    const sessions = Array.isArray(parsed.sessions)
      ? parsed.sessions.map(sanitizeSession).filter((s): s is StudySession => s !== null)
      : [];

    const exams = Array.isArray(parsed.exams)
      ? parsed.exams.map(sanitizeExam).filter((e): e is ExamCountdown => e !== null)
      : [];

    return {
      version: 1,
      weeklyGoalHours,
      sessions,
      exams,
    };
  } catch {
    saveWorkspace(demoMode, fallback);
    return fallback;
  }
}

export function saveWorkspace(demoMode: boolean, data: StudyWorkspaceData): boolean {
  if (typeof window === 'undefined' || !window.localStorage) {
    return false;
  }
  try {
    window.localStorage.setItem(getWorkspaceStorageKey(demoMode), JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
