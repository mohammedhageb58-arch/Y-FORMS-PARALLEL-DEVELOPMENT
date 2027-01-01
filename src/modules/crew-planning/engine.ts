import type {
  PlannerConflict, PlannerData, PlannerFilters, PlanningRequest, SessionStatus,
  TrainingSession, ValidationResult,
} from '../../contracts/s5-training-planner.contract';
import { SESSION_STATUSES } from '../../contracts/s5-training-planner.contract.ts';

/** Statuses that do NOT occupy instructor/room/trainees. Configurable; default
 *  only Cancelled. Completed sessions still count as occupying their slot. */
export const DEFAULT_NON_BLOCKING: readonly SessionStatus[] = ['Cancelled'];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const isValidDate = (value: string) => {
  if (!DATE_RE.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

export function overlaps(a: TrainingSession, b: TrainingSession, nonBlocking: readonly SessionStatus[] = DEFAULT_NON_BLOCKING): boolean {
  if (a.date !== b.date || a.id === b.id) return false;
  if (nonBlocking.includes(a.status) || nonBlocking.includes(b.status)) return false;
  return a.start < b.end && b.start < a.end;
}

export function findConflicts(candidate: TrainingSession, sessions: TrainingSession[], nonBlocking: readonly SessionStatus[] = DEFAULT_NON_BLOCKING): PlannerConflict[] {
  const out: PlannerConflict[] = [];
  for (const other of sessions) {
    if (!overlaps(candidate, other, nonBlocking)) continue;
    const when = `${other.className} (${other.date} ${other.start}–${other.end})`;
    if (candidate.instructorId && candidate.instructorId === other.instructorId)
      out.push({ sessionId: other.id, type: 'instructor', entityId: candidate.instructorId, message: `Instructor is already assigned to ${when}.` });
    if (candidate.resourceId && candidate.resourceId === other.resourceId)
      out.push({ sessionId: other.id, type: 'resource', entityId: candidate.resourceId, message: `Resource is already booked for ${when}.` });
    for (const id of new Set(candidate.traineeIds))
      if (other.traineeIds.includes(id))
        out.push({ sessionId: other.id, type: 'trainee', entityId: id, message: `Trainee ${id} is already assigned to ${when}.` });
  }
  return out;
}

export function remainingCapacity(s: TrainingSession): number {
  return Math.max(0, s.capacity - new Set(s.traineeIds).size);
}

/** Full validation used for live display and as the save gate. Detects
 *  scheduling collisions and data errors only; it does not judge eligibility. */
export function validateSession(c: TrainingSession, data: PlannerData, sessions: TrainingSession[]): ValidationResult {
  const errors: string[] = [];
  if (!c.className.trim()) errors.push('Class / session name is required.');
  if (!data.courses.some(x => x.id === c.courseId)) errors.push('Select a course.');
  if (!isValidDate(c.date)) errors.push('A valid date is required.');
  if (!TIME_RE.test(c.start) || !TIME_RE.test(c.end)) errors.push('Valid start and end times are required.');
  else if (c.start >= c.end) errors.push('End time must be after start time (same-day sessions only).');
  if (!data.instructors.some(x => x.id === c.instructorId)) errors.push('Select an instructor.');
  if (!data.resources.some(x => x.id === c.resourceId)) errors.push('Select a room/device.');
  if (!Number.isInteger(c.capacity) || c.capacity < 1) errors.push('Capacity must be a whole number of at least 1.');
  if (!SESSION_STATUSES.includes(c.status)) errors.push('Invalid status.');
  const ids = c.traineeIds;
  if (new Set(ids).size !== ids.length) errors.push('A trainee is listed more than once.');
  for (const id of ids) if (!data.trainees.some(t => t.id === id)) errors.push(`Unknown trainee ID ${id}.`);
  if (Number.isInteger(c.capacity) && new Set(ids).size > c.capacity) errors.push(`Assigned trainees (${new Set(ids).size}) exceed capacity (${c.capacity}).`);
  const conflicts = errors.length ? [] : findConflicts(c, sessions);
  return { errors, conflicts, ok: errors.length === 0 && conflicts.length === 0 };
}

export function emptyFilters(): PlannerFilters {
  return { dateFrom: '', dateTo: '', courseId: '', instructorId: '', status: '' };
}

export function filterSessions(sessions: TrainingSession[], f: PlannerFilters): TrainingSession[] {
  return sessions.filter(s =>
    (!f.dateFrom || s.date >= f.dateFrom) && (!f.dateTo || s.date <= f.dateTo) &&
    (!f.courseId || s.courseId === f.courseId) && (!f.instructorId || s.instructorId === f.instructorId) &&
    (!f.status || s.status === f.status));
}

export function sortSessions(sessions: TrainingSession[]): TrainingSession[] {
  return sessions.slice().sort((a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start) || a.id.localeCompare(b.id));
}

// ---- week helpers (UTC arithmetic on YYYY-MM-DD; no timezone drift) ----
const iso = (d: Date) => d.toISOString().slice(0, 10);
export function addDays(date: string, n: number): string {
  const d = new Date(date + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return iso(d);
}
/** Monday of the week containing `date`. */
export function weekStart(date: string): string {
  const dow = (new Date(date + 'T00:00:00Z').getUTCDay() + 6) % 7; // Mon=0
  return addDays(date, -dow);
}
export function weekDays(start: string): string[] { return Array.from({ length: 7 }, (_, i) => addDays(start, i)); }

/** Requests with no active (non-cancelled) session of that course containing the trainee. */
export function unscheduledRequests(data: PlannerData, sessions: TrainingSession[]): PlanningRequest[] {
  return data.requests.filter(r => !sessions.some(s =>
    s.status !== 'Cancelled' && s.courseId === r.courseId && s.traineeIds.includes(r.traineeId)));
}
/** Active sessions that have no trainee assigned. */
export function sessionsWithoutTrainees(sessions: TrainingSession[]): TrainingSession[] {
  return sessions.filter(s => s.status !== 'Cancelled' && s.traineeIds.length === 0);
}

/** Validate untrusted stored sessions. Returns null when the payload is unusable. */
export function sanitizeStoredSessions(raw: unknown, data: PlannerData): TrainingSession[] | null {
  if (!Array.isArray(raw)) return null;
  const out: TrainingSession[] = [];
  const seen = new Set<string>();
  for (const r of raw) {
    if (!r || typeof r !== 'object') return null;
    const s = r as TrainingSession;
    if (typeof s.id !== 'string' || !s.id || seen.has(s.id)) return null;
    if (typeof s.className !== 'string' || typeof s.date !== 'string' || typeof s.start !== 'string' || typeof s.end !== 'string') return null;
    if (!Array.isArray(s.traineeIds) || s.traineeIds.some(x => typeof x !== 'string')) return null;
    if (typeof s.courseId !== 'string' || typeof s.instructorId !== 'string' || typeof s.resourceId !== 'string') return null;
    if (typeof s.capacity !== 'number' || !SESSION_STATUSES.includes(s.status)) return null;
    if (!isValidDate(s.date) || !TIME_RE.test(s.start) || !TIME_RE.test(s.end)) return null;
    // referential + range checks (IDs exist in roster, capacity positive integer, times forward, no duplicate trainees)
    if (validateSession(s, data, []).errors.length) return null;
    seen.add(s.id); out.push(s);
  }
  return out;
}

export function nextSessionId(sessions: TrainingSession[]): string {
  let n = sessions.length + 1;
  while (sessions.some(s => s.id === `s-${100 + n}`)) n++;
  return `s-${100 + n}`;
}
