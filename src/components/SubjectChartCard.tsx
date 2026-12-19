import { useState } from 'react';
import { BarChart3, CalendarDays } from 'lucide-react';
import { formatDuration } from '../lib/dates';
import type { DailyStudyPoint, SubjectSummary } from '../types/study';
import { TiltCard } from './TiltCard';

interface SubjectChartCardProps {
  summaries: SubjectSummary[];
  dailyPoints: DailyStudyPoint[];
  selectedSubjectKey: string;
  onSelectSubject: (subjectKey: string) => void;
}

type ChartTab = 'subjects' | 'daily';
type SubjectScope = 'week' | 'all';

export function SubjectChartCard({
  summaries,
  dailyPoints,
  selectedSubjectKey,
  onSelectSubject,
}: SubjectChartCardProps) {
  const [activeTab, setActiveTab] = useState<ChartTab>('subjects');
  const [scope, setScope] = useState<SubjectScope>('all');

  const chartItems = summaries
    .map((item) => ({
      ...item,
      displayMinutes: scope === 'week' ? item.weeklyMinutes : item.totalMinutes,
    }))
    .filter((item) => item.displayMinutes > 0)
    .sort((a, b) => b.displayMinutes - a.displayMinutes);

  const totalMinutesInView = chartItems.reduce((sum, item) => sum + item.displayMinutes, 0);
  const maxSubjectMinutes = Math.max(1, ...chartItems.map((i) => i.displayMinutes));
  const maxDailyMinutes = Math.max(30, ...dailyPoints.map((d) => d.minutes));

  return (
    <TiltCard
      id="study-chart"
      ariaLabel="Study time chart"
      maxTiltDeg={1.8}
      className="rounded-xl border border-neutral-200 bg-white p-5 dark:border-neutral-800 dark:bg-neutral-950"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 className="text-sm font-bold text-neutral-900 dark:text-white">
          {activeTab === 'subjects' ? 'Study Time by Subject' : 'Last 7 Days'}
        </h2>

        <div className="flex flex-wrap items-center gap-2">
          {activeTab === 'subjects' && (
            <div
              className="inline-flex rounded-lg border border-neutral-200 bg-neutral-50 p-0.5 text-xs font-medium dark:border-neutral-800 dark:bg-neutral-900"
              role="group"
              aria-label="Chart timeframe"
            >
              <button
                type="button"
                onClick={() => setScope('all')}
                className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                  scope === 'all'
                    ? 'bg-white text-neutral-900 shadow-2xs dark:bg-neutral-800 dark:text-white'
                    : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white'
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setScope('week')}
                className={`rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                  scope === 'week'
                    ? 'bg-white text-neutral-900 shadow-2xs dark:bg-neutral-800 dark:text-white'
                    : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white'
                }`}
              >
                7 Days
              </button>
            </div>
          )}

          <div
            className="inline-flex rounded-lg border border-neutral-200 bg-neutral-50 p-0.5 text-xs font-medium dark:border-neutral-800 dark:bg-neutral-900"
            role="tablist"
            aria-label="Chart view"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'subjects'}
              onClick={() => setActiveTab('subjects')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                activeTab === 'subjects'
                  ? 'bg-red-600 text-white'
                  : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white'
              }`}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Subjects
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'daily'}
              onClick={() => setActiveTab('daily')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition-colors cursor-pointer ${
                activeTab === 'daily'
                  ? 'bg-red-600 text-white'
                  : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white'
              }`}
            >
              <CalendarDays className="h-3.5 w-3.5" />
              Daily
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'subjects' ? (
        chartItems.length === 0 ? (
          <div className="mt-4 rounded-xl border border-dashed border-neutral-200 py-8 text-center text-xs text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
            {scope === 'week' && summaries.length > 0
              ? 'No sessions in the last 7 days.'
              : 'No study data yet.'}
          </div>
        ) : (
          <div className="mt-4 space-y-2.5" data-testid="subject-chart-bars">
            {chartItems.map((item) => {
              const barWidth = Math.max(4, Math.round((item.displayMinutes / maxSubjectMinutes) * 100));
              const sharePercent =
                totalMinutesInView > 0
                  ? Math.round((item.displayMinutes / totalMinutesInView) * 100)
                  : 0;
              const isSelected = selectedSubjectKey === item.key;

              return (
                <button
                  key={item.key}
                  type="button"
                  data-cursor="chart"
                  onClick={() => onSelectSubject(isSelected ? 'all' : item.key)}
                  className={`btn-interactive block w-full rounded-xl border p-2.5 text-left cursor-pointer ${
                    isSelected
                      ? 'border-red-500 bg-red-50/50 dark:border-red-600 dark:bg-red-950/30'
                      : 'border-neutral-100 bg-neutral-50/70 hover:bg-neutral-100 dark:border-neutral-800/80 dark:bg-neutral-900/70 dark:hover:bg-neutral-900'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span className="truncate font-semibold text-neutral-900 dark:text-white">
                        {item.displayName}
                      </span>
                      <span className="font-tabular text-[11px] text-neutral-500 dark:text-neutral-400">
                        Confidence {item.avgConfidence.toFixed(1)}/5
                      </span>
                    </div>
                    <div className="font-tabular flex items-center gap-1.5 shrink-0">
                      <span className="font-semibold text-neutral-900 dark:text-white">
                        {formatDuration(item.displayMinutes)}
                      </span>
                      <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
                        ({sharePercent}%)
                      </span>
                    </div>
                  </div>

                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${barWidth}%`,
                        backgroundColor: item.color,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )
      ) : (
        <div className="mt-4" data-testid="daily-trend-chart">
          <div className="grid grid-cols-7 items-end gap-2 sm:gap-3 pt-2">
            {dailyPoints.map((point) => {
              const heightPercent =
                point.minutes > 0 ? Math.max(10, Math.round((point.minutes / maxDailyMinutes) * 100)) : 0;
              return (
                <div key={point.date} className="flex flex-col items-center gap-1.5">
                  <span className="font-tabular text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                    {point.minutes > 0 ? formatDuration(point.minutes) : '—'}
                  </span>
                  <div className="flex h-32 w-full items-end justify-center rounded-lg bg-neutral-100 p-1.5 dark:bg-neutral-900">
                    <div
                      title={`${point.fullLabel}: ${point.minutes}m (${point.sessionCount})`}
                      className={`w-full max-w-[30px] rounded-md transition-all duration-500 ${
                        point.minutes > 0
                          ? 'bg-red-600 dark:bg-red-500'
                          : 'bg-neutral-200 dark:bg-neutral-800'
                      }`}
                      style={{ height: point.minutes > 0 ? `${heightPercent}%` : '4px' }}
                    />
                  </div>
                  <span
                    className={`text-[11px] font-medium ${
                      point.shortLabel === 'Today'
                        ? 'text-red-600 dark:text-red-400 font-semibold'
                        : 'text-neutral-500 dark:text-neutral-400'
                    }`}
                  >
                    {point.shortLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </TiltCard>
  );
}
