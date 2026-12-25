const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

/**
 * Formats a Date using the device's LOCAL calendar date (never UTC).
 */
export function formatLocalISO(date: Date): string {
  const y = date.getFullYear();
  const m = pad2(date.getMonth() + 1);
  const d = pad2(date.getDate());
  return `${y}-${m}-${d}`;
}

/**
 * Parses a YYYY-MM-DD string as a LOCAL midnight Date object.
 */
export function parseLocalDate(iso: string): Date {
  const parts = iso.split("-").map(Number);
  const year = parts[0] || 1970;
  const month = (parts[1] || 1) - 1;
  const day = parts[2] || 1;
  return new Date(year, month, day, 0, 0, 0, 0);
}

/**
 * Returns today's date string in YYYY-MM-DD using the device's local clock.
 */
export function getLocalTodayISO(): string {
  const now = new Date();
  return formatLocalISO(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
}

/**
 * Adds a number of calendar days to a YYYY-MM-DD local date string.
 */
export function addLocalDays(iso: string, days: number): string {
  const d = parseLocalDate(iso);
  d.setDate(d.getDate() + days);
  return formatLocalISO(d);
}

/**
 * Returns the integer difference (toISO - fromISO) in local calendar days.
 */
export function diffLocalDays(fromISO: string, toISO: string): number {
  const a = parseLocalDate(fromISO);
  const b = parseLocalDate(toISO);
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / 86_400_000);
}

/**
 * Formats YYYY-MM-DD as "Thu, 24 Dec" using local calendar date.
 */
export function formatShortDate(iso: string): string {
  const d = parseLocalDate(iso);
  const dayName = DAY_NAMES[d.getDay()];
  const dayNum = d.getDate();
  const monthName = MONTH_NAMES[d.getMonth()];
  return `${dayName}, ${dayNum} ${monthName}`;
}

/**
 * Formats a timestamp for the Agent activity log using local time.
 */
export function formatActivityTime(isoTimestamp: string): string {
  const d = new Date(isoTimestamp);
  if (Number.isNaN(d.getTime())) return "";
  const datePart = `${d.getDate()} ${MONTH_NAMES[d.getMonth()]}`;
  const hours = d.getHours();
  const minutes = pad2(d.getMinutes());
  const suffix = hours >= 12 ? "PM" : "AM";
  const h12 = hours % 12 === 0 ? 12 : hours % 12;
  return `${datePart}, ${h12}:${minutes} ${suffix}`;
}
