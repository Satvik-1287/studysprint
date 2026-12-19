export type ConfidenceRating = 1 | 2 | 3 | 4 | 5;
export type ThemeMode = 'light' | 'dark';

export interface StudySession {
  id: string;
  date: string; // Local calendar date YYYY-MM-DD
  subject: string;
  topic: string;
  minutes: number;
  confidence: ConfidenceRating;
  createdAt: number;
  updatedAt: number;
}

export interface ExamCountdown {
  id: string;
  title: string;
  subject: string;
  examDate: string; // Local calendar date YYYY-MM-DD
  createdAt: number;
}

export interface StudyWorkspaceData {
  version: 1;
  weeklyGoalHours: number;
  sessions: StudySession[];
  exams: ExamCountdown[];
}

export interface AppPreferences {
  theme: ThemeMode;
  demoMode: boolean;
  soundEnabled: boolean;
}

export interface SessionFormInput {
  date: string;
  subject: string;
  topic: string;
  minutes: string;
  confidence: number | null;
}

export interface SessionValidationErrors {
  date?: string;
  subject?: string;
  topic?: string;
  minutes?: string;
  confidence?: string;
}

export interface ExamFormInput {
  title: string;
  subject: string;
  examDate: string;
}

export interface ExamValidationErrors {
  title?: string;
  subject?: string;
  examDate?: string;
}

export type AlertSeverity = 'danger' | 'warning' | 'info' | 'success';

export interface SmartAlert {
  id: string;
  kind: 'inactivity' | 'goal' | 'confidence' | 'exam' | 'positive';
  severity: AlertSeverity;
  title: string;
  message: string;
  detail?: string;
  actionSubject?: string;
}

export interface SubjectSummary {
  key: string;
  displayName: string;
  totalMinutes: number;
  weeklyMinutes: number;
  sessionCount: number;
  minConfidence: ConfidenceRating;
  avgConfidence: number;
  latestConfidence: ConfidenceRating;
  lastStudiedDate: string;
  daysSinceLast: number;
  color: string;
}

export interface DailyStudyPoint {
  date: string;
  shortLabel: string;
  fullLabel: string;
  minutes: number;
  sessionCount: number;
}

export interface CoachSuggestion {
  id: string;
  priority: 'High' | 'Medium' | 'Keep Up';
  title: string;
  rationale: string;
  actionLabel?: string;
  actionSubject?: string;
  actionMinutes?: number;
}

export interface SessionFilterState {
  query: string;
  subjectKey: string;
  fromDate: string;
  toDate: string;
  onlyLowConfidence: boolean;
}
