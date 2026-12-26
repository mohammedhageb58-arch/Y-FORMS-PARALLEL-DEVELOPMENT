/**
 * Y-FORMS Stage S8 — Operational Intelligence and Reporting Contract
 *
 * Compatibility Status: draft-unverified
 * Isolated contract for read-only reporting over Y-FORMS operational snapshots.
 * Does NOT modify canonical production database schemas, migrations, or RBAC.
 */

import type { ContractStatus } from './module.contract';

export type S8ContractStatus = ContractStatus;

export type S8Locale = 'en' | 'ar';

export type S8DataOrigin = 'synthetic_demo' | 'live_adapter' | 'partial_adapter';

export type S8CollectionAvailability = 'available' | 'empty' | 'unavailable';

export type S8CrewCategory = 'All' | 'Flight' | 'Cabin' | 'Ground';

export type S8QualificationStatus = 'ELIGIBLE' | 'EXPIRING_SOON' | 'EXPIRED' | 'AWAITING_EVIDENCE' | 'INELIGIBLE';

export type S8ExpiryWindowBucket = 'EXPIRED' | 'D1_30' | 'D31_60' | 'D61_90' | 'VALID_90_PLUS' | 'NO_EXPIRY';

export type S8TaskScopeType =
  | 'CLASS_SESSION'
  | 'CLASS'
  | 'EVIDENCE_FOLLOWUP'
  | 'CREW_REQUIREMENT'
  | 'COURSE_UNSCHEDULED'
  | 'DEPARTMENTAL';

export type S8DateFilterScope =
  | 'ALL_RELEVANT'
  | 'TASK_DEADLINE'
  | 'SESSION_DATE'
  | 'ASSESSMENT_DATE'
  | 'EXPIRY_DATE';

export type S8ReportDomainId =
  | 'overview'
  | 'crew_compliance'
  | 'expirations'
  | 'tasks_bottlenecks'
  | 'sessions_attendance'
  | 'programmes'
  | 'instructors'
  | 'resources'
  | 'assessments'
  | 'evidence_gaps'
  | 'departments';

export interface S8CrewRecord {
  readonly id: string;
  readonly staffId: string;
  readonly name: string;
  readonly nameAr?: string;
  readonly rank: string;
  readonly group: 'Flight' | 'Cabin' | 'Ground';
  readonly fleet: string;
  readonly base?: string;
  readonly status: 'Active' | 'Inactive' | 'Suspended' | string;
  readonly creds?: ReadonlyArray<{ name: string; no?: string; expiry?: string; lepLevel?: string }>;
  readonly courseRecs?: ReadonlyArray<{ courseId: string; done?: string; expiry?: string }>;
}

export interface S8AssignmentRecord {
  readonly id: string;
  readonly crew_id: string;
  readonly kind: 'RANK' | 'FLEET' | 'BASE' | 'AIRCRAFT_TYPE' | string;
  readonly value: string;
  readonly from: string;
  readonly to: string;
  readonly deletedAt?: string;
}

export interface S8TrainingRecord {
  readonly id: string;
  readonly key?: string;
  readonly crew_id: string;
  readonly name: string;
  readonly kind: 'CREDENTIAL' | 'COURSE' | 'SIMULATOR' | 'OTHER' | string;
  readonly completed: string;
  readonly expiry: string;
  readonly provider?: string;
  readonly course_id?: string;
  readonly evidence_ids?: readonly string[];
  readonly status?: string;
  readonly deletedAt?: string;
}

export interface S8EvidenceRecord {
  readonly id: string;
  readonly subject_ref?: { kind: string; id: string };
  readonly rule_id?: string;
  readonly training_id?: string;
  readonly document_ref?: string;
  readonly completed_date?: string;
  readonly expiry?: string;
  readonly status: 'RECORDED' | 'VERIFIED' | 'REJECTED' | string;
  readonly recorded_by?: string;
  readonly verified_by?: string;
  readonly updatedAt?: string;
  readonly deletedAt?: string;
}

export interface S8QualStateRecord {
  readonly id: string;
  readonly subject_ref?: { kind: string; id: string };
  readonly rule_id: string;
  readonly proposed_status: string;
  readonly qualification_status?: string;
  readonly approval?: { state: 'PROPOSED' | 'APPROVED' | 'REJECTED' | string; by?: string; at?: string };
  readonly deletedAt?: string;
}

export interface S8ClassRecord {
  readonly id: string;
  readonly code: string;
  readonly title: string;
  readonly titleAr?: string;
  readonly courseId?: string;
  readonly courseName: string;
  readonly fleet?: string;
  readonly category?: 'Flight' | 'Cabin' | 'Ground' | string;
  readonly location?: string;
  readonly defaultRoom?: string;
  readonly leadInstructor?: string;
  readonly enrolledCrewIds?: readonly string[];
  readonly status: 'Planned' | 'In Progress' | 'Completed' | 'Cancelled' | string;
}

export interface S8SessionRescheduleEntry {
  readonly fromDate: string;
  readonly toDate: string;
  readonly fromTime?: string;
  readonly toTime?: string;
  readonly reason?: string;
  readonly recordedAt?: string;
}

export interface S8TaskRecord {
  readonly id: string;
  readonly title: string;
  readonly titleAr?: string;
  readonly kind?: string;
  readonly scopeType?: S8TaskScopeType | string;
  readonly department: string;
  readonly crewId?: string;
  readonly crewDisplay?: string;
  readonly courseId?: string;
  readonly classId?: string;
  readonly sessionId?: string;
  readonly trainingRecordId?: string;
  readonly evidenceId?: string;
  readonly fssReqId?: string;
  readonly assessmentId?: string;
  readonly sourceRecordRef?: string;
  readonly classAssignmentNote?: string;
  readonly classAssignmentNoteAr?: string;
  readonly actionVerb?: string;
  readonly deliverable?: string;
  readonly deliverableAr?: string;
  readonly subject?: string;
  readonly subjectAr?: string;
  readonly assignee?: string;
  readonly due?: string;
  readonly dueDate?: string;
  readonly pri?: 'high' | 'normal' | 'low' | string;
  readonly priority?: string;
  readonly status: 'Open' | 'Pending' | 'On Hold' | 'Done' | 'Superseded' | string;
  readonly done: boolean;
  readonly createdAt?: string;
  readonly doneAt?: string;
  readonly origin?: string;
  readonly hist?: ReadonlyArray<{ readonly ts?: string; readonly by?: string; readonly a: string }>;
}

export interface S8SessionRecord {
  readonly id: string;
  readonly classId?: string;
  readonly sessionNumber?: number;
  readonly date: string;
  readonly endDate?: string;
  readonly start: string;
  readonly end: string;
  readonly room?: string | null;
  readonly location?: string | null;
  readonly course: string;
  readonly courseId?: string;
  readonly instructor?: string | null;
  readonly trainees?: number | null;
  readonly traineeIds?: readonly string[];
  readonly attendedCrewIds?: readonly string[];
  readonly absentCrewIds?: readonly string[];
  readonly fleet?: string;
  readonly category?: 'Flight' | 'Cabin' | 'Ground' | string;
  readonly status?: 'Scheduled' | 'Completed' | 'Cancelled' | 'Rescheduled' | 'Requested' | string;
  readonly originalDate?: string;
  readonly rescheduledFrom?: string;
  readonly rescheduleReason?: string;
  readonly rescheduleHistory?: readonly S8SessionRescheduleEntry[];
  readonly cancellationReason?: string;
  readonly resourceType?: 'Classroom' | 'FSS_Simulator' | 'VACBI' | string;
}

export interface S8RoomRecord {
  readonly id: string;
  readonly name: string;
  readonly location?: string;
  readonly capacity: number;
  readonly resourceType?: 'Classroom' | 'FSS_Simulator' | 'VACBI' | string;
  readonly dailyAvailableHours?: number;
}

export interface S8VenueRecord {
  readonly id: string;
  readonly name: string;
  readonly type: string;
  readonly city?: string;
  readonly country?: string;
  readonly capacity?: number | null;
}

export interface S8FssReqRecord {
  readonly id: string;
  readonly providerId: string;
  readonly crewId: string;
  readonly desc: string;
  readonly need: string;
  readonly sent?: string;
  readonly status?: 'Requested' | 'Confirmed' | 'Completed' | 'Overdue' | string;
}

export interface S8AssessmentResultRecord {
  readonly id: string;
  readonly crewId: string;
  readonly testCode: string;
  readonly testName: string;
  readonly domain: string;
  readonly date: string;
  readonly evaluator: string;
  readonly score: number;
  readonly outcome: 'PASS' | 'FAIL' | 'REMEDIAL_REQUIRED' | 'INCOMPLETE' | string;
  readonly attempt: number;
  readonly retake: boolean;
  readonly fleet?: string;
  readonly classId?: string;
  readonly sessionId?: string;
  readonly remedialScheduled?: boolean;
}

export interface S8ProgrammeRecord {
  readonly id: string;
  readonly code: string;
  readonly title: string;
  readonly titleAr?: string;
  readonly category: 'Flight' | 'Cabin' | 'Ground' | string;
  readonly fleet?: string;
  readonly enrolledCrewIds: readonly string[];
  readonly completedCrewIds: readonly string[];
  readonly inProgressCrewIds: readonly string[];
  readonly targetDate?: string;
}

export interface S8RuleRecord {
  readonly id: string;
  readonly rule_id: string;
  readonly title: string;
  readonly status: string;
  readonly deletedAt?: string;
}

export interface S8InputDataset {
  readonly contractStatus: S8ContractStatus;
  readonly dataOrigin: S8DataOrigin;
  readonly datasetLabel: string;
  readonly datasetLabelAr?: string;
  readonly asOfDate: string;
  readonly collectionAvailability: Readonly<Record<string, S8CollectionAvailability>>;
  readonly limitations: readonly string[];
  readonly limitationsAr?: readonly string[];
  readonly crew: readonly S8CrewRecord[];
  readonly assignments: readonly S8AssignmentRecord[];
  readonly trainingRecords: readonly S8TrainingRecord[];
  readonly evidence: readonly S8EvidenceRecord[];
  readonly qualStates: readonly S8QualStateRecord[];
  readonly tasks: readonly S8TaskRecord[];
  readonly classes: readonly S8ClassRecord[];
  readonly courses: ReadonlyArray<{ id?: string; code: string; name: string; nameAr?: string; validity?: string }>;
  readonly fleets: ReadonlyArray<{ id: string; code: string; name: string; active?: string }>;
  readonly departments: ReadonlyArray<{ id: string; name: string; nameAr?: string }>;
  readonly sessions: readonly S8SessionRecord[];
  readonly rooms: readonly S8RoomRecord[];
  readonly venues: readonly S8VenueRecord[];
  readonly fssReqs: readonly S8FssReqRecord[];
  readonly testResults: readonly S8AssessmentResultRecord[];
  readonly programmes: readonly S8ProgrammeRecord[];
  readonly rules: readonly S8RuleRecord[];
}

export interface S8FilterState {
  readonly dateFrom: string;
  readonly dateTo: string;
  readonly dateScope: S8DateFilterScope;
  readonly fleet: string;
  readonly department: string;
  readonly course: string;
  readonly classId: string;
  readonly category: S8CrewCategory;
  readonly status: string;
  readonly searchQuery: string;
}

export type S8CrewItemLifecycleState =
  | 'TRAINING_NOT_COMPLETED'
  | 'COMPLETED_EVIDENCE_MISSING'
  | 'EVIDENCE_SUBMITTED_PENDING'
  | 'VERIFIED_VALID'
  | 'VERIFIED_EXPIRING'
  | 'VERIFIED_EXPIRED'
  | 'NOT_ASSESSED_OR_NA';

export type S8CrewItemCountBucket = 'VALID' | 'EXPIRING_SOON' | 'EXPIRED' | 'UNVERIFIED_PENDING';

export interface S8CrewComplianceItem {
  readonly recordId: string;
  readonly itemName: string;
  readonly itemKind: string;
  readonly courseId: string | null;
  readonly courseCode: string | null;
  readonly source: 'trainingRecords' | 'legacyCreds' | 'courseRecs' | 'assessment' | 'qualState';
  readonly countBucket: S8CrewItemCountBucket;
  readonly lifecycleState: S8CrewItemLifecycleState;
  readonly completedDate: string | null;
  readonly expiryDate: string | null;
  readonly daysRemaining: number | null;
  readonly verificationState: string;
  readonly documentRef: string | null;
  readonly evidenceId: string | null;
  readonly missingWhatEn: string;
  readonly missingWhatAr: string;
  readonly reasonEn: string;
  readonly reasonAr: string;
  readonly nextActionEn: string;
  readonly nextActionAr: string;
  readonly linkedTaskId: string | null;
  readonly linkedTaskTitle: string | null;
}

export interface S8CrewSupplementalNotice {
  readonly id: string;
  readonly itemName: string;
  readonly lifecycleState: S8CrewItemLifecycleState;
  readonly detailEn: string;
  readonly detailAr: string;
  readonly nextActionEn: string;
  readonly nextActionAr: string;
  readonly linkedTaskId: string | null;
}

export interface S8CrewComplianceRow {
  readonly crewId: string;
  readonly staffId: string;
  readonly name: string;
  readonly nameAr: string;
  readonly rank: string;
  readonly group: string;
  readonly fleet: string;
  readonly crewStatus: string;
  readonly readinessStatus: S8QualificationStatus;
  readonly totalItems: number;
  readonly validItems: number;
  readonly expiringSoonItems: number;
  readonly expiredItems: number;
  readonly pendingEvidenceCount: number;
  readonly openTasksCount: number;
  readonly nextExpiryDate: string | null;
  readonly items: readonly S8CrewComplianceItem[];
  readonly supplementalNotices: readonly S8CrewSupplementalNotice[];
}

export interface S8ExpiryRow {
  readonly recordId: string;
  readonly crewId: string;
  readonly staffId: string;
  readonly crewName: string;
  readonly crewNameAr: string;
  readonly rank: string;
  readonly fleet: string;
  readonly group: string;
  readonly requirementName: string;
  readonly source: 'trainingRecords' | 'legacyCreds' | 'courseRecs';
  readonly completedDate: string;
  readonly expiryDate: string;
  readonly daysRemaining: number | null;
  readonly bucket: S8ExpiryWindowBucket;
  readonly verificationState: string;
}

export type S8TaskClassLinkStatus =
  | 'LINKED_SESSION'
  | 'LINKED_CLASS'
  | 'UNASSIGNED_CLASS'
  | 'NOT_APPLICABLE';

export interface S8TaskAuditEntry {
  readonly timestamp: string;
  readonly actor?: string;
  readonly action: string;
}

export interface S8TaskOperationalContext {
  readonly taskId: string;
  readonly scopeType: S8TaskScopeType;
  readonly isEvidenceFollowup: boolean;
  readonly scopeLabelEn: string;
  readonly scopeLabelAr: string;
  readonly classLinkStatus: S8TaskClassLinkStatus;
  readonly courseId: string | null;
  readonly courseCode: string | null;
  readonly courseName: string | null;
  readonly courseNameAr: string | null;
  readonly classCode: string | null;
  readonly classTitle: string | null;
  readonly classTitleAr: string | null;
  readonly classStatus: string | null;
  readonly sessionId: string | null;
  readonly sessionNumber: number | null;
  readonly sessionDate: string | null;
  readonly sessionTimeRange: string | null;
  readonly sessionStatus: string | null;
  readonly originalSessionDate: string | null;
  readonly trainingCompletedDate: string | null;
  readonly trainingDateDisplayEn: string;
  readonly trainingDateDisplayAr: string;
  readonly classDisplayEn: string;
  readonly classDisplayAr: string;
  readonly sessionDisplayEn: string;
  readonly sessionDisplayAr: string;
  readonly locationAndRoom: string | null;
  readonly instructor: string | null;
  readonly crewDisplay: string | null;
  readonly rosterSummaryEn: string | null;
  readonly rosterSummaryAr: string | null;
  readonly attendanceSummaryEn: string | null;
  readonly attendanceSummaryAr: string | null;
  readonly trainingRecordId: string | null;
  readonly evidenceId: string | null;
  readonly evidenceStatus: string | null;
  readonly evidenceDocumentRef: string | null;
  readonly evidenceSummaryEn: string;
  readonly evidenceSummaryAr: string;
  readonly requiredActionEn: string;
  readonly requiredActionAr: string;
  readonly linkedEvidenceRef: string | null;
  readonly linkedAssessmentRef: string | null;
  readonly linkedFssReqRef: string | null;
  readonly sourceOrigin: string;
  readonly sourceRecordRef: string | null;
  readonly unassignedReasonEn: string | null;
  readonly unassignedReasonAr: string | null;
  readonly auditHistory: readonly S8TaskAuditEntry[];
}

export interface S8TaskViewRow {
  readonly task: S8TaskRecord;
  readonly dueDate: string;
  readonly dueState: 'DONE' | 'OVERDUE' | 'ON_HOLD' | 'OPEN';
  readonly context: S8TaskOperationalContext;
}

export interface S8SessionAttendanceRow {
  readonly sessionId: string;
  readonly classId: string | null;
  readonly classCode: string | null;
  readonly classTitle: string | null;
  readonly classTitleAr: string | null;
  readonly sessionNumber: number | null;
  readonly course: string;
  readonly fleet: string;
  readonly date: string;
  readonly start: string;
  readonly end: string;
  readonly originalDate: string | null;
  readonly rescheduleReason: string | null;
  readonly cancellationReason: string | null;
  readonly status: string;
  readonly room: string | null;
  readonly location: string | null;
  readonly instructor: string | null;
  readonly enrolledCount: number | null;
  readonly attendedCount: number | null;
  readonly absentCount: number | null;
  readonly rosterStatus: 'NAMED_ROSTER' | 'HEADCOUNT_ONLY' | 'MISSING';
  readonly attendanceRatePct: number | null;
  readonly missingFields: readonly ('instructor' | 'location' | 'room' | 'roster')[];
}

export interface S8ClassCrewAttendanceEntry {
  readonly crewId: string;
  readonly staffId: string;
  readonly crewName: string;
  readonly crewNameAr: string;
  readonly attendedSessions: number;
  readonly totalCompletedSessions: number;
  readonly classification: 'FULL' | 'PARTIAL' | 'ZERO' | 'PENDING';
}

export interface S8ClassProgressRow {
  readonly classId: string;
  readonly code: string;
  readonly title: string;
  readonly titleAr: string;
  readonly courseName: string;
  readonly fleet: string;
  readonly category: string;
  readonly location: string | null;
  readonly leadInstructor: string | null;
  readonly status: string;
  readonly totalSessions: number;
  readonly completedSessions: number;
  readonly scheduledSessions: number;
  readonly cancelledSessions: number;
  readonly rescheduledSessions: number;
  readonly enrolledCrewCount: number;
  readonly fullAttendanceCrewCount: number;
  readonly partialAttendanceCrewCount: number;
  readonly zeroAttendanceCrewCount: number;
  readonly sessionDateSpan: string;
  readonly crewAttendanceRoster: readonly S8ClassCrewAttendanceEntry[];
}

export interface S8InstructorWorkloadRow {
  readonly instructorName: string;
  readonly sessionsCount: number;
  readonly scheduledHours: number;
  readonly totalTrainees: number;
  readonly distinctCrewCount: number | null;
  readonly evaluationsCount: number;
  readonly failedEvaluationsCount: number;
  readonly workloadLevel: 'Normal' | 'High' | 'Overloaded';
  readonly primaryCourses: readonly string[];
}

export interface S8ResourceUtilisationRow {
  readonly resourceName: string;
  readonly resourceType: 'Classroom' | 'FSS_Simulator' | 'VACBI';
  readonly sessionsCount: number;
  readonly cancelledSessionsCount: number;
  readonly bookedHours: number;
  readonly capacityHours: number | null;
  readonly utilisationPct: number | null;
  readonly avgSeatFillPct: number | null;
  readonly traineesHosted: number | null;
  readonly missingReason: string | null;
}

export interface S8CohortMemberRef {
  readonly crewId: string;
  readonly staffId: string;
  readonly name: string;
  readonly nameAr: string;
  readonly bucket: 'COMPLETED' | 'IN_PROGRESS' | 'NOT_STARTED';
}

export interface S8ProgrammeProgressRow {
  readonly programmeId: string;
  readonly code: string;
  readonly title: string;
  readonly titleAr: string;
  readonly category: string;
  readonly fleet: string;
  readonly enrolled: number;
  readonly completed: number;
  readonly inProgress: number;
  readonly notStarted: number;
  readonly completionPct: number;
  readonly targetDate: string;
  readonly rosterMembers: readonly S8CohortMemberRef[];
}

export interface S8EvidenceGapRow {
  readonly gapId: string;
  readonly gapType: 'UNVERIFIED_EVIDENCE' | 'REJECTED_EVIDENCE' | 'MISSING_EVIDENCE' | 'PENDING_APPROVAL' | 'ORPHAN_REFERENCE';
  readonly crewId: string;
  readonly staffId: string;
  readonly crewName: string;
  readonly crewNameAr: string;
  readonly fleet: string;
  readonly itemName: string;
  readonly referenceId: string;
  readonly recordedDate: string;
  readonly severity: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface S8DepartmentBottleneckRow {
  readonly department: string;
  readonly openTasks: number;
  readonly overdueTasks: number;
  readonly onHoldTasks: number;
  readonly highPriorityTasks: number;
  readonly completedTasks: number;
  readonly avgAgingDays: number;
  readonly bottleneckSeverity: 'Critical' | 'Elevated' | 'Balanced';
}

export interface S8MetricDependencyNotice {
  readonly metricKey:
    | 'qualifications'
    | 'programmes'
    | 'resources'
    | 'bottlenecks'
    | 'assessments'
    | 'evidence'
    | 'classes_attendance';
  readonly available: boolean;
  readonly missingDependency: string | null;
  readonly missingDependencyAr: string | null;
}

export interface S8ReportSnapshot {
  readonly generatedForDate: string;
  readonly dataOrigin: S8DataOrigin;
  readonly datasetLabel: string;
  readonly availableCollectionsCount: number;
  readonly unavailableCollections: readonly string[];
  readonly metricDependencies: readonly S8MetricDependencyNotice[];
  readonly dataQualityWarnings: readonly string[];
  readonly dataQualityWarningsAr: readonly string[];
  readonly kpis: {
    readonly totalCrewFiltered: number;
    readonly activeCrewCount: number;
    readonly eligibleCrewCount: number | null;
    readonly complianceRatePct: number | null;
    readonly expiredItemsCount: number | null;
    readonly expiring30Count: number | null;
    readonly expiring60Count: number | null;
    readonly expiring90Count: number | null;
    readonly openTasksCount: number | null;
    readonly overdueTasksCount: number | null;
    readonly onHoldTasksCount: number | null;
    readonly programmeAvgCompletionPct: number | null;
    readonly instructorTotalHours: number;
    readonly resourceAvgUtilisationPct: number | null;
    readonly assessmentPassRatePct: number | null;
    readonly remedialRequiredCount: number | null;
    readonly evidenceGapCount: number | null;
    readonly activeSessionsCount: number;
    readonly cancelledSessionsCount: number;
    readonly rescheduledSessionsCount: number;
    readonly incompleteSessionsCount: number;
  };
  readonly crewComplianceRows: readonly S8CrewComplianceRow[];
  readonly expiryRows: readonly S8ExpiryRow[];
  readonly expiryBuckets: Readonly<Record<S8ExpiryWindowBucket, number>>;
  readonly taskRows: readonly S8TaskRecord[];
  readonly taskViewRows: readonly S8TaskViewRow[];
  readonly classRows: readonly S8ClassProgressRow[];
  readonly sessionRows: readonly S8SessionAttendanceRow[];
  readonly departmentBottlenecks: readonly S8DepartmentBottleneckRow[];
  readonly programmeRows: readonly S8ProgrammeProgressRow[];
  readonly instructorRows: readonly S8InstructorWorkloadRow[];
  readonly resourceRows: readonly S8ResourceUtilisationRow[];
  readonly fssPendingRequests: readonly S8FssReqRecord[];
  readonly assessmentRows: readonly S8AssessmentResultRecord[];
  readonly remedialRows: readonly S8AssessmentResultRecord[];
  readonly evidenceGapRows: readonly S8EvidenceGapRow[];
}
