// S5 Training Planner contract. Sessions reference roster entities by ID only;
// display names are always resolved from the roster, never re-derived from text.
export type SessionStatus = 'Planned' | 'Confirmed' | 'Completed' | 'Cancelled';
export const SESSION_STATUSES: readonly SessionStatus[] = ['Planned', 'Confirmed', 'Completed', 'Cancelled'];

export interface PlannerCourse { id: string; name: string }
export interface PlannerInstructor { id: string; name: string }
export interface PlannerResource { id: string; name: string; kind: 'room' | 'device' }
export interface PlannerTrainee { id: string; name: string }

export interface TrainingSession {
  id: string; courseId: string; className: string; date: string; // YYYY-MM-DD
  start: string; end: string; // HH:MM, same-day
  instructorId: string; traineeIds: string[]; resourceId: string;
  capacity: number; status: SessionStatus;
}

/** A synthetic planning request (trainee needs a course). NOT derived from any
 *  Yemenia requirement, validity or qualification rule. */
export interface PlanningRequest { id: string; courseId: string; traineeId: string }

export interface PlannerData {
  _synthetic: true; _compatibility: 'unverified-placeholder';
  courses: PlannerCourse[]; instructors: PlannerInstructor[];
  resources: PlannerResource[]; trainees: PlannerTrainee[];
  requests: PlanningRequest[]; sessions: TrainingSession[];
}

export interface PlannerFilters { dateFrom: string; dateTo: string; courseId: string; instructorId: string; status: string }
export interface PlannerConflict { sessionId: string; type: 'instructor' | 'trainee' | 'resource'; entityId: string; message: string }
export interface ValidationResult { errors: string[]; conflicts: PlannerConflict[]; ok: boolean }
