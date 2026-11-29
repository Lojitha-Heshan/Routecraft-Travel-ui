const pad = (n: number): string => String(n).padStart(2, '0');

/** Value for <input type="datetime-local"> in the browser's local time. */
export function toLocalInput(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Today as YYYY-MM-DD (local), comparable with the API's date-only strings. */
export function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** "2026-12-20T08:30" -> "2026-12-20T08:30:00" */
export function withSeconds(value: string): string {
  return value.length === 16 ? `${value}:00` : value;
}
/** Tomorrow as YYYY-MM-DD (local); the backend needs validUntil to be in the future. */
export function tomorrowIso(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
