const MS_PER_DAY = 86_400_000;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function padTwo(value: number): string {
  return String(value).padStart(2, '0');
}

export function getTodayDateString(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = padTwo(now.getMonth() + 1);
  const day = padTwo(now.getDate());
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(dateStr: string): Date | null {
  const match = DATE_PATTERN.exec(dateStr.trim());
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);

  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  const parsed = new Date(year, month - 1, day, 0, 0, 0, 0);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }

  return parsed;
}

function toUtcMidnightMs(dateStr: string): number | null {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return null;
  return Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
}

/**
 * Returns (laterDate - earlierDate) in whole calendar days.
 * Positive when laterDate is after earlierDate.
 */
export function diffCalendarDays(earlierDateStr: string, laterDateStr: string): number {
  const startMs = toUtcMidnightMs(earlierDateStr);
  const endMs = toUtcMidnightMs(laterDateStr);
  if (startMs === null || endMs === null) return Number.NaN;
  return Math.round((endMs - startMs) / MS_PER_DAY);
}

export function addDays(dateStr: string, deltaDays: number): string {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return dateStr;
  const target = new Date(
    Date.UTC(parsed.getFullYear(), parsed.getMonth(), parsed.getDate() + deltaDays),
  );
  return `${target.getUTCFullYear()}-${padTwo(target.getUTCMonth() + 1)}-${padTwo(target.getUTCDate())}`;
}

/**
 * Per project spec: "'This week' means the last 7 days, including today and the 6 days before it."
 */
export function isWithinLast7Days(dateStr: string, todayStr: string): boolean {
  const diff = diffCalendarDays(dateStr, todayStr);
  return Number.isFinite(diff) && diff >= 0 && diff <= 6;
}

export function formatDisplayDate(dateStr: string): string {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return dateStr;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed);
}

export function formatShortWeekday(dateStr: string): string {
  const parsed = parseLocalDate(dateStr);
  if (!parsed) return dateStr;
  return new Intl.DateTimeFormat('en-US', { weekday: 'short' }).format(parsed);
}

export function getRelativeDateLabel(dateStr: string, todayStr: string): string {
  const diff = diffCalendarDays(dateStr, todayStr);
  if (!Number.isFinite(diff)) return '';
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff > 1) return `${diff} days ago`;
  if (diff === -1) return 'Tomorrow';
  return `In ${Math.abs(diff)} days`;
}

export function formatDuration(totalMinutes: number): string {
  const rounded = Math.round(totalMinutes);
  if (rounded <= 0) return '0m';
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

export function formatHoursNumber(hours: number): string {
  const rounded = Math.round(hours * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function formatHoursPhrase(hours: number): string {
  const formatted = formatHoursNumber(hours);
  return `${formatted} ${formatted === '1' ? 'hour' : 'hours'}`;
}
