const p = (n: number) => String(n).padStart(2, '0');

/** 14:05:09 */
export function tsagHH(ms: number): string {
  const t = new Date(ms);
  return `${p(t.getHours())}:${p(t.getMinutes())}:${p(t.getSeconds())}`;
}

/** 2026-12-10 14:05 */
export function ognooTsag(ms: number): string {
  const t = new Date(ms);
  return `${t.getFullYear()}-${p(t.getMonth() + 1)}-${p(t.getDate())} ${p(t.getHours())}:${p(t.getMinutes())}`;
}

/** 1 цаг 05 мин / 12 мин / 40 сек */
export function urgeljHaruulah(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  if (s < 60) return `${s} сек`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m} мин`;
  return `${Math.floor(m / 60)} цаг ${p(m % 60)} мин`;
}

export const hh = p;
