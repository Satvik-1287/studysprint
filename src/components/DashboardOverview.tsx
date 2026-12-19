import { useState, type FormEvent } from 'react';
import { Check, Clock, Pencil, Target, TrendingDown, X } from 'lucide-react';
import { formatDuration, formatHoursNumber, formatHoursPhrase } from '../lib/dates';
import { validateWeeklyGoal } from '../lib/validation';
import type { StreakStats, WeeklyStats } from '../lib/analytics';
import type { ExamCountdown, SubjectSummary } from '../types/study';
import { FireStreakIcon } from './FireStreakIcon';
import { TiltCard } from './TiltCard';
import { WaterGlass } from './WaterGlass';

interface DashboardOverviewProps {
  weeklyStats: WeeklyStats;
  weeklyGoalHours: number;
  weakestSubject: SubjectSummary | null;
  streak: StreakStats;
  nearestExam: { exam: ExamCountdown; daysUntil: number } | null;
  onUpdateGoal: (newGoalHours: number) => void;
  onQuickRevise: (subject: string) => void;
  onOpenStreak: () => void;
}

export function DashboardOverview({
  weeklyStats,
  weeklyGoalHours,
  weakestSubject,
  streak,
  nearestExam,
  onUpdateGoal,
  onQuickRevise,
  onOpenStreak,
}: DashboardOverviewProps) {
  const [editingGoal, setEditingGoal] = useState(false);
  const [goalDraft, setGoalDraft] = useState(String(weeklyGoalHours));
  const [goalError, setGoalError] = useState<string | null>(null);

  const startEditingGoal = () => {
    setGoalDraft(String(weeklyGoalHours));
    setGoalError(null);
    setEditingGoal(true);
  };

  const cancelEditingGoal = () => {
    setEditingGoal(false);
    setGoalError(null);
  };

  const handleGoalSubmit = (e: FormEvent) => {
    e.preventDefault();
    const result = validateWeeklyGoal(goalDraft);
    if (!result.valid || result.value === undefined) {
      setGoalError(result.error ?? 'Invalid weekly goal.');
      return;
    }
    onUpdateGoal(result.value);
    setGoalError(null);
    setEditingGoal(false);
  };

  return (
    <section
      id="dashboard-overview"
      aria-label="Study dashboard overview"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
    >
      {/* Last 7 Days */}
      <TiltCard className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            Last 7 Days
          </span>
          <Clock className="h-4 w-4 text-red-600 dark:text-red-500" />
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <span
            data-testid="weekly-total-hours"
            className="font-tabular text-2xl font-bold tracking-tight text-neutral-900 dark:text-white"
          >
            {formatHoursNumber(weeklyStats.weeklyHours)}{' '}
            {formatHoursNumber(weeklyStats.weeklyHours) === '1' ? 'hr' : 'hrs'}
          </span>
          <span className="font-tabular text-xs text-neutral-500 dark:text-neutral-400">
            ({formatDuration(weeklyStats.weeklyMinutes)})
          </span>
        </div>
        <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
          {weeklyStats.weeklySessionCount} session{weeklyStats.weeklySessionCount === 1 ? '' : 's'}
        </p>
      </TiltCard>

      {/* Weekly Goal + Water Glass */}
      <TiltCard
        className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950"
      >
        <div data-cursor="water">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Weekly Goal
            </span>
            {!editingGoal ? (
              <button
                type="button"
                onClick={startEditingGoal}
                className="btn-interactive inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium text-neutral-600 hover:bg-neutral-100 hover:text-black dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white cursor-pointer"
                aria-label="Edit weekly study hours goal"
              >
                <Pencil className="h-3 w-3" />
                Edit
              </button>
            ) : (
              <Target className="h-4 w-4 text-red-500" />
            )}
          </div>

          {editingGoal ? (
            <form onSubmit={handleGoalSubmit} noValidate className="mt-2 space-y-1.5">
              <div className="flex items-center gap-1.5">
                <input
                  id="weekly-goal-input"
                  aria-label="Target hours per week"
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="168"
                  value={goalDraft}
                  onChange={(e) => {
                    setGoalDraft(e.target.value);
                    if (goalError) setGoalError(null);
                  }}
                  className="font-tabular w-full rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-sm font-semibold text-neutral-900 focus:border-red-500 focus:outline-none dark:border-neutral-700 dark:bg-neutral-900 dark:text-white"
                  autoFocus
                />
                <button
                  type="submit"
                  className="btn-interactive inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-red-600 text-white hover:bg-red-700 cursor-pointer"
                  aria-label="Save weekly goal"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={cancelEditingGoal}
                  className="btn-interactive inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-neutral-200 text-neutral-600 hover:bg-neutral-100 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-900 cursor-pointer"
                  aria-label="Cancel editing goal"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
              {goalError && (
                <p role="alert" className="text-[11px] font-medium text-red-600 dark:text-red-400">
                  {goalError}
                </p>
              )}
            </form>
          ) : (
            <div className="mt-1.5 flex items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-1.5">
                  <span
                    data-testid="weekly-goal-display"
                    className="font-tabular text-2xl font-bold tracking-tight text-neutral-900 dark:text-white"
                  >
                    {weeklyStats.rawPercent}%
                  </span>
                  <span className="font-tabular text-xs text-neutral-500 dark:text-neutral-400">
                    of {formatHoursNumber(weeklyGoalHours)}h
                  </span>
                </div>

                <div
                  className="mt-2 h-2 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800"
                  role="progressbar"
                  aria-valuenow={weeklyStats.progressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="Progress towards weekly study-hours goal"
                >
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      weeklyStats.goalMet ? 'bg-emerald-500' : 'bg-red-600'
                    }`}
                    style={{ width: `${weeklyStats.progressPercent}%` }}
                  />
                </div>

                <p className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                  {weeklyStats.goalMet ? (
                    <span className="font-medium text-emerald-600 dark:text-emerald-400">
                      Target reached
                    </span>
                  ) : (
                    <span>{formatHoursPhrase(weeklyStats.remainingHours)} left</span>
                  )}
                </p>
              </div>

              <WaterGlass percent={weeklyStats.progressPercent} size="md" />
            </div>
          )}
        </div>
      </TiltCard>

      {/* Weakest Subject */}
      <TiltCard className="rounded-xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-950">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            Weakest Subject
          </span>
          <TrendingDown className="h-4 w-4 text-red-600 dark:text-red-500" />
        </div>

        {weakestSubject ? (
          <>
            <div className="mt-2 flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: weakestSubject.color }}
                  aria-hidden="true"
                />
                <span
                  data-testid="weakest-subject-name"
                  className="truncate text-xl font-bold text-neutral-900 dark:text-white"
                >
                  {weakestSubject.displayName}
                </span>
              </div>
              <span className="font-tabular shrink-0 rounded-md bg-red-50 px-1.5 py-0.5 text-xs font-semibold text-red-700 dark:bg-red-950/70 dark:text-red-300">
                {weakestSubject.minConfidence}/5
              </span>
            </div>
            <div className="mt-1 flex items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
              <span>Avg {weakestSubject.avgConfidence.toFixed(1)}/5</span>
              <button
                type="button"
                onClick={() => onQuickRevise(weakestSubject.displayName)}
                className="btn-interactive font-semibold text-red-600 hover:underline dark:text-red-400 cursor-pointer"
              >
                Revise
              </button>
            </div>
          </>
        ) : (
          <div className="mt-2">
            <span className="text-xl font-bold text-neutral-400 dark:text-neutral-600">—</span>
            <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">No sessions yet</p>
          </div>
        )}
      </TiltCard>

      {/* Clickable Streak & Next Exam */}
      <TiltCard className="rounded-xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
        <button
          type="button"
          data-cursor="streak"
          onClick={onOpenStreak}
          aria-label="Open study streak details"
          className="block w-full rounded-xl p-4 text-left transition-colors hover:bg-neutral-50/60 dark:hover:bg-neutral-900/50 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Study Streak
            </span>
            <FireStreakIcon active={streak.currentStreak > 0} size="md" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="font-tabular text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
              {streak.currentStreak}d
            </span>
            <span className="font-tabular text-xs text-neutral-500 dark:text-neutral-400">
              Best {streak.longestStreak}d
            </span>
          </div>
          <p className="mt-1 truncate text-xs text-neutral-500 dark:text-neutral-400">
            {nearestExam
              ? `Next: ${nearestExam.exam.title} (${
                  nearestExam.daysUntil === 0 ? 'Today' : `${nearestExam.daysUntil}d`
                })`
              : streak.studiedToday
                ? 'Logged today'
                : 'Not logged today'}
          </p>
        </button>
      </TiltCard>
    </section>
  );
}
