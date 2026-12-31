export type SessionStatus = 'Planned' | 'Confirmed' | 'Completed' | 'Cancelled';
export interface TrainingSession {
  id: string; courseId: string; course: string; className: string; date: string;
  start: string; end: string; instructorId: string; instructor: string;
  traineeIds: string[]; trainees: string[]; resourceId: string; resource: string;
  capacity: number; status: SessionStatus;
}
export interface PlannerFilters { date: string; course: string; instructor: string; status: string }
export interface PlannerConflict { sessionId: string; type: 'instructor' | 'trainee' | 'resource'; message: string }
