import { beforeEach, describe, expect, it } from 'vitest';
import {
  computeStudyStreak,
  computeSubjectSummaries,
  computeWeakestSubject,
  computeWeeklyStats,
  filterSessions,
  generateSmartAlerts,
  sortSessionsNewestFirst,
} from '../lib/analytics';
import {
  addDays,
  diffCalendarDays,
  isWithinLast7Days,
  parseLocalDate,
} from '../lib/dates';
import {
  DEMO_STORAGE_KEY,
  REAL_STORAGE_KEY,
  createEmptyWorkspace,
  createSeedWorkspace,
  loadPreferences,
  loadWorkspace,
  savePreferences,
  saveWorkspace,
} from '../lib/storage';
import {
  validateExamInput,
  validateSessionInput,
  validateWeeklyGoal,
} from '../lib/validation';
import type { StudySession } from '../types/study';

describe('Date helpers', () => {
  it('rejects impossible calendar dates like Feb 30 or month 13', () => {
    expect(parseLocalDate('2026-02-30')).toBeNull();
    expect(parseLocalDate('2026-13-01')).toBeNull();
    expect(parseLocalDate('2026-04-31')).toBeNull();
    expect(parseLocalDate('2026-02-28')).not.toBeNull();
  });

  it('computes calendar day differences cleanly', () => {
    expect(diffCalendarDays('2026-12-16', '2026-12-19')).toBe(3);
    expect(diffCalendarDays('2026-12-20', '2026-12-19')).toBe(-1);
  });

  it('treats "this week" strictly as today and the 6 days before it', () => {
    const today = '2026-12-19';
    expect(isWithinLast7Days('2026-12-19', today)).toBe(true);
    expect(isWithinLast7Days('2026-12-13', today)).toBe(true);
    expect(isWithinLast7Days('2026-12-12', today)).toBe(false);
    expect(isWithinLast7Days('2026-12-20', today)).toBe(false);
  });
});

describe('Validation rules (F1 & Goal)', () => {
  const today = '2026-12-19';

  it('rejects blank fields, negative/zero minutes, and invalid confidence', () => {
    const res = validateSessionInput(
      { date: '', subject: '   ', topic: '', minutes: '-10', confidence: null },
      today,
    );
    expect(res.valid).toBe(false);
    expect(res.errors.date).toBeDefined();
    expect(res.errors.subject).toBeDefined();
    expect(res.errors.minutes).toBeDefined();
    expect(res.errors.confidence).toBeDefined();
  });

  it('rejects future dates and impossible dates', () => {
    const futureRes = validateSessionInput(
      { date: '2026-12-20', subject: 'Maths', topic: '', minutes: '45', confidence: 4 },
      today,
    );
    expect(futureRes.valid).toBe(false);
    expect(futureRes.errors.date).toMatch(/Future/i);

    const impossibleRes = validateSessionInput(
      { date: '2026-02-30', subject: 'Maths', topic: '', minutes: '45', confidence: 4 },
      today,
    );
    expect(impossibleRes.valid).toBe(false);
    expect(impossibleRes.errors.date).toBeDefined();
  });

  it('rejects sessions longer than 24 hours (1,440 minutes)', () => {
    const res = validateSessionInput(
      { date: today, subject: 'Maths', topic: '', minutes: '1500', confidence: 4 },
      today,
    );
    expect(res.valid).toBe(false);
    expect(res.errors.minutes).toMatch(/1,440/);
  });

  it('accepts valid session data and trims whitespace', () => {
    const res = validateSessionInput(
      { date: today, subject: '  Maths  ', topic: '  Algebra  ', minutes: '45', confidence: 3 },
      today,
    );
    expect(res.valid).toBe(true);
    expect(res.sanitized).toEqual({
      date: today,
      subject: 'Maths',
      topic: 'Algebra',
      minutes: 45,
      confidence: 3,
    });
  });

  it('validates weekly goal hours and exam dates', () => {
    expect(validateWeeklyGoal('0').valid).toBe(false);
    expect(validateWeeklyGoal('-5').valid).toBe(false);
    expect(validateWeeklyGoal('200').valid).toBe(false);
    expect(validateWeeklyGoal('12.5')).toEqual({ valid: true, value: 12.5 });

    const pastExam = validateExamInput(
      { title: 'Quiz', subject: 'Maths', examDate: '2026-12-18' },
      today,
    );
    expect(pastExam.valid).toBe(false);
  });
});

describe('Analytics, alerts, filtering, and isolated demo/real storage', () => {
  const today = '2026-12-19';

  beforeEach(() => {
    window.localStorage.clear();
  });

  it('produces exact sample metrics and alerts from seed data', () => {
    const seed = createSeedWorkspace(today);
    const summaries = computeSubjectSummaries(seed.sessions, today);
    const weakest = computeWeakestSubject(summaries);
    const weekly = computeWeeklyStats(seed.sessions, seed.weeklyGoalHours, today);
    const alerts = generateSmartAlerts(seed.sessions, seed.weeklyGoalHours, seed.exams, today);
    const streak = computeStudyStreak(seed.sessions, today);

    expect(weekly.weeklyHours).toBe(3);
    expect(weekly.remainingHours).toBe(7);
    expect(weakest?.displayName).toBe('Science');
    expect(weakest?.minConfidence).toBe(2);
    expect(streak.currentStreak).toBe(4);
    expect(seed.exams.some((e) => e.title === 'Science Preboard')).toBe(true);

    const messages = alerts.map((a) => a.message);
    expect(messages).toContain("You haven't studied Science for 3 days. Time to revise it!");
    expect(messages).toContain("You're 7 hours short of this week's target.");
  });

  it('removes Science inactivity alert as soon as a recent Science session is added', () => {
    const seed = createSeedWorkspace(today);
    const newSession: StudySession = {
      id: 'new-sci',
      date: today,
      subject: 'Science',
      topic: 'Acids & Bases',
      minutes: 60,
      confidence: 4,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    const updatedSessions = [newSession, ...seed.sessions];
    const alerts = generateSmartAlerts(updatedSessions, seed.weeklyGoalHours, seed.exams, today);

    expect(alerts.some((a) => a.message.includes("haven't studied Science"))).toBe(false);
    expect(alerts.some((a) => a.message.includes("You're 6 hours short"))).toBe(true);
  });

  it('sorts newest first and filters by query, subject, and date range', () => {
    const seed = createSeedWorkspace(today);
    const sorted = sortSessionsNewestFirst(seed.sessions);
    expect(sorted[0].date).toBe(today);

    const filtered = filterSessions(seed.sessions, {
      query: 'algebra',
      subjectKey: 'maths',
      fromDate: addDays(today, -1),
      toDate: today,
      onlyLowConfidence: false,
    });
    expect(filtered).toHaveLength(1);
    expect(filtered[0].subject).toBe('Maths');
  });

  it('keeps demo and personal workspaces completely isolated in storage', () => {
    const demoLoad = loadWorkspace(true, today);
    expect(demoLoad.sessions.length).toBe(5);
    expect(window.localStorage.getItem(DEMO_STORAGE_KEY)).not.toBeNull();

    const realLoad = loadWorkspace(false, today);
    expect(realLoad.sessions).toEqual([]);
    expect(realLoad.exams).toEqual([]);
    expect(window.localStorage.getItem(REAL_STORAGE_KEY)).not.toBeNull();

    saveWorkspace(true, createEmptyWorkspace());
    expect(loadWorkspace(true, today).sessions).toEqual([]);

    savePreferences({ theme: 'light', demoMode: false, soundEnabled: false });
    expect(loadPreferences()).toEqual({ theme: 'light', demoMode: false, soundEnabled: false });
  });
});
