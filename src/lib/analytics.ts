import {
  addDays,
  diffCalendarDays,
  formatDisplayDate,
  formatHoursNumber,
  formatHoursPhrase,
  formatShortWeekday,
  getTodayDateString,
  isWithinLast7Days,
} from './dates';
import type {
  CoachSuggestion,
  ConfidenceRating,
  DailyStudyPoint,
  ExamCountdown,
  SessionFilterState,
  SmartAlert,
  StudySession,
  SubjectSummary,
} from '../types/study';

const SUBJECT_COLOR_MAP: Record<string, string> = {
  maths: '#DC2626',
  math: '#DC2626',
  mathematics: '#DC2626',
  science: '#F97316',
  'social science': '#E11D48',
  hindi: '#F59E0B',
  chemistry: '#D97706',
  biology: '#16A34A',
  english: '#A855F7',
  geography: '#22C55E',
  'computer science': '#FB7185',
  coding: '#FB7185',
  economics: '#EA580C',
};

const FALLBACK_COLORS = [
  '#DC2626',
  '#EA580C',
  '#E11D48',
  '#D97706',
  '#16A34A',
  '#A855F7',
  '#EF4444',
  '#F59E0B',
];

export function normalizeSubjectKey(subject: string): string {
  return subject.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function getSubjectColor(subject: string): string {
  const key = normalizeSubjectKey(subject);
  if (SUBJECT_COLOR_MAP[key]) {
    return SUBJECT_COLOR_MAP[key];
  }
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) {
    hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  }
  return FALLBACK_COLORS[hash % FALLBACK_COLORS.length];
}

export function sortSessionsNewestFirst(sessions: StudySession[]): StudySession[] {
  return [...sessions].sort((a, b) => {
    const dateCompare = b.date.localeCompare(a.date);
    if (dateCompare !== 0) return dateCompare;
    if (b.createdAt !== a.createdAt) return b.createdAt - a.createdAt;
    return b.updatedAt - a.updatedAt;
  });
}

export function computeSubjectSummaries(
  sessions: StudySession[],
  todayStr: string = getTodayDateString(),
): SubjectSummary[] {
  const ordered = sortSessionsNewestFirst(sessions);
  const grouped = new Map<
    string,
    {
      displayName: string;
      totalMinutes: number;
      weeklyMinutes: number;
      sessionCount: number;
      minConfidence: ConfidenceRating;
      confidenceSum: number;
      latestConfidence: ConfidenceRating;
      lastStudiedDate: string;
    }
  >();

  for (const session of ordered) {
    const key = normalizeSubjectKey(session.subject);
    if (!key) continue;

    const weeklyAdd = isWithinLast7Days(session.date, todayStr) ? session.minutes : 0;
    const existing = grouped.get(key);

    if (!existing) {
      grouped.set(key, {
        displayName: session.subject.trim(),
        totalMinutes: session.minutes,
        weeklyMinutes: weeklyAdd,
        sessionCount: 1,
        minConfidence: session.confidence,
        confidenceSum: session.confidence,
        latestConfidence: session.confidence,
        lastStudiedDate: session.date,
      });
    } else {
      existing.totalMinutes += session.minutes;
      existing.weeklyMinutes += weeklyAdd;
      existing.sessionCount += 1;
      existing.confidenceSum += session.confidence;
      if (session.confidence < existing.minConfidence) {
        existing.minConfidence = session.confidence;
      }
      if (session.date > existing.lastStudiedDate) {
        existing.lastStudiedDate = session.date;
        existing.latestConfidence = session.confidence;
        existing.displayName = session.subject.trim();
      }
    }
  }

  const summaries: SubjectSummary[] = [];
  for (const [key, item] of grouped.entries()) {
    const daysSinceLast = Math.max(0, diffCalendarDays(item.lastStudiedDate, todayStr));
    summaries.push({
      key,
      displayName: item.displayName,
      totalMinutes: Math.round(item.totalMinutes * 10) / 10,
      weeklyMinutes: Math.round(item.weeklyMinutes * 10) / 10,
      sessionCount: item.sessionCount,
      minConfidence: item.minConfidence,
      avgConfidence: Math.round((item.confidenceSum / item.sessionCount) * 10) / 10,
      latestConfidence: item.latestConfidence,
      lastStudiedDate: item.lastStudiedDate,
      daysSinceLast,
      color: getSubjectColor(item.displayName),
    });
  }

  return summaries.sort((a, b) => b.totalMinutes - a.totalMinutes);
}

/**
 * Identifies the weakest subject based on the lowest recorded confidence.
 * Ties break by lowest average confidence, then lowest latest confidence, then fewest minutes.
 */
export function computeWeakestSubject(summaries: SubjectSummary[]): SubjectSummary | null {
  if (summaries.length === 0) return null;

  return [...summaries].sort((a, b) => {
    if (a.minConfidence !== b.minConfidence) return a.minConfidence - b.minConfidence;
    if (a.avgConfidence !== b.avgConfidence) return a.avgConfidence - b.avgConfidence;
    if (a.latestConfidence !== b.latestConfidence) return a.latestConfidence - b.latestConfidence;
    return a.totalMinutes - b.totalMinutes;
  })[0];
}

export interface WeeklyStats {
  weeklyMinutes: number;
  weeklyHours: number;
  weeklySessionCount: number;
  remainingHours: number;
  progressPercent: number;
  rawPercent: number;
  goalMet: boolean;
}

export function computeWeeklyStats(
  sessions: StudySession[],
  weeklyGoalHours: number,
  todayStr: string = getTodayDateString(),
): WeeklyStats {
  let weeklyMinutes = 0;
  let weeklySessionCount = 0;

  for (const session of sessions) {
    if (isWithinLast7Days(session.date, todayStr)) {
      weeklyMinutes += session.minutes;
      weeklySessionCount += 1;
    }
  }

  weeklyMinutes = Math.round(weeklyMinutes * 10) / 10;
  const weeklyHours = weeklyMinutes / 60;
  const remainingHours = Math.max(0, weeklyGoalHours - weeklyHours);
  const rawPercent = weeklyGoalHours > 0 ? Math.round((weeklyHours / weeklyGoalHours) * 100) : 0;
  const progressPercent = Math.min(100, Math.max(0, rawPercent));
  const goalMet = weeklyGoalHours > 0 && remainingHours <= 0.01;

  return {
    weeklyMinutes,
    weeklyHours,
    weeklySessionCount,
    remainingHours,
    progressPercent,
    rawPercent,
    goalMet,
  };
}

export function computeDailyBreakdown(
  sessions: StudySession[],
  todayStr: string = getTodayDateString(),
  days: number = 7,
): DailyStudyPoint[] {
  const byDate = new Map<string, { minutes: number; sessionCount: number }>();
  for (const session of sessions) {
    const prev = byDate.get(session.date) ?? { minutes: 0, sessionCount: 0 };
    byDate.set(session.date, {
      minutes: prev.minutes + session.minutes,
      sessionCount: prev.sessionCount + 1,
    });
  }

  const points: DailyStudyPoint[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = addDays(todayStr, -offset);
    const entry = byDate.get(date) ?? { minutes: 0, sessionCount: 0 };
    points.push({
      date,
      shortLabel: offset === 0 ? 'Today' : formatShortWeekday(date),
      fullLabel: formatDisplayDate(date),
      minutes: Math.round(entry.minutes * 10) / 10,
      sessionCount: entry.sessionCount,
    });
  }
  return points;
}

export interface StreakStats {
  currentStreak: number;
  longestStreak: number;
  studiedToday: boolean;
}

export function computeStudyStreak(
  sessions: StudySession[],
  todayStr: string = getTodayDateString(),
): StreakStats {
  const validDates = new Set<string>();
  for (const session of sessions) {
    const diff = diffCalendarDays(session.date, todayStr);
    if (Number.isFinite(diff) && diff >= 0) {
      validDates.add(session.date);
    }
  }

  const studiedToday = validDates.has(todayStr);
  const yesterdayStr = addDays(todayStr, -1);
  let currentStreak = 0;

  let cursor = studiedToday ? todayStr : validDates.has(yesterdayStr) ? yesterdayStr : null;
  while (cursor && validDates.has(cursor)) {
    currentStreak += 1;
    cursor = addDays(cursor, -1);
  }

  const sortedAsc = [...validDates].sort((a, b) => a.localeCompare(b));
  let longestStreak = 0;
  let running = 0;
  let prevDate: string | null = null;
  for (const date of sortedAsc) {
    if (prevDate && diffCalendarDays(prevDate, date) === 1) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) longestStreak = running;
    prevDate = date;
  }

  return { currentStreak, longestStreak, studiedToday };
}

export function generateSmartAlerts(
  sessions: StudySession[],
  weeklyGoalHours: number,
  exams: ExamCountdown[],
  todayStr: string = getTodayDateString(),
): SmartAlert[] {
  const alerts: SmartAlert[] = [];
  const summaries = computeSubjectSummaries(sessions, todayStr);
  const weeklyStats = computeWeeklyStats(sessions, weeklyGoalHours, todayStr);
  const weakest = computeWeakestSubject(summaries);

  // 1. Date-based inactivity alerts (3+ days without studying a subject)
  const neglected = summaries
    .filter((s) => s.daysSinceLast >= 3)
    .sort((a, b) => b.daysSinceLast - a.daysSinceLast);

  for (const subject of neglected.slice(0, 3)) {
    alerts.push({
      id: `inactivity-${subject.key}`,
      kind: 'inactivity',
      severity: subject.daysSinceLast >= 6 ? 'danger' : 'warning',
      title: `Revision Needed · ${subject.displayName}`,
      message: `You haven't studied ${subject.displayName} for ${subject.daysSinceLast} days. Time to revise it!`,
      detail: `Last session: ${formatDisplayDate(subject.lastStudiedDate)} · Lowest confidence: ${subject.minConfidence}/5`,
      actionSubject: subject.displayName,
    });
  }

  if (sessions.length === 0) {
    alerts.push({
      id: 'empty-onboarding',
      kind: 'inactivity',
      severity: 'info',
      title: 'Revision Check',
      message: 'Log a study session to track subject revision gaps.',
    });
  } else if (neglected.length === 0) {
    alerts.push({
      id: 'all-subjects-fresh',
      kind: 'positive',
      severity: 'success',
      title: 'On Track',
      message: `All ${summaries.length} subject${summaries.length === 1 ? '' : 's'} studied in the last 3 days.`,
    });
  }

  // 2. Weekly goal shortfall or completion alert
  if (!weeklyStats.goalMet) {
    const shortfallPhrase = formatHoursPhrase(weeklyStats.remainingHours);
    alerts.push({
      id: 'weekly-goal-shortfall',
      kind: 'goal',
      severity: weeklyStats.progressPercent < 35 && sessions.length > 0 ? 'warning' : 'info',
      title: 'Weekly Target Progress',
      message: `You're ${shortfallPhrase} short of this week's target.`,
      detail: `Logged ${formatHoursNumber(weeklyStats.weeklyHours)} of ${formatHoursNumber(weeklyGoalHours)} hrs in the last 7 days (${weeklyStats.rawPercent}%).`,
    });
  } else {
    const extraHours = Math.max(0, weeklyStats.weeklyHours - weeklyGoalHours);
    alerts.push({
      id: 'weekly-goal-met',
      kind: 'goal',
      severity: 'success',
      title: 'Weekly Target Reached',
      message:
        extraHours >= 0.2
          ? `Goal crushed! You're ${formatHoursPhrase(extraHours)} ahead of this week's ${formatHoursNumber(weeklyGoalHours)}-hour target.`
          : `Weekly target achieved! You've completed ${formatHoursPhrase(weeklyStats.weeklyHours)} this week.`,
      detail: `${weeklyStats.weeklySessionCount} sessions logged across the last 7 days.`,
    });
  }

  // 3. Weakest subject confidence alert (when distinct or <= 2)
  if (weakest && weakest.minConfidence <= 2) {
    alerts.push({
      id: `confidence-${weakest.key}`,
      kind: 'confidence',
      severity: weakest.minConfidence === 1 ? 'danger' : 'warning',
      title: `Low Confidence · ${weakest.displayName}`,
      message: `${weakest.displayName} has your lowest recorded confidence (${weakest.minConfidence}/5).`,
      detail: `Average confidence is ${weakest.avgConfidence.toFixed(1)}/5 across ${weakest.sessionCount} session${weakest.sessionCount === 1 ? '' : 's'}.`,
      actionSubject: weakest.displayName,
    });
  }

  // 4. Nearest upcoming exam countdown alert (date-based daily pace)
  const upcomingExams = exams
    .map((exam) => ({
      exam,
      daysUntil: diffCalendarDays(todayStr, exam.examDate),
    }))
    .filter((item) => Number.isFinite(item.daysUntil) && item.daysUntil >= 0)
    .sort((a, b) => a.daysUntil - b.daysUntil);

  if (upcomingExams.length > 0) {
    const nearest = upcomingExams[0];
    const examSubKey = normalizeSubjectKey(nearest.exam.subject);
    const subjectStats = summaries.find((s) => s.key === examSubKey);
    const weeklyMinsForExam = subjectStats?.weeklyMinutes ?? 0;
    const targetMinutesBeforeExam = 240; // Baseline 4h prep cycle benchmark
    const remainingPrepMins = Math.max(45, targetMinutesBeforeExam - weeklyMinsForExam);

    if (nearest.daysUntil === 0) {
      alerts.push({
        id: `exam-${nearest.exam.id}`,
        kind: 'exam',
        severity: 'warning',
        title: `Exam Today · ${nearest.exam.title}`,
        message: `${nearest.exam.title} (${nearest.exam.subject}) is today — do a calm 20-minute formula or concept recap.`,
        actionSubject: nearest.exam.subject,
      });
    } else {
      const dailyRecommended = Math.min(120, Math.max(20, Math.round(remainingPrepMins / nearest.daysUntil)));
      alerts.push({
        id: `exam-${nearest.exam.id}`,
        kind: 'exam',
        severity: nearest.daysUntil <= 3 ? 'warning' : 'info',
        title: `Exam Countdown · D-${nearest.daysUntil}`,
        message: `${nearest.exam.title} (${nearest.exam.subject}) is in ${nearest.daysUntil} day${nearest.daysUntil === 1 ? '' : 's'} — aim for ~${dailyRecommended} min/day.`,
        detail: subjectStats
          ? `${nearest.exam.subject} studied ${Math.round(weeklyMinsForExam)}m this week · Avg confidence ${subjectStats.avgConfidence.toFixed(1)}/5.`
          : `No recent ${nearest.exam.subject} sessions logged yet.`,
        actionSubject: nearest.exam.subject,
      });
    }
  }

  return alerts;
}

export function generateCoachSuggestions(
  sessions: StudySession[],
  weeklyGoalHours: number,
  exams: ExamCountdown[],
  todayStr: string = getTodayDateString(),
): CoachSuggestion[] {
  if (sessions.length === 0) {
    return [
      {
        id: 'coach-start',
        priority: 'High',
        title: 'Log your baseline study session',
        rationale:
          'Start with 25–45 minutes on your trickiest subject and rate your confidence from 1 to 5 so StudySprint can pinpoint weak areas.',
        actionLabel: 'Start 25m Focus',
        actionMinutes: 25,
      },
    ];
  }

  const suggestions: CoachSuggestion[] = [];
  const summaries = computeSubjectSummaries(sessions, todayStr);
  const weakest = computeWeakestSubject(summaries);
  const weeklyStats = computeWeeklyStats(sessions, weeklyGoalHours, todayStr);
  const neglected = summaries.filter((s) => s.daysSinceLast >= 3).sort((a, b) => b.daysSinceLast - a.daysSinceLast);

  if (neglected.length > 0) {
    const top = neglected[0];
    suggestions.push({
      id: `coach-neglect-${top.key}`,
      priority: 'High',
      title: `Revisit ${top.displayName} today (45 min)`,
      rationale: `${top.displayName} hasn't been reviewed in ${top.daysSinceLast} days and sits at ${top.minConfidence}/5 lowest confidence.`,
      actionLabel: `Log ${top.displayName}`,
      actionSubject: top.displayName,
      actionMinutes: 45,
    });
  } else if (weakest) {
    suggestions.push({
      id: `coach-weakest-${weakest.key}`,
      priority: weakest.minConfidence <= 2 ? 'High' : 'Medium',
      title: `Boost ${weakest.displayName} confidence`,
      rationale: `${weakest.displayName} currently has your lowest recorded confidence (${weakest.minConfidence}/5). Try a focused 30-minute practice problem set.`,
      actionLabel: `Log ${weakest.displayName}`,
      actionSubject: weakest.displayName,
      actionMinutes: 30,
    });
  }

  const upcomingExam = exams
    .map((e) => ({ exam: e, daysUntil: diffCalendarDays(todayStr, e.examDate) }))
    .filter((item) => Number.isFinite(item.daysUntil) && item.daysUntil >= 0)
    .sort((a, b) => a.daysUntil - b.daysUntil)[0];

  if (upcomingExam) {
    const { exam, daysUntil } = upcomingExam;
    const subKey = normalizeSubjectKey(exam.subject);
    const subSummary = summaries.find((s) => s.key === subKey);
    suggestions.push({
      id: `coach-exam-${exam.id}`,
      priority: daysUntil <= 5 ? 'High' : 'Medium',
      title: `Prep block for ${exam.title}`,
      rationale:
        daysUntil === 0
          ? `${exam.title} is today — do a calm 20-minute summary check without cramming.`
          : `${daysUntil} day${daysUntil === 1 ? '' : 's'} until ${exam.title}. ${
              subSummary
                ? `You've logged ${Math.round(subSummary.weeklyMinutes)}m in ${exam.subject} this week.`
                : `You haven't logged ${exam.subject} yet.`
            }`,
      actionLabel: `Log ${exam.subject}`,
      actionSubject: exam.subject,
      actionMinutes: daysUntil === 0 ? 20 : 40,
    });
  }

  if (!weeklyStats.goalMet) {
    const suggestedBlock = weeklyStats.remainingHours <= 1 ? Math.max(15, Math.round(weeklyStats.remainingHours * 60)) : 50;
    suggestions.push({
      id: 'coach-pacing',
      priority: 'Medium',
      title: `Close your ${formatHoursPhrase(weeklyStats.remainingHours)} weekly gap`,
      rationale: `Completing one ${suggestedBlock}-minute deep focus sprint today covers ${Math.min(
        100,
        Math.round((suggestedBlock / 60 / weeklyStats.remainingHours) * 100),
      )}% of your remaining weekly goal.`,
      actionLabel: `Set ${suggestedBlock}m`,
      actionMinutes: suggestedBlock,
    });
  }

  const strongest = [...summaries].sort((a, b) => b.avgConfidence - a.avgConfidence || b.totalMinutes - a.totalMinutes)[0];
  if (strongest && strongest.avgConfidence >= 4) {
    suggestions.push({
      id: `coach-strong-${strongest.key}`,
      priority: 'Keep Up',
      title: `Strong momentum in ${strongest.displayName}`,
      rationale: `You're averaging ${strongest.avgConfidence.toFixed(1)}/5 confidence across ${strongest.sessionCount} ${strongest.displayName} session${strongest.sessionCount === 1 ? '' : 's'}. Keep light 15-minute maintenance checks.`,
    });
  }

  return suggestions.slice(0, 4);
}

export function filterSessions(
  sessions: StudySession[],
  filters: SessionFilterState,
): StudySession[] {
  const ordered = sortSessionsNewestFirst(sessions);
  const query = filters.query.trim().toLowerCase();

  return ordered.filter((session) => {
    if (filters.subjectKey && filters.subjectKey !== 'all') {
      if (normalizeSubjectKey(session.subject) !== filters.subjectKey) {
        return false;
      }
    }

    if (filters.fromDate && session.date < filters.fromDate) {
      return false;
    }

    if (filters.toDate && session.date > filters.toDate) {
      return false;
    }

    if (filters.onlyLowConfidence && session.confidence > 2) {
      return false;
    }

    if (query) {
      const haystack = `${session.subject} ${session.topic} ${session.date} confidence ${session.confidence}`.toLowerCase();
      if (!haystack.includes(query)) {
        return false;
      }
    }

    return true;
  });
}
