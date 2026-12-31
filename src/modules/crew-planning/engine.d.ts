import type { TrainingSession, PlannerConflict } from '../../contracts/s5-training-planner.contract';
export function overlaps(a: TrainingSession, b: TrainingSession): boolean;
export function findConflicts(candidate: TrainingSession, sessions: TrainingSession[]): PlannerConflict[];
export function remainingCapacity(session: TrainingSession): number;
