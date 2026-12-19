import { useEffect, useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { addDays, formatDisplayDate, formatDuration, formatHoursNumber, formatShortWeekday } from '../lib/dates';
import type { StreakStats } from '../lib/analytics';
import type { StudySession } from '../types/study';
import { FireStreakIcon } from './FireStreakIcon';

interface StreakModalProps {
  open: boolean;
  streak: StreakStats;
  sessions: StudySession[];
  todayStr: string;
  onClose: () => void;
}

interface DayBucket {
  date: string;
  dayNum: string;
  weekday: string;
  fullDate: string;
  minutes: number;
  sessionCount: number;
}

export function StreakModal({
  open,
  streak,
  sessions,
  todayStr,
  onClose,
}: StreakModalProps) {
  const [hoveredDay, setHoveredDay] = useState<DayBucket | null>(null);

  useEffect(() => {
    if (!open) {
      setHoveredDay(null);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const days = useMemo<DayBucket[]>(() => {
    const map = new Map<string, { minutes: number; count: number }>();
    for (const s of sessions) {
      const prev = map.get(s.date) ?? { minutes: 0, count: 0 };
      map.set(s.date, { minutes: prev.minutes + s.minutes, count: prev.count + 1 });
    }

    const list: DayBucket[] = [];
    for (let offset = 13; offset >= 0; offset -= 1) {
      const date = addDays(todayStr, -offset);
      const entry = map.get(date) ?? { minutes: 0, count: 0 };
      list.push({
        date,
        dayNum: String(Number(date.slice(8, 10))),
        weekday: offset === 0 ? 'Today' : formatShortWeekday(date),
        fullDate: formatDisplayDate(date),
        minutes: Math.round(entry.minutes * 10) / 10,
        sessionCount: entry.count,
      });
    }
    return list;
  }, [sessions, todayStr]);

  if (!open) return null;

  const activePreview = hoveredDay ?? days[days.length - 1];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="streak-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-pop-in w-full max-w-lg rounded-2xl border border-neutral-200 bg-white p-5 shadow-2xl dark:border-neutral-800 dark:bg-neutral-950">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-neutral-100 dark:border-neutral-800">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 dark:bg-red-950/50">
              <FireStreakIcon active={streak.currentStreak > 0} size="lg" />
            </div>
            <div>
              <h2 id="streak-modal-title" className="text-base font-bold text-neutral-900 dark:text-white">
                {streak.currentStreak} Day Streak
              </h2>
              <p className="font-tabular text-xs text-neutral-500 dark:text-neutral-400">
                Best streak: {streak.longestStreak} days
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close streak dialog"
            className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 dark:text-neutral-400 dark:hover:bg-neutral-900 dark:hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Hovered / Selected Day Animated Readout */}
        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-3 transition-all dark:border-neutral-800 dark:bg-neutral-900">
          <div className="flex items-center gap-2.5">
            <FireStreakIcon active={activePreview.minutes > 0} size="md" />
            <div>
              <p className="text-xs font-bold text-neutral-900 dark:text-white">
                {activePreview.fullDate}
              </p>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                {activePreview.sessionCount} session{activePreview.sessionCount === 1 ? '' : 's'}
              </p>
            </div>
          </div>
          <div className="text-right">
            <p className="font-tabular text-base font-bold text-red-600 dark:text-red-400">
              {formatHoursNumber(activePreview.minutes / 60)}{' '}
              {formatHoursNumber(activePreview.minutes / 60) === '1' ? 'hr' : 'hrs'}
            </p>
            <p className="font-tabular text-[11px] text-neutral-500 dark:text-neutral-400">
              {formatDuration(activePreview.minutes)}
            </p>
          </div>
        </div>

        {/* 14-Day Hover Activity Grid */}
        <div className="mt-4 grid grid-cols-7 gap-1 sm:gap-2" data-testid="streak-days-grid">
          {days.map((day) => {
            const isHovered = hoveredDay?.date === day.date;
            const hasStudy = day.minutes > 0;
            const intensityClass = !hasStudy
              ? 'border-neutral-200 bg-neutral-100/70 text-neutral-500 dark:border-neutral-800 dark:bg-neutral-900 dark:text-neutral-500'
              : day.minutes >= 60
                ? 'border-red-500 bg-red-600 text-white shadow-md shadow-red-600/25'
                : 'border-red-400/70 bg-red-500/20 text-red-800 dark:border-red-700 dark:bg-red-950/60 dark:text-red-200';

            return (
              <button
                key={day.date}
                type="button"
                data-cursor="streak"
                onMouseEnter={() => setHoveredDay(day)}
                onFocus={() => setHoveredDay(day)}
                onClick={() => setHoveredDay(day)}
                aria-label={`${day.fullDate}: ${formatHoursNumber(day.minutes / 60)} hours`}
                className={`group relative flex flex-col items-center justify-center gap-0.5 sm:gap-1 rounded-lg sm:rounded-xl border py-2 sm:py-2.5 transition-all duration-200 cursor-pointer ${intensityClass} ${
                  isHovered ? 'scale-105 ring-2 ring-red-500/70 -translate-y-0.5' : 'hover:scale-105 hover:-translate-y-0.5'
                }`}
              >
                <span className="text-[9px] sm:text-[10px] font-medium opacity-80">{day.weekday}</span>
                <span className="font-tabular text-[11px] sm:text-xs font-bold">{day.dayNum}</span>
                <span className="font-tabular text-[9px] sm:text-[10px] font-semibold opacity-90">
                  {hasStudy ? `${formatHoursNumber(day.minutes / 60)}h` : '0h'}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
