/** Pure date/time helpers for the S7 schedule demo. ISO dates are 'YYYY-MM-DD' and all arithmetic is UTC, so results do not depend on the device time zone. */

export function parseISO(iso: string): { y: number; m: number; d: number } {
  const [y, m, d] = iso.split('-').map(Number);
  return { y, m, d };
}

export function toISO(ms: number): string {
  const dt = new Date(ms);
  const p = (n: number) => String(n).padStart(2, '0');
  return `${dt.getUTCFullYear()}-${p(dt.getUTCMonth() + 1)}-${p(dt.getUTCDate())}`;
}

export function isValidISODate(iso: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return false;
  const { y, m, d } = parseISO(iso);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function addDays(iso: string, n: number): string {
  const { y, m, d } = parseISO(iso);
  return toISO(Date.UTC(y, m - 1, d + n));
}

/** 0 = Sunday … 6 = Saturday */
export function dayOfWeek(iso: string): number {
  const { y, m, d } = parseISO(iso);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** First day of the week containing `iso`, for a week that starts on `firstDow` (0 Sun … 6 Sat). */
export function weekStart(iso: string, firstDow: number): string {
  const back = (dayOfWeek(iso) - firstDow + 7) % 7;
  return addDays(iso, -back);
}

export function weekDays(iso: string, firstDow: number): string[] {
  const s = weekStart(iso, firstDow);
  return Array.from({ length: 7 }, (_, i) => addDays(s, i));
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

export function isValidTime(hhmm: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(hhmm);
}

export interface TimedItem { id: string; date: string; start: string; end: string; room: string }
export interface LaidOut<T> { item: T; lane: number; lanes: number }

/** Column packing for events of one day: overlapping events share the width, others use all of it. */
export function layoutDay<T extends TimedItem>(items: T[]): LaidOut<T>[] {
  const sorted = [...items].sort((a, b) => toMinutes(a.start) - toMinutes(b.start) || toMinutes(a.end) - toMinutes(b.end));
  const out: LaidOut<T>[] = [];
  let cluster: LaidOut<T>[] = [];
  let clusterEnd = -1;
  const laneEnds: number[] = [];
  const flush = () => {
    for (const c of cluster) c.lanes = laneEnds.length;
    out.push(...cluster);
    cluster = [];
    laneEnds.length = 0;
    clusterEnd = -1;
  };
  for (const item of sorted) {
    const s = toMinutes(item.start);
    const e = toMinutes(item.end);
    if (cluster.length && s >= clusterEnd) flush();
    let lane = laneEnds.findIndex((end) => end <= s);
    if (lane === -1) { lane = laneEnds.length; laneEnds.push(e); } else laneEnds[lane] = e;
    cluster.push({ item, lane, lanes: 1 });
    clusterEnd = Math.max(clusterEnd, e);
  }
  flush();
  return out;
}

/** Ids of items that overlap another item in the same room on the same date (visual hint only; no rule is implied). */
export function overlappingIds(items: TimedItem[]): Set<string> {
  const hit = new Set<string>();
  for (let i = 0; i < items.length; i++) {
    for (let j = i + 1; j < items.length; j++) {
      const a = items[i];
      const b = items[j];
      if (a.date !== b.date || a.room !== b.room) continue;
      if (toMinutes(a.start) < toMinutes(b.end) && toMinutes(b.start) < toMinutes(a.end)) { hit.add(a.id); hit.add(b.id); }
    }
  }
  return hit;
}

export interface SessionForm { title: string; date: string; start: string; end: string; room: string }
export type SessionErrors = Partial<Record<keyof SessionForm | 'range', true>>;

export function validateSessionForm(f: SessionForm): SessionErrors {
  const e: SessionErrors = {};
  if (!f.title.trim()) e.title = true;
  if (!isValidISODate(f.date)) e.date = true;
  if (!isValidTime(f.start)) e.start = true;
  if (!isValidTime(f.end)) e.end = true;
  if (!f.room) e.room = true;
  if (!e.start && !e.end && toMinutes(f.end) <= toMinutes(f.start)) e.range = true;
  return e;
}
