import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Clock,
  Settings,
} from 'lucide-react';
import { ActionToast, type AppNotification } from './components/ActionToast';
import { BonusStudioCard } from './components/BonusStudioCard';
import { DashboardOverview } from './components/DashboardOverview';
import { EditSessionModal } from './components/EditSessionModal';
import { FireStreakIcon } from './components/FireStreakIcon';
import { FocusLogSection, type LogPrefillPayload } from './components/FocusLogSection';
import { MouseTrailer } from './components/MouseTrailer';
import { SessionHistoryCard } from './components/SessionHistoryCard';
import { SettingsModal } from './components/SettingsModal';
import { SmartAlertsBanner } from './components/SmartAlertsBanner';
import { SplashScreen } from './components/SplashScreen';
import { StreakModal } from './components/StreakModal';
import { SubjectChartCard } from './components/SubjectChartCard';
import {
  computeDailyBreakdown,
  computeStudyStreak,
  computeSubjectSummaries,
  computeWeakestSubject,
  computeWeeklyStats,
  filterSessions,
  generateCoachSuggestions,
  generateSmartAlerts,
} from './lib/analytics';
import { diffCalendarDays, formatHoursPhrase, getTodayDateString } from './lib/dates';
import {
  createEmptyWorkspace,
  createSeedWorkspace,
  generateId,
  loadPreferences,
  loadWorkspace,
  savePreferences,
  saveWorkspace,
} from './lib/storage';
import {
  playClickSound,
  playCloseSound,
  playConfidenceSound,
  playEditSound,
  playNotificationSound,
  playResetSound,
  playSettingsSound,
  playTabSound,
  playTimerCompleteSound,
  playTimerPauseSound,
  playTimerStartSound,
  stopTimerCompleteSound,
  unlockAudio,
} from './lib/sound';
import type { SanitizedSessionValues } from './lib/validation';
import type {
  AppPreferences,
  SessionFilterState,
  StudySession,
  StudyWorkspaceData,
  ThemeMode,
} from './types/study';

interface AppProps {
  skipSplash?: boolean;
}

const EMPTY_FILTERS: SessionFilterState = {
  query: '',
  subjectKey: 'all',
  fromDate: '',
  toDate: '',
  onlyLowConfidence: false,
};

export function App({ skipSplash = false }: AppProps) {
  const [todayStr, setTodayStr] = useState<string>(() => getTodayDateString());
  const [prefs, setPrefs] = useState<AppPreferences>(() => loadPreferences());
  const [workspace, setWorkspace] = useState<StudyWorkspaceData>(() =>
    loadWorkspace(loadPreferences().demoMode, getTodayDateString()),
  );
  const [filters, setFilters] = useState<SessionFilterState>(EMPTY_FILTERS);
  const [editingSession, setEditingSession] = useState<StudySession | null>(null);
  const [logPrefill, setLogPrefill] = useState<LogPrefillPayload | null>(null);
  const [notification, setNotification] = useState<AppNotification | null>(null);
  const [lastDeletedSession, setLastDeletedSession] = useState<StudySession | null>(null);
  const [settingsOpen, setSettingsOpen] = useState<boolean>(false);
  const [streakOpen, setStreakOpen] = useState<boolean>(false);
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const spotlightRef = useRef<HTMLDivElement>(null);

  // Full-screen 2.5s intro splash on open
  const [showSplash, setShowSplash] = useState<boolean>(!skipSplash);
  const [splashFading, setSplashFading] = useState<boolean>(false);

  useEffect(() => {
    if (skipSplash) {
      setShowSplash(false);
      return;
    }
    const fadeTimer = window.setTimeout(() => setSplashFading(true), 2150);
    const hideTimer = window.setTimeout(() => setShowSplash(false), 2550);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [skipSplash]);

  // Sync theme class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', prefs.theme === 'dark');
    savePreferences(prefs);
  }, [prefs]);

  // Global sound router for interactive controls
  useEffect(() => {
    const handleClickSound = (e: MouseEvent) => {
      if (!prefs.soundEnabled) return;
      if (!(e.target instanceof Element)) return;
      const target = e.target.closest(
        'button, a, [role="tab"], [role="switch"], [role="radio"]',
      );
      if (!target) return;
      unlockAudio();
      if (target.getAttribute('data-sound') === 'custom') return;

      const label = (
        target.getAttribute('aria-label') ||
        target.textContent ||
        ''
      ).toLowerCase();

      if (
        label.includes('close') ||
        label.includes('dismiss') ||
        label.includes('cancel')
      ) {
        playCloseSound();
        return;
      }

      if (label.includes('edit')) {
        playEditSound();
        return;
      }

      if (label.includes('reset')) {
        playResetSound();
        return;
      }

      if (label.includes('start focus') || label.includes('resume')) {
        stopTimerCompleteSound();
        playTimerStartSound();
        return;
      }

      if (label.includes('pause')) {
        playTimerPauseSound();
        return;
      }

      if (
        target.getAttribute('role') === 'tab' ||
        target.getAttribute('role') === 'switch'
      ) {
        playTabSound();
        return;
      }

      if (label.includes('confidence')) {
        const match = /[1-5]/.exec(label);
        playConfidenceSound(match ? Number(match[0]) : 3);
        return;
      }

      playClickSound();
    };
    document.addEventListener('click', handleClickSound, { passive: true });
    return () => document.removeEventListener('click', handleClickSound);
  }, [prefs.soundEnabled]);

  // Persist current workspace (demo or personal) automatically
  useEffect(() => {
    saveWorkspace(prefs.demoMode, workspace);
  }, [prefs.demoMode, workspace]);

  // Cursor spotlight tracking (isolated to spotlight element) + scroll progress bar
  useEffect(() => {
    let rafId = 0;
    const handlePointerMove = (e: PointerEvent) => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        if (spotlightRef.current) {
          spotlightRef.current.style.setProperty('--cursor-x', `${e.clientX}px`);
          spotlightRef.current.style.setProperty('--cursor-y', `${e.clientY}px`);
        }
      });
    };

    const handleScroll = () => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setScrollProgress(0);
        return;
      }
      setScrollProgress(Math.min(1, Math.max(0, window.scrollY / docHeight)));
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  // Refresh todayStr if tab stays open across midnight
  useEffect(() => {
    const syncToday = () => {
      const current = getTodayDateString();
      setTodayStr((prev) => (prev === current ? prev : current));
    };
    window.addEventListener('focus', syncToday);
    const timer = window.setInterval(syncToday, 60_000);
    return () => {
      window.removeEventListener('focus', syncToday);
      window.clearInterval(timer);
    };
  }, []);

  // Auto-dismiss top notification
  useEffect(() => {
    if (!notification) return;
    const timeout = notification.durationMs ?? 5500;
    const id = window.setTimeout(() => {
      setNotification(null);
      setLastDeletedSession(null);
    }, timeout);
    return () => window.clearTimeout(id);
  }, [notification]);

  const subjectSummaries = useMemo(
    () => computeSubjectSummaries(workspace.sessions, todayStr),
    [workspace.sessions, todayStr],
  );

  const weeklyStats = useMemo(
    () => computeWeeklyStats(workspace.sessions, workspace.weeklyGoalHours, todayStr),
    [workspace.sessions, workspace.weeklyGoalHours, todayStr],
  );

  const weakestSubject = useMemo(
    () => computeWeakestSubject(subjectSummaries),
    [subjectSummaries],
  );

  const dailyPoints = useMemo(
    () => computeDailyBreakdown(workspace.sessions, todayStr, 7),
    [workspace.sessions, todayStr],
  );

  const streak = useMemo(
    () => computeStudyStreak(workspace.sessions, todayStr),
    [workspace.sessions, todayStr],
  );

  const smartAlerts = useMemo(
    () =>
      generateSmartAlerts(
        workspace.sessions,
        workspace.weeklyGoalHours,
        workspace.exams,
        todayStr,
      ),
    [workspace.sessions, workspace.weeklyGoalHours, workspace.exams, todayStr],
  );

  const coachSuggestions = useMemo(
    () =>
      generateCoachSuggestions(
        workspace.sessions,
        workspace.weeklyGoalHours,
        workspace.exams,
        todayStr,
      ),
    [workspace.sessions, workspace.weeklyGoalHours, workspace.exams, todayStr],
  );

  const filteredSessions = useMemo(
    () => filterSessions(workspace.sessions, filters),
    [workspace.sessions, filters],
  );

  const nearestExam = useMemo(() => {
    const upcoming = workspace.exams
      .map((exam) => ({
        exam,
        daysUntil: diffCalendarDays(todayStr, exam.examDate),
      }))
      .filter((item) => Number.isFinite(item.daysUntil) && item.daysUntil >= 0)
      .sort((a, b) => a.daysUntil - b.daysUntil);
    return upcoming[0] ?? null;
  }, [workspace.exams, todayStr]);

  const existingSubjects = useMemo(
    () => subjectSummaries.map((s) => s.displayName),
    [subjectSummaries],
  );

  const pushToast = (payload: Omit<AppNotification, 'id'>, playTone = true) => {
    setNotification({
      id: Date.now() + Math.random(),
      ...payload,
    });
    if (playTone && prefs.soundEnabled) {
      playNotificationSound(payload.tone);
    }
  };

  const handleSaveSession = (
    values: SanitizedSessionValues,
    source: 'timer-auto' | 'timer-manual' | 'custom' = 'custom',
  ) => {
    const now = Date.now();
    const newSession: StudySession = {
      id: generateId(),
      date: values.date,
      subject: values.subject,
      topic: values.topic,
      minutes: values.minutes,
      confidence: values.confidence,
      createdAt: now,
      updatedAt: now,
    };
    setWorkspace((prev) => ({
      ...prev,
      sessions: [newSession, ...prev.sessions],
    }));
    setLastDeletedSession(null);
    if (source === 'timer-auto') {
      if (prefs.soundEnabled) {
        playTimerCompleteSound();
      }
      pushToast(
        {
          tone: 'timer-save',
          title: `Timer Complete · ${values.subject}`,
          detail: `Auto-saved ${values.minutes}m · Confidence ${values.confidence}/5`,
          durationMs: 45000,
        },
        false,
      );
      return;
    }
    pushToast({
      tone: source === 'timer-manual' ? 'timer-save' : 'session-add',
      title: `Session Logged · ${values.subject}`,
      detail: `${values.minutes}m · Confidence ${values.confidence}/5`,
    });
  };

  const handleEditSave = (sessionId: string, updated: SanitizedSessionValues) => {
    setWorkspace((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              date: updated.date,
              subject: updated.subject,
              topic: updated.topic,
              minutes: updated.minutes,
              confidence: updated.confidence,
              updatedAt: Date.now(),
            }
          : s,
      ),
    }));
    setLastDeletedSession(null);
    pushToast({
      tone: 'session-edit',
      title: `Session Updated · ${updated.subject}`,
      detail: `${updated.minutes}m · Confidence ${updated.confidence}/5`,
    });
  };

  const handleDeleteSession = (sessionId: string) => {
    const target = workspace.sessions.find((s) => s.id === sessionId);
    if (!target) return;
    setWorkspace((prev) => ({
      ...prev,
      sessions: prev.sessions.filter((s) => s.id !== sessionId),
    }));
    setLastDeletedSession(target);
    pushToast({
      tone: 'session-delete',
      title: `Deleted ${target.subject} (${target.minutes}m)`,
      detail: 'Removed from study history',
      canUndo: true,
    });
  };

  const handleUndoDelete = () => {
    if (!lastDeletedSession) return;
    const restored = lastDeletedSession;
    setWorkspace((prev) => ({
      ...prev,
      sessions: prev.sessions.some((s) => s.id === restored.id)
        ? prev.sessions
        : [restored, ...prev.sessions],
    }));
    setLastDeletedSession(null);
    pushToast({
      tone: 'session-undo',
      title: `Restored ${restored.subject}`,
      detail: `${restored.minutes}m returned to history`,
    });
  };

  const handleUpdateGoal = (newGoalHours: number) => {
    setWorkspace((prev) => ({
      ...prev,
      weeklyGoalHours: newGoalHours,
    }));
    pushToast({
      tone: 'goal-update',
      title: 'Weekly Goal Updated',
      detail: `Target set to ${formatHoursPhrase(newGoalHours)} per week`,
    });
  };

  const handleFocusSubject = (payload: {
    mode?: 'timer' | 'custom';
    subject?: string;
    minutes?: number;
    topic?: string;
  }) => {
    setLogPrefill({
      id: Date.now(),
      ...payload,
    });
    document.getElementById('focus-timer-hero')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleAddExam = (exam: { title: string; subject: string; examDate: string }) => {
    setWorkspace((prev) => ({
      ...prev,
      exams: [
        ...prev.exams,
        {
          id: generateId(),
          title: exam.title,
          subject: exam.subject,
          examDate: exam.examDate,
          createdAt: Date.now(),
        },
      ],
    }));
    pushToast({
      tone: 'exam-add',
      title: `Exam Added · ${exam.title}`,
      detail: `${exam.subject} on ${exam.examDate}`,
    });
  };

  const handleDeleteExam = (examId: string) => {
    const target = workspace.exams.find((e) => e.id === examId);
    setWorkspace((prev) => ({
      ...prev,
      exams: prev.exams.filter((e) => e.id !== examId),
    }));
    pushToast({
      tone: 'exam-delete',
      title: target ? `Removed ${target.title}` : 'Exam Removed',
    });
  };

  const handleToggleTheme = (theme: ThemeMode) => {
    setPrefs((prev) => ({ ...prev, theme }));
    pushToast({
      tone: theme === 'dark' ? 'theme-dark' : 'theme-light',
      title: theme === 'dark' ? 'Pitch-Black Dark Mode On' : 'Light Mode On',
      detail: 'Theme updated across StudySprint',
    });
  };

  const handleToggleSound = (soundEnabled: boolean) => {
    setPrefs((prev) => ({ ...prev, soundEnabled }));
    setNotification({
      id: Date.now() + Math.random(),
      tone: soundEnabled ? 'sound-on' : 'sound-off',
      title: soundEnabled ? 'Sound Effects Enabled' : 'Sound Effects Muted',
      detail: soundEnabled ? 'Clicks, alerts & timer chime active' : 'Audio feedback muted',
    });
    if (soundEnabled) {
      unlockAudio();
      playSettingsSound();
    } else {
      stopTimerCompleteSound();
    }
  };

  const handleToggleDemoMode = (nextDemoMode: boolean) => {
    saveWorkspace(prefs.demoMode, workspace);
    setPrefs((prev) => ({ ...prev, demoMode: nextDemoMode }));
    setWorkspace(loadWorkspace(nextDemoMode, todayStr));
    setFilters(EMPTY_FILTERS);
    setEditingSession(null);
    setLastDeletedSession(null);
    pushToast({
      tone: nextDemoMode ? 'demo-on' : 'demo-off',
      title: nextDemoMode ? 'Demo Mode Enabled' : 'Personal Workspace Active',
      detail: nextDemoMode
        ? 'Showing sample study logs & exams'
        : 'Clean workspace with your own saved data',
    });
  };

  const handleResetDemoData = () => {
    const freshSeed = createSeedWorkspace(todayStr);
    saveWorkspace(true, freshSeed);
    if (prefs.demoMode) {
      setWorkspace(freshSeed);
    }
    setFilters(EMPTY_FILTERS);
    setLastDeletedSession(null);
    pushToast({
      tone: 'reset',
      title: 'Demo Data Reset',
      detail: 'Sample sessions and exams restored',
    });
  };

  const handleClearCurrentWorkspace = () => {
    const cleared = createEmptyWorkspace();
    setWorkspace(cleared);
    saveWorkspace(prefs.demoMode, cleared);
    setFilters(EMPTY_FILTERS);
    setLastDeletedSession(null);
    pushToast({
      tone: 'clear',
      title: 'Workspace Cleared',
      detail: 'All sessions and exams removed',
    });
  };

  const handleExportData = () => {
    const blob = new Blob([JSON.stringify(workspace, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `studysprint-${prefs.demoMode ? 'demo' : 'workspace'}-${todayStr}.json`;
    link.click();
    URL.revokeObjectURL(url);
    pushToast({
      tone: 'export',
      title: 'Backup Exported',
      detail: `Downloaded JSON for ${prefs.demoMode ? 'Demo' : 'Personal'} workspace`,
    });
  };

  const handleOpenSettings = () => {
    setSettingsOpen(true);
    if (prefs.soundEnabled) {
      unlockAudio();
      playSettingsSound();
    }
  };

  const handleOpenStreak = () => {
    setStreakOpen(true);
    pushToast({
      tone: 'streak',
      title: `${streak.currentStreak}-Day Study Streak`,
      detail: `Longest streak: ${streak.longestStreak} days`,
    });
  };

  // Show only the full-screen splash while intro is active
  if (showSplash) {
    return (
      <SplashScreen
        visible={showSplash}
        fadingOut={splashFading}
        goalPercent={weeklyStats.progressPercent}
      />
    );
  }

  return (
    <div className="relative min-h-screen bg-neutral-50 text-neutral-900 dark:bg-black dark:text-neutral-100 overflow-x-hidden">
      {/* Desktop/pointer intelligent mouse trailer */}
      <MouseTrailer />

      {/* Cursor-reactive subtle spotlight */}
      <div
        ref={spotlightRef}
        aria-hidden="true"
        className="cursor-spotlight pointer-events-none fixed inset-0 z-0 transition-opacity duration-300"
      />

      {/* Scroll progress bar */}
      <div
        aria-hidden="true"
        className="fixed top-0 left-0 z-50 h-0.5 w-full origin-left bg-red-600"
        style={{ transform: `scaleX(${scrollProgress})` }}
      />

      {/* Upward themed action notification */}
      <ActionToast
        notification={notification}
        onUndo={handleUndoDelete}
        onDismiss={() => {
          stopTimerCompleteSound();
          setNotification(null);
          setLastDeletedSession(null);
        }}
      />

      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-neutral-200 bg-white/90 backdrop-blur-md dark:border-neutral-900 dark:bg-black/90">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            <div className="btn-interactive flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-red-600 text-white shadow-sm">
              <Clock className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </div>
            <h1 className="font-brand whitespace-nowrap text-[15px] sm:text-lg font-extrabold tracking-tight text-neutral-900 dark:text-white">
              StudySprint
            </h1>
            {prefs.demoMode && (
              <button
                type="button"
                data-cursor="settings"
                data-sound="custom"
                onClick={handleOpenSettings}
                className="btn-interactive rounded-md border border-neutral-200 bg-neutral-100 px-1.5 py-0.5 text-[10px] sm:px-2 sm:text-[11px] font-medium text-neutral-600 hover:bg-neutral-200 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 cursor-pointer"
              >
                Demo
              </button>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              data-cursor="streak"
              onClick={handleOpenStreak}
              aria-label="View study streak details"
              className="btn-interactive inline-flex items-center gap-1 sm:gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50 px-2 py-1 sm:px-2.5 text-[11px] sm:text-xs font-semibold text-neutral-800 hover:border-black dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-100 dark:hover:border-white cursor-pointer"
            >
              <FireStreakIcon active={streak.currentStreak > 0} size="sm" />
              <span className="font-tabular">{streak.currentStreak}d</span>
            </button>

            <a
              href="#focus-timer-hero"
              data-cursor="timer"
              className="btn-interactive inline-flex items-center rounded-lg bg-red-600 px-2 py-1 sm:px-2.5 text-[11px] sm:text-xs font-semibold text-white hover:bg-red-700"
            >
              Timer
            </a>

            <button
              type="button"
              data-cursor="settings"
              data-sound="custom"
              onClick={handleOpenSettings}
              aria-label="Open settings"
              className="btn-interactive inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white p-1.5 sm:px-2.5 sm:py-1 text-xs font-medium text-neutral-700 hover:border-black hover:text-black dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-200 dark:hover:border-white dark:hover:text-white cursor-pointer"
            >
              <Settings className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Settings</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="relative z-10 mx-auto w-full max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
        {/* 1. Reminders on Top */}
        <SmartAlertsBanner
          alerts={smartAlerts}
          weeklyGoalPercent={weeklyStats.progressPercent}
          onQuickLogSubject={(subject) => handleFocusSubject({ subject })}
        />

        {/* 2. KPI Summary Cards */}
        <DashboardOverview
          weeklyStats={weeklyStats}
          weeklyGoalHours={workspace.weeklyGoalHours}
          weakestSubject={weakestSubject}
          streak={streak}
          nearestExam={nearestExam}
          onUpdateGoal={handleUpdateGoal}
          onQuickRevise={(subject) => handleFocusSubject({ subject })}
          onOpenStreak={handleOpenStreak}
        />

        {/* 3. Unified Timer (Default) / Custom Logging Section */}
        <FocusLogSection
          existingSubjects={existingSubjects}
          todayStr={todayStr}
          weeklyStats={weeklyStats}
          weeklyGoalHours={workspace.weeklyGoalHours}
          prefill={logPrefill}
          onSaveSession={handleSaveSession}
        />

        {/* 4. Below Timer: Chart, Exams & Coach, and Scrollable History */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
          <div className="space-y-5 lg:col-span-5">
            <SubjectChartCard
              summaries={subjectSummaries}
              dailyPoints={dailyPoints}
              selectedSubjectKey={filters.subjectKey}
              onSelectSubject={(subjectKey) =>
                setFilters((prev) => ({ ...prev, subjectKey }))
              }
            />

            <BonusStudioCard
              suggestions={coachSuggestions}
              exams={workspace.exams}
              hasSessions={workspace.sessions.length > 0}
              todayStr={todayStr}
              onStartFocusWith={(payload) => handleFocusSubject({ mode: 'timer', ...payload })}
              onAddExam={handleAddExam}
              onDeleteExam={handleDeleteExam}
            />
          </div>

          <div className="lg:col-span-7">
            <SessionHistoryCard
              totalSessionCount={workspace.sessions.length}
              filteredSessions={filteredSessions}
              subjectSummaries={subjectSummaries}
              filters={filters}
              todayStr={todayStr}
              onFiltersChange={setFilters}
              onEditSession={setEditingSession}
              onDeleteSession={handleDeleteSession}
            />
          </div>
        </div>
      </main>

      <EditSessionModal
        session={editingSession}
        onClose={() => setEditingSession(null)}
        onSave={handleEditSave}
      />

      <StreakModal
        open={streakOpen}
        streak={streak}
        sessions={workspace.sessions}
        todayStr={todayStr}
        onClose={() => setStreakOpen(false)}
      />

      <SettingsModal
        open={settingsOpen}
        theme={prefs.theme}
        demoMode={prefs.demoMode}
        soundEnabled={prefs.soundEnabled}
        onClose={() => setSettingsOpen(false)}
        onToggleTheme={handleToggleTheme}
        onToggleDemoMode={handleToggleDemoMode}
        onToggleSound={handleToggleSound}
        onResetDemoData={handleResetDemoData}
        onExportData={handleExportData}
        onClearCurrentWorkspace={handleClearCurrentWorkspace}
      />
    </div>
  );
}

export default App;
