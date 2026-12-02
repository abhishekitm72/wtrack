export interface LocalDateParts {
  year: number;
  month: number; // 1-12
  day: number; // 1-31
}

const MS_PER_DAY = 86_400_000;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/**
 * Formats a Date into a normalized local calendar date key (`YYYY-MM-DD`).
 */
export function toLocalDateKey(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

export function parseLocalDateKey(dateKey: string): LocalDateParts {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateKey);
  if (!match) {
    throw new Error(`Invalid local date key: ${dateKey}`);
  }
  return {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3]),
  };
}

/**
 * Computes exact signed calendar day difference (`end - start`) using UTC midnight
 * on the local calendar components so Daylight Saving Time transitions never drift.
 */
export function diffCalendarDays(startDateKey: string, endDateKey: string): number {
  const s = parseLocalDateKey(startDateKey);
  const e = parseLocalDateKey(endDateKey);
  const startUtc = Date.UTC(s.year, s.month - 1, s.day);
  const endUtc = Date.UTC(e.year, e.month - 1, e.day);
  return Math.round((endUtc - startUtc) / MS_PER_DAY);
}

export function addCalendarDays(dateKey: string, days: number): string {
  const { year, month, day } = parseLocalDateKey(dateKey);
  const utc = new Date(Date.UTC(year, month - 1, day + days));
  return `${utc.getUTCFullYear()}-${pad2(utc.getUTCMonth() + 1)}-${pad2(utc.getUTCDate())}`;
}

export function getWeekdayIndex(dateKey: string): number {
  const { year, month, day } = parseLocalDateKey(dateKey);
  return new Date(year, month - 1, day).getDay();
}

export function formatWeekday(dateKey: string): string {
  const { year, month, day } = parseLocalDateKey(dateKey);
  return new Intl.DateTimeFormat(undefined, { weekday: 'long' }).format(
    new Date(year, month - 1, day),
  );
}

export function formatFullLocalDate(dateKey: string): string {
  const { year, month, day } = parseLocalDateKey(dateKey);
  return new Intl.DateTimeFormat(undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(year, month - 1, day));
}

export function formatShortLocalDate(dateKey: string): string {
  const { year, month, day } = parseLocalDateKey(dateKey);
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
  }).format(new Date(year, month - 1, day));
}

export function formatDayMonthYear(dateKey: string): string {
  const { year, month, day } = parseLocalDateKey(dateKey);
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(year, month - 1, day));
}

export function formatShortWeekday(dateKey: string): string {
  const { year, month, day } = parseLocalDateKey(dateKey);
  return new Intl.DateTimeFormat('en-US', {
    weekday: 'short',
  }).format(new Date(year, month - 1, day));
}

export function formatMonthYear(year: number, month: number): string {
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month - 1, 1));
}

export function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

export function makeLocalDateKey(year: number, month: number, day: number): string {
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function formatTodayDateSubtitle(dateKey: string): string {
  const { year, month, day } = parseLocalDateKey(dateKey);
  return new Intl.DateTimeFormat(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  }).format(new Date(year, month - 1, day));
}

export function getTimeGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}
