import type { TrainingSession, PlannerConflict } from '../../contracts/s5-training-planner.contract';
export function overlaps(a: TrainingSession, b: TrainingSession): boolean {
  if (a.date !== b.date || a.id === b.id || a.status === 'Cancelled' || b.status === 'Cancelled') return false;
  return a.start < b.end && b.start < a.end;
}
export function findConflicts(candidate: TrainingSession, sessions: TrainingSession[]): PlannerConflict[] {
  const out: PlannerConflict[] = [];
  for (const other of sessions) {
    if (!overlaps(candidate, other)) continue;
    if (candidate.instructorId && candidate.instructorId === other.instructorId)
      out.push({sessionId:other.id,type:'instructor',message:`Instructor is already assigned to ${other.course} (${other.start}–${other.end}).`});
    if (candidate.resourceId && candidate.resourceId === other.resourceId)
      out.push({sessionId:other.id,type:'resource',message:`${candidate.resource} is already booked for ${other.course}.`});
    for (const id of candidate.traineeIds) if (other.traineeIds.includes(id))
      out.push({sessionId:other.id,type:'trainee',message:`A trainee is already assigned to ${other.course}.`});
  }
  return out;
}
export function remainingCapacity(session: TrainingSession): number {
  return Math.max(0, session.capacity - session.traineeIds.length);
}
