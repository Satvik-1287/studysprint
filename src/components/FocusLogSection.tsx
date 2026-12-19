import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Calendar, CheckCircle2, Clock, Pause, Play, Plus, RotateCcw, Save } from 'lucide-react';
import { addDays, formatHoursNumber, getTodayDateString } from '../lib/dates';
import type { WeeklyStats } from '../lib/analytics';
import { validateSessionInput, type SanitizedSessionValues } from '../lib/validation';
import type { ConfidenceRating, SessionFormInput, SessionValidationErrors } from '../types/study';
import { TiltCard } from './TiltCard';
import { WaterGlass } from './WaterGlass';

export interface LogPrefillPayload {
  id: number;
  mode?: 'timer' | 'custom';
  subject?: string;
  minutes?: number;
  topic?: string;
}

interface FocusLogSectionProps {
  existingSubjects: string[];
  todayStr: string;
  weeklyStats: WeeklyStats;
  weeklyGoalHours: number;
  prefill: LogPrefillPayload | null;
  onSaveSession: (values: SanitizedSessionValues, source: 'timer-auto' | 'timer-manual' | 'custom') => void;
}

type LogMethod = 'timer' | 'custom';

const CONFIDENCE_LABELS: Record<number, string> = {
  1: 'Very low',
  2: 'Low',
  3: 'Okay',
  4: 'Good',
  5: 'Strong',
};

export function FocusLogSection({
  existingSubjects,
  todayStr,
  weeklyStats,
  weeklyGoalHours,
  prefill,
  onSaveSession,
}: FocusLogSectionProps) {
  const [mode, setMode] = useState<LogMethod>('timer');

  // Timer state
  const [presetMinutes, setPresetMinutes] = useState<number>(25);
  const [customMinutesInput, setCustomMinutesInput] = useState<string>('25');
  const [secondsLeft, setSecondsLeft] = useState<number>(25 * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [timerSubject, setTimerSubject] = useState<string>('');
  const [timerTopic, setTimerTopic] = useState<string>('');
  const [timerConfidence, setTimerConfidence] = useState<ConfidenceRating>(3);
  const [timerSavedBanner, setTimerSavedBanner] = useState<string | null>(null);

  // Custom form state
  const [form, setForm] = useState<SessionFormInput>(() => ({
    date: todayStr,
    subject: '',
    topic: '',
    minutes: '',
    confidence: null,
  }));
  const [errors, setErrors] = useState<SessionValidationErrors>({});
  const [customSavedBanner, setCustomSavedBanner] = useState<string | null>(null);

  const endTimestampRef = useRef<number | null>(null);
  const latestTimerRef = useRef({
    subject: '',
    topic: '',
    confidence: 3 as ConfidenceRating,
    presetMinutes: 25,
    todayStr,
  });

  latestTimerRef.current = {
    subject: timerSubject,
    topic: timerTopic,
    confidence: timerConfidence,
    presetMinutes,
    todayStr,
  };

  useEffect(() => {
    if (!prefill) return;
    if (prefill.mode) {
      setMode(prefill.mode);
    }
    if (prefill.subject !== undefined) {
      setTimerSubject(prefill.subject);
      setForm((prev) => ({ ...prev, subject: prefill.subject ?? prev.subject }));
    }
    if (prefill.topic !== undefined) {
      setTimerTopic(prefill.topic);
      setForm((prev) => ({ ...prev, topic: prefill.topic ?? prev.topic }));
    }
    if (prefill.minutes !== undefined && prefill.minutes >= 1 && prefill.minutes <= 240) {
      setIsRunning(false);
      setPresetMinutes(prefill.minutes);
      setCustomMinutesInput(String(prefill.minutes));
      setSecondsLeft(prefill.minutes * 60);
      setForm((prev) => ({ ...prev, minutes: String(prefill.minutes) }));
    }
    setErrors({});
  }, [prefill]);

  const commitTimerSession = (minutesToSave: number, source: 'auto' | 'manual-stop') => {
    const {
      subject: currentSubject,
      topic: currentTopic,
      confidence: currentConfidence,
      todayStr: currentToday,
    } = latestTimerRef.current;

    const finalSubject = currentSubject.trim().replace(/\s+/g, ' ') || 'General Study';
    const finalTopic = currentTopic.trim().replace(/\s+/g, ' ');

    onSaveSession(
      {
        date: currentToday,
        subject: finalSubject,
        topic: finalTopic,
        minutes: minutesToSave,
        confidence: currentConfidence,
      },
      source === 'auto' ? 'timer-auto' : 'timer-manual',
    );

    setTimerSavedBanner(
      source === 'auto'
        ? `Session complete — auto-saved ${minutesToSave}m of ${finalSubject} to history.`
        : `Saved ${minutesToSave}m of ${finalSubject} to history.`,
    );
  };

  useEffect(() => {
    if (!isRunning) {
      endTimestampRef.current = null;
      return;
    }

    endTimestampRef.current = Date.now() + secondsLeft * 1000;

    const interval = window.setInterval(() => {
      if (endTimestampRef.current === null) return;
      const remaining = Math.max(0, Math.ceil((endTimestampRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 0) {
        setIsRunning(false);
        endTimestampRef.current = null;
        commitTimerSession(latestTimerRef.current.presetMinutes, 'auto');
        setSecondsLeft(latestTimerRef.current.presetMinutes * 60);
      }
    }, 250);

    return () => window.clearInterval(interval);
  }, [isRunning]);

  useEffect(() => {
    if (!timerSavedBanner) return;
    const id = window.setTimeout(() => setTimerSavedBanner(null), 5000);
    return () => window.clearTimeout(id);
  }, [timerSavedBanner]);

  useEffect(() => {
    if (!customSavedBanner) return;
    const id = window.setTimeout(() => setCustomSavedBanner(null), 5000);
    return () => window.clearTimeout(id);
  }, [customSavedBanner]);

  const applyTimerMinutes = (mins: number) => {
    const clamped = Math.min(240, Math.max(1, Math.round(mins)));
    setIsRunning(false);
    setPresetMinutes(clamped);
    setCustomMinutesInput(String(clamped));
    setSecondsLeft(clamped * 60);
  };

  const handleCustomMinutesChange = (val: string) => {
    setCustomMinutesInput(val);
    const num = Number(val);
    if (Number.isFinite(num) && num >= 1 && num <= 240) {
      setIsRunning(false);
      const rounded = Math.round(num);
      setPresetMinutes(rounded);
      setSecondsLeft(rounded * 60);
    }
  };

  const handleTimerReset = () => {
    setIsRunning(false);
    setSecondsLeft(presetMinutes * 60);
  };

  const handleSaveElapsedNow = () => {
    const elapsedSeconds = Math.max(0, presetMinutes * 60 - secondsLeft);
    const minutesToSave =
      elapsedSeconds >= 60 ? Math.round(elapsedSeconds / 60) : elapsedSeconds > 0 ? 1 : presetMinutes;
    setIsRunning(false);
    commitTimerSession(minutesToSave, 'manual-stop');
    setSecondsLeft(presetMinutes * 60);
  };

  const handleCustomFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    const currentToday = getTodayDateString();
    const result = validateSessionInput(form, currentToday);

    if (!result.valid || !result.sanitized) {
      setErrors(result.errors);
      setCustomSavedBanner(null);
      return;
    }

    onSaveSession(result.sanitized, 'custom');
    setForm({
      date: currentToday,
      subject: '',
      topic: '',
      minutes: '',
      confidence: null,
    });
    setErrors({});
    setCustomSavedBanner(`Added ${result.sanitized.subject} · ${result.sanitized.minutes}m`);
  };

  const totalSeconds = presetMinutes * 60;
  const elapsedSeconds = Math.max(0, totalSeconds - secondsLeft);
  const ringProgress = totalSeconds > 0 ? elapsedSeconds / totalSeconds : 0;
  const circumference = 2 * Math.PI * 62;
  const dashOffset = circumference * (1 - ringProgress);

  const displayMins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const displaySecs = String(secondsLeft % 60).padStart(2, '0');

  const subjectChips = existingSubjects.slice(0, 6);

  return (
    <TiltCard
      id="focus-timer-hero"
      ariaLabel="Study session logger"
      maxTiltDeg={2}
      className="rounded-2xl border border-neutral-200 bg-white p-4 sm:p-6 dark:border-neutral-800 dark:bg-neutral-950"
    >
      {/* Header + Method Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-neutral-100 dark:border-neutral-800/80">
        <div className="flex items-center gap-2.5">
          <span className="inline-block h-2.5 w-2.5 rounded-full bg-red-600 animate-pulse" />
          <h2 className="text-base font-bold text-neutral-900 dark:text-white">
            {mode === 'timer' ? 'Focus Timer' : 'Custom Log'}
          </h2>
        </div>

        <div
          role="tablist"
          aria-label="Logging method"
          className="inline-flex rounded-xl border border-neutral-200 bg-neutral-100 p-1 text-xs font-semibold dark:border-neutral-800 dark:bg-neutral-900"
        >
          <button
            type="button"
            role="tab"
            data-cursor="timer"
            aria-selected={mode === 'timer'}
            onClick={() => setMode('timer')}
            className={`btn-interactive rounded-lg px-3.5 py-1.5 cursor-pointer ${
              mode === 'timer'
                ? 'bg-red-600 text-white shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white'
            }`}
          >
            Timer
          </button>
          <button
            type="button"
            role="tab"
            data-cursor="edit"
            aria-selected={mode === 'custom'}
            onClick={() => setMode('custom')}
            className={`btn-interactive rounded-lg px-3.5 py-1.5 cursor-pointer ${
              mode === 'custom'
                ? 'bg-red-600 text-white shadow-xs'
                : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white'
            }`}
          >
            Custom
          </button>
        </div>
      </div>

      {mode === 'timer' ? (
        <div role="tabpanel" aria-label="Focus Timer">
          {timerSavedBanner && (
            <div
              role="status"
              className="animate-pop-in mt-4 flex items-center gap-2 rounded-xl border border-emerald-300/70 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{timerSavedBanner}</span>
            </div>
          )}

          <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            {/* Dial & Controls */}
            <div className="flex flex-col items-center justify-center gap-4 lg:col-span-5">
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {[15, 25, 45, 60].map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    data-cursor="timer"
                    onClick={() => applyTimerMinutes(mins)}
                    className={`btn-interactive font-tabular rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                      presetMinutes === mins
                        ? 'border-red-600 bg-red-600 text-white'
                        : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800'
                    }`}
                  >
                    {mins}m
                  </button>
                ))}
                <label className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-neutral-50 px-2 py-1 text-xs dark:border-neutral-800 dark:bg-neutral-900">
                  <input
                    type="number"
                    aria-label="Custom timer minutes"
                    min="1"
                    max="240"
                    value={customMinutesInput}
                    onChange={(e) => handleCustomMinutesChange(e.target.value)}
                    className="font-tabular w-11 bg-transparent text-center text-xs font-semibold text-neutral-900 focus:outline-none dark:text-white"
                  />
                  <span className="text-[11px] text-neutral-500">min</span>
                </label>
              </div>

              <div className="relative flex h-40 w-40 sm:h-44 sm:w-44 items-center justify-center">
                <svg viewBox="0 0 148 148" className="h-full w-full -rotate-90">
                  <circle
                    cx="74"
                    cy="74"
                    r="62"
                    fill="none"
                    className="stroke-neutral-200 dark:stroke-neutral-800"
                    strokeWidth="8"
                  />
                  <circle
                    cx="74"
                    cy="74"
                    r="62"
                    fill="none"
                    className="stroke-red-600 dark:stroke-red-500"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    style={{ transition: 'stroke-dashoffset 300ms ease' }}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span
                    data-testid="focus-timer-display"
                    className="font-tabular text-4xl font-bold tracking-tight text-neutral-900 dark:text-white"
                  >
                    {displayMins}:{displaySecs}
                  </span>
                  <span className="mt-1 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
                    {isRunning ? 'Running' : elapsedSeconds > 0 ? 'Paused' : 'Ready'}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  data-cursor="timer"
                  onClick={() => setIsRunning((prev) => !prev)}
                  className="btn-interactive inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700 cursor-pointer"
                >
                  {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {isRunning ? 'Pause' : elapsedSeconds > 0 ? 'Resume' : 'Start Focus'}
                </button>

                <button
                  type="button"
                  data-cursor="timer"
                  onClick={handleSaveElapsedNow}
                  className="btn-interactive inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-neutral-800 hover:border-black hover:text-black dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:border-white dark:hover:text-white cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  {elapsedSeconds >= 60
                    ? `Save (${Math.round(elapsedSeconds / 60)}m)`
                    : 'Save Session'}
                </button>

                <button
                  type="button"
                  onClick={handleTimerReset}
                  aria-label="Reset focus timer"
                  className="btn-interactive inline-flex items-center justify-center rounded-xl border border-neutral-200 bg-neutral-50 p-2.5 text-neutral-600 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 cursor-pointer"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Session Metadata */}
            <div className="space-y-3.5 lg:col-span-5">
              <div>
                <label htmlFor="hero-timer-subject" className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Subject
                </label>
                <input
                  id="hero-timer-subject"
                  type="text"
                  placeholder="e.g. Science, Maths, Hindi"
                  value={timerSubject}
                  onChange={(e) => setTimerSubject(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-none dark:border-neutral-800 dark:bg-neutral-900 dark:text-white dark:placeholder:text-neutral-500"
                />
                {subjectChips.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {subjectChips.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => setTimerSubject(item)}
                        className={`btn-interactive rounded-lg border px-2.5 py-0.5 text-[11px] font-medium cursor-pointer ${
                          timerSubject.trim().toLowerCase() === item.toLowerCase()
                            ? 'border-red-600 bg-red-600 text-white'
                            : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800'
                        }`}
                      >
                        {item}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="hero-timer-topic" className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Topic <span className="font-normal text-neutral-400">(optional)</span>
                </label>
                <input
                  id="hero-timer-topic"
                  type="text"
                  placeholder="Chapter or task"
                  value={timerTopic}
                  onChange={(e) => setTimerTopic(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-none dark:border-neutral-800 dark:bg-neutral-900 dark:text-white dark:placeholder:text-neutral-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                    Confidence (1–5)
                  </span>
                  <span className="font-tabular text-xs font-semibold text-red-600 dark:text-red-400">
                    {timerConfidence}/5
                  </span>
                </div>
                <div className="mt-1.5 grid grid-cols-5 gap-1.5">
                  {([1, 2, 3, 4, 5] as const).map((val) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setTimerConfidence(val)}
                      aria-label={`Timer confidence ${val}`}
                      className={`btn-interactive font-tabular rounded-lg border py-2 text-xs font-bold cursor-pointer ${
                        timerConfidence === val
                          ? 'border-red-600 bg-red-600 text-white'
                          : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800'
                      }`}
                    >
                      {val}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Water Glass */}
            <div
              data-cursor="water"
              className="flex flex-row items-center justify-between gap-4 rounded-xl border border-neutral-200 bg-neutral-50 p-4 lg:col-span-2 lg:flex-col lg:justify-center lg:text-center dark:border-neutral-800 dark:bg-neutral-900/70"
            >
              <WaterGlass percent={weeklyStats.progressPercent} size="lg" />
              <div className="space-y-0.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                  Goal Glass
                </p>
                <p className="font-tabular text-base font-bold text-neutral-900 dark:text-white">
                  {weeklyStats.rawPercent}%
                </p>
                <p className="font-tabular text-[11px] text-neutral-500 dark:text-neutral-400">
                  {formatHoursNumber(weeklyStats.weeklyHours)} / {formatHoursNumber(weeklyGoalHours)}h
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Custom Form inside the exact same card */
        <div role="tabpanel" aria-label="Custom Log">
          {customSavedBanner && (
            <div
              role="status"
              className="animate-pop-in mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-300"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{customSavedBanner}</span>
            </div>
          )}

          <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            <form
              onSubmit={handleCustomFormSubmit}
              noValidate
              className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:col-span-10"
            >
              {/* Date */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="session-date" className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                    Date <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setForm((p) => ({ ...p, date: todayStr }));
                        setErrors((p) => ({ ...p, date: undefined }));
                      }}
                      className="btn-interactive rounded bg-neutral-100 px-1.5 py-0.5 text-[11px] font-medium text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 cursor-pointer"
                    >
                      Today
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setForm((p) => ({ ...p, date: addDays(todayStr, -1) }));
                        setErrors((p) => ({ ...p, date: undefined }));
                      }}
                      className="btn-interactive rounded bg-neutral-100 px-1.5 py-0.5 text-[11px] font-medium text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 cursor-pointer"
                    >
                      Yesterday
                    </button>
                  </div>
                </div>
                <div className="relative mt-1.5">
                  <Calendar
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400"
                    aria-hidden="true"
                  />
                  <input
                    id="session-date"
                    type="date"
                    value={form.date}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, date: e.target.value }));
                      if (errors.date) setErrors((p) => ({ ...p, date: undefined }));
                    }}
                    aria-invalid={Boolean(errors.date)}
                    className={`w-full rounded-lg border py-2 pr-3 pl-9 text-sm text-neutral-900 focus:ring-2 focus:outline-none dark:text-white ${
                      errors.date
                        ? 'border-red-500 bg-red-50/40 focus:border-red-500 focus:ring-red-500/20 dark:bg-red-950/20'
                        : 'border-neutral-300 bg-white focus:border-red-500 focus:ring-red-500/20 dark:border-neutral-800 dark:bg-neutral-900'
                    }`}
                  />
                </div>
                {errors.date && (
                  <p role="alert" className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                    {errors.date}
                  </p>
                )}
              </div>

              {/* Minutes */}
              <div>
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="session-minutes" className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                    Minutes studied <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-1">
                    {[25, 45, 60].map((mins) => (
                      <button
                        key={mins}
                        type="button"
                        onClick={() => {
                          setForm((p) => ({ ...p, minutes: String(mins) }));
                          setErrors((p) => ({ ...p, minutes: undefined }));
                        }}
                        className="btn-interactive font-tabular rounded bg-neutral-100 px-1.5 py-0.5 text-[11px] font-medium text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800 cursor-pointer"
                      >
                        {mins}m
                      </button>
                    ))}
                  </div>
                </div>
                <div className="relative mt-1.5">
                  <Clock
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400"
                    aria-hidden="true"
                  />
                  <input
                    id="session-minutes"
                    type="number"
                    inputMode="numeric"
                    min="1"
                    max="1440"
                    step="1"
                    placeholder="45"
                    value={form.minutes}
                    onChange={(e) => {
                      setForm((p) => ({ ...p, minutes: e.target.value }));
                      if (errors.minutes) setErrors((p) => ({ ...p, minutes: undefined }));
                    }}
                    aria-invalid={Boolean(errors.minutes)}
                    className={`font-tabular w-full rounded-lg border py-2 pr-12 pl-9 text-sm text-neutral-900 placeholder:text-neutral-400 focus:ring-2 focus:outline-none dark:text-white dark:placeholder:text-neutral-500 ${
                      errors.minutes
                        ? 'border-red-500 bg-red-50/40 focus:border-red-500 focus:ring-red-500/20 dark:bg-red-950/20'
                        : 'border-neutral-300 bg-white focus:border-red-500 focus:ring-red-500/20 dark:border-neutral-800 dark:bg-neutral-900'
                    }`}
                  />
                  <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-neutral-400">
                    min
                  </span>
                </div>
                {errors.minutes && (
                  <p role="alert" className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                    {errors.minutes}
                  </p>
                )}
              </div>

              {/* Subject */}
              <div>
                <label htmlFor="session-subject" className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Subject <span className="text-red-500">*</span>
                </label>
                <input
                  id="session-subject"
                  type="text"
                  placeholder="Subject name"
                  value={form.subject}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, subject: e.target.value }));
                    if (errors.subject) setErrors((p) => ({ ...p, subject: undefined }));
                  }}
                  aria-invalid={Boolean(errors.subject)}
                  className={`mt-1.5 w-full rounded-lg border px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:ring-2 focus:outline-none dark:text-white dark:placeholder:text-neutral-500 ${
                    errors.subject
                      ? 'border-red-500 bg-red-50/40 focus:border-red-500 focus:ring-red-500/20 dark:bg-red-950/20'
                      : 'border-neutral-300 bg-white focus:border-red-500 focus:ring-red-500/20 dark:border-neutral-800 dark:bg-neutral-900'
                  }`}
                />
                {errors.subject && (
                  <p role="alert" className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                    {errors.subject}
                  </p>
                )}

                {subjectChips.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {subjectChips.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => {
                          setForm((p) => ({ ...p, subject: chip }));
                          setErrors((p) => ({ ...p, subject: undefined }));
                        }}
                        className={`btn-interactive rounded-md border px-2 py-0.5 text-[11px] font-medium cursor-pointer ${
                          form.subject.trim().toLowerCase() === chip.toLowerCase()
                            ? 'border-red-600 bg-red-600 text-white'
                            : 'border-neutral-200 bg-neutral-50 text-neutral-600 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800'
                        }`}
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Topic */}
              <div>
                <label htmlFor="session-topic" className="block text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                  Topic / Note <span className="font-normal text-neutral-400 dark:text-neutral-500">(optional)</span>
                </label>
                <input
                  id="session-topic"
                  type="text"
                  placeholder="Chapter or topic"
                  value={form.topic}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, topic: e.target.value }));
                    if (errors.topic) setErrors((p) => ({ ...p, topic: undefined }));
                  }}
                  aria-invalid={Boolean(errors.topic)}
                  className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-red-500 focus:ring-2 focus:ring-red-500/20 focus:outline-none dark:border-neutral-800 dark:bg-neutral-900 dark:text-white dark:placeholder:text-neutral-500"
                />
                {errors.topic && (
                  <p role="alert" className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                    {errors.topic}
                  </p>
                )}
              </div>

              {/* Confidence + Submit */}
              <div className="sm:col-span-2 grid grid-cols-1 gap-3.5 sm:grid-cols-12 sm:items-end">
                <div className="sm:col-span-7">
                  <div className="flex items-center justify-between gap-2">
                    <span id="confidence-label" className="text-xs font-semibold text-neutral-700 dark:text-neutral-300">
                      Confidence (1–5) <span className="text-red-500">*</span>
                    </span>
                    {form.confidence !== null && (
                      <span className="font-tabular text-xs font-semibold text-red-600 dark:text-red-400">
                        {form.confidence}/5 · {CONFIDENCE_LABELS[form.confidence]}
                      </span>
                    )}
                  </div>
                  <div
                    role="radiogroup"
                    aria-labelledby="confidence-label"
                    className="mt-1.5 grid grid-cols-5 gap-1.5"
                  >
                    {([1, 2, 3, 4, 5] as const).map((val) => {
                      const selected = form.confidence === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          aria-label={`Confidence ${val} - ${CONFIDENCE_LABELS[val]}`}
                          onClick={() => {
                            setForm((p) => ({ ...p, confidence: val }));
                            if (errors.confidence) setErrors((p) => ({ ...p, confidence: undefined }));
                          }}
                          className={`btn-interactive font-tabular rounded-lg border py-2 text-sm font-bold cursor-pointer ${
                            selected
                              ? 'border-red-600 bg-red-600 text-white'
                              : 'border-neutral-200 bg-neutral-50 text-neutral-700 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-300 dark:hover:bg-neutral-800'
                          }`}
                        >
                          {val}
                        </button>
                      );
                    })}
                  </div>
                  {errors.confidence && (
                    <p role="alert" className="mt-1 text-xs font-medium text-red-600 dark:text-red-400">
                      {errors.confidence}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-5">
                  <button
                    type="submit"
                    className="btn-interactive flex w-full items-center justify-center gap-1.5 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 focus:ring-2 focus:ring-red-400 focus:outline-none cursor-pointer"
                  >
                    <Plus className="h-4 w-4" />
                    Add Study Session
                  </button>
                </div>
              </div>
            </form>

            {/* Water Glass */}
            <div
              data-cursor="water"
              className="flex flex-row items-center justify-between gap-4 rounded-xl border border-neutral-200 bg-neutral-50 p-4 lg:col-span-2 lg:flex-col lg:justify-center lg:text-center dark:border-neutral-800 dark:bg-neutral-900/70"
            >
              <WaterGlass percent={weeklyStats.progressPercent} size="lg" />
              <div className="space-y-0.5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
                  Goal Glass
                </p>
                <p className="font-tabular text-base font-bold text-neutral-900 dark:text-white">
                  {weeklyStats.rawPercent}%
                </p>
                <p className="font-tabular text-[11px] text-neutral-500 dark:text-neutral-400">
                  {formatHoursNumber(weeklyStats.weeklyHours)} / {formatHoursNumber(weeklyGoalHours)}h
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </TiltCard>
  );
}
