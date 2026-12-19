import { Filter, Pencil, RotateCcw, Search, Trash2, X } from 'lucide-react';
import { getSubjectColor } from '../lib/analytics';
import { addDays, formatDisplayDate, formatDuration, getRelativeDateLabel } from '../lib/dates';
import type { SessionFilterState, StudySession, SubjectSummary } from '../types/study';
import { TiltCard } from './TiltCard';

interface SessionHistoryCardProps {
  totalSessionCount: number;
  filteredSessions: StudySession[];
  subjectSummaries: SubjectSummary[];
  filters: SessionFilterState;
  todayStr: string;
  onFiltersChange: (next: SessionFilterState) => void;
  onEditSession: (session: StudySession) => void;
  onDeleteSession: (sessionId: string) => void;
}

const CONFIDENCE_STYLES: Record<number, string> = {
  1: 'bg-red-50 text-red-700 dark:bg-red-950/70 dark:text-red-300',
  2: 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300',
  3: 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-300',
  4: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300',
  5: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200',
};

export function SessionHistoryCard({
  totalSessionCount,
  filteredSessions,
  subjectSummaries,
  filters,
  todayStr,
  onFiltersChange,
  onEditSession,
  onDeleteSession,
}: SessionHistoryCardProps) {
  const hasActiveFilters =
    filters.query.trim() !== '' ||
    filters.subjectKey !== 'all' ||
    filters.fromDate !== '' ||
    filters.toDate !== '' ||
    filters.onlyLowConfidence;

  const isLast7DaysActive =
    filters.fromDate === addDays(todayStr, -6) && filters.toDate === todayStr;

  const resetFilters = () => {
    onFiltersChange({
      query: '',
      subjectKey: 'all',
      fromDate: '',
      toDate: '',
      onlyLowConfidence: false,
    });
  };

  return (
    <TiltCard
      id="study-history"
      ariaLabel="Saved study history"
      maxTiltDeg={1.4}
      className="rounded-xl border border-neutral-200 bg-white p-4 sm:p-5 dark:border-neutral-800 dark:bg-neutral-950"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <h2 className="text-sm font-bold text-neutral-900 dark:text-white">History</h2>
          <span className="font-tabular text-xs text-neutral-500 dark:text-neutral-400">
            {filteredSessions.length}
            {hasActiveFilters ? ` of ${totalSessionCount}` : ''}
          </span>
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={resetFilters}
            className="btn-interactive inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-neutral-900 cursor-pointer"
          >
            <RotateCcw className="h-3 w-3" />
            Clear Filters
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="mt-3 space-y-2 rounded-xl border border-neutral-100 bg-neutral-50 p-2.5 dark:border-neutral-800 dark:bg-neutral-900/60">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search study sessions"
              placeholder="Search..."
              value={filters.query}
              onChange={(e) => onFiltersChange({ ...filters, query: e.target.value })}
              className="w-full rounded-lg border border-neutral-200 bg-white py-1.5 pr-7 pl-8 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-red-500 focus:outline-none dark:border-neutral-800 dark:bg-black dark:text-white dark:placeholder:text-neutral-500"
            />
            {filters.query && (
              <button
                type="button"
                onClick={() => onFiltersChange({ ...filters, query: '' })}
                aria-label="Clear search query"
                className="absolute top-1/2 right-2 -translate-y-1/2 text-neutral-400 hover:text-neutral-700 dark:hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="relative">
            <Filter
              className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400"
              aria-hidden="true"
            />
            <select
              aria-label="Filter by subject"
              value={filters.subjectKey}
              onChange={(e) => onFiltersChange({ ...filters, subjectKey: e.target.value })}
              className="w-full appearance-none rounded-lg border border-neutral-200 bg-white py-1.5 pr-7 pl-8 text-xs font-medium text-neutral-700 focus:border-red-500 focus:outline-none dark:border-neutral-800 dark:bg-black dark:text-neutral-200"
            >
              <option value="all">All Subjects</option>
              {subjectSummaries.map((sub) => (
                <option key={sub.key} value={sub.key}>
                  {sub.displayName} ({sub.sessionCount})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 lg:flex lg:flex-wrap lg:items-center lg:justify-between">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <label className="flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2 py-1 text-[11px] text-neutral-500 dark:border-neutral-800 dark:bg-black dark:text-neutral-400">
              <span>From</span>
              <input
                type="date"
                aria-label="Filter from date"
                value={filters.fromDate}
                onChange={(e) => onFiltersChange({ ...filters, fromDate: e.target.value })}
                className="min-w-0 flex-1 bg-transparent text-xs text-neutral-900 focus:outline-none dark:text-white"
              />
            </label>
            <label className="flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-2 py-1 text-[11px] text-neutral-500 dark:border-neutral-800 dark:bg-black dark:text-neutral-400">
              <span>To</span>
              <input
                type="date"
                aria-label="Filter to date"
                value={filters.toDate}
                onChange={(e) => onFiltersChange({ ...filters, toDate: e.target.value })}
                className="min-w-0 flex-1 bg-transparent text-xs text-neutral-900 focus:outline-none dark:text-white"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                onFiltersChange({
                  ...filters,
                  fromDate: isLast7DaysActive ? '' : addDays(todayStr, -6),
                  toDate: isLast7DaysActive ? '' : todayStr,
                })
              }
              className={`btn-interactive rounded-md border px-2 py-1 text-[11px] font-medium cursor-pointer ${
                isLast7DaysActive
                  ? 'border-red-600 bg-red-600 text-white'
                  : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-black dark:text-neutral-300 dark:hover:bg-neutral-900'
              }`}
            >
              Last 7 Days
            </button>

            <button
              type="button"
              onClick={() =>
                onFiltersChange({
                  ...filters,
                  onlyLowConfidence: !filters.onlyLowConfidence,
                })
              }
              className={`btn-interactive rounded-md border px-2 py-1 text-[11px] font-medium cursor-pointer ${
                filters.onlyLowConfidence
                  ? 'border-red-600 bg-red-600 text-white'
                  : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-100 dark:border-neutral-800 dark:bg-black dark:text-neutral-300 dark:hover:bg-neutral-900'
              }`}
            >
              Low Confidence
            </button>
          </div>
        </div>
      </div>

      {/* Scrollable History Container */}
      {totalSessionCount === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-neutral-200 py-8 text-center text-xs text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
          No sessions logged yet.
        </div>
      ) : filteredSessions.length === 0 ? (
        <div className="mt-4 rounded-xl border border-dashed border-neutral-200 py-8 text-center dark:border-neutral-800">
          <p className="text-xs text-neutral-500 dark:text-neutral-400">No matching sessions.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="btn-interactive mt-2 rounded-lg bg-neutral-100 px-3 py-1 text-xs font-medium text-neutral-700 hover:bg-neutral-200 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800 cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div
          data-testid="history-scroll-container"
          className="custom-scrollbar mt-3 max-h-[420px] overflow-y-auto pr-1.5"
        >
          <ul
            className="divide-y divide-neutral-100 dark:divide-neutral-800/80"
            data-testid="session-history-list"
          >
            {filteredSessions.map((session) => {
              const color = getSubjectColor(session.subject);
              const confStyle = CONFIDENCE_STYLES[session.confidence] ?? CONFIDENCE_STYLES[3];
              const relative = getRelativeDateLabel(session.date, todayStr);

              return (
                <li
                  key={session.id}
                  data-testid={`session-item-${session.id}`}
                  className="animate-pop-in flex flex-col gap-2.5 rounded-lg px-1.5 py-3 transition-colors hover:bg-neutral-50 dark:hover:bg-neutral-900/60 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: color }}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-semibold text-neutral-900 dark:text-white">
                        {session.subject}
                      </span>
                      {session.topic && (
                        <span className="truncate text-xs text-neutral-500 dark:text-neutral-400">
                          · {session.topic}
                        </span>
                      )}
                      <span
                        className={`font-tabular rounded px-1.5 py-0.5 text-[11px] font-semibold ${confStyle}`}
                      >
                        {session.confidence}/5
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-neutral-500 dark:text-neutral-400">
                      <span>{formatDisplayDate(session.date)}</span>
                      {relative && <span>· {relative}</span>}
                      <span className="font-tabular font-medium text-neutral-700 dark:text-neutral-300">
                        · {formatDuration(session.minutes)}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => onEditSession(session)}
                      aria-label={`Edit ${session.subject} session on ${session.date}`}
                      className="btn-interactive inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-neutral-700 hover:border-black hover:text-black dark:border-neutral-800 dark:bg-black dark:text-neutral-200 dark:hover:border-white dark:hover:text-white cursor-pointer"
                    >
                      <Pencil className="h-3 w-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteSession(session.id)}
                      aria-label={`Delete ${session.subject} session on ${session.date}`}
                      className="btn-interactive inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 dark:border-neutral-800 dark:bg-black dark:text-red-400 dark:hover:bg-red-950/50 cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                      Delete
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </TiltCard>
  );
}
