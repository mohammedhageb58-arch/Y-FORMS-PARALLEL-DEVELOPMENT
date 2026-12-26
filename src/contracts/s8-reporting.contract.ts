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

export type S8ReportDomainId =
  | 'overview'
  | 'crew_compliance'
  | 'expirations'
  | 'tasks_bottlenecks'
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

export interface S8TaskRecord {
  readonly id: string;
  readonly title: string;
  readonly titleAr?: string;
  readonly kind?: string;
  readonly department: string;
  readonly crewId?: string;
  readonly crewDisplay?: string;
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
}

export interface S8SessionRecord {
  readonly id: string;
  readonly date: string;
  readonly start: string;
  readonly end: string;
  readonly room: string;
  readonly course: string;
  readonly instructor: string;
  readonly trainees: number;
  readonly fleet?: string;
  readonly status?: 'Scheduled' | 'Completed' | 'Cancelled' | string;
  readonly resourceType?: 'Classroom' | 'FSS_Simulator' | 'VACBI' | string;
}

export interface S8RoomRecord {
  readonly id: string;
  readonly name: string;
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
  readonly crew: readonly S8CrewRecord[];
  readonly assignments: readonly S8AssignmentRecord[];
  readonly trainingRecords: readonly S8TrainingRecord[];
  readonly evidence: readonly S8EvidenceRecord[];
  readonly qualStates: readonly S8QualStateRecord[];
  readonly tasks: readonly S8TaskRecord[];
  readonly courses: ReadonlyArray<{ id?: string; code: string; name: string; validity?: string }>;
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
  readonly fleet: string;
  readonly department: string;
  readonly category: S8CrewCategory;
  readonly status: string;
  readonly searchQuery: string;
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

export interface S8InstructorWorkloadRow {
  readonly instructorName: string;
  readonly sessionsCount: number;
  readonly scheduledHours: number;
  readonly totalTrainees: number;
  readonly evaluationsCount: number;
  readonly failedEvaluationsCount: number;
  readonly workloadLevel: 'Normal' | 'High' | 'Overloaded';
  readonly primaryCourses: readonly string[];
}

export interface S8ResourceUtilisationRow {
  readonly resourceName: string;
  readonly resourceType: 'Classroom' | 'FSS_Simulator' | 'VACBI';
  readonly sessionsCount: number;
  readonly bookedHours: number;
  readonly capacityHours: number | null;
  readonly utilisationPct: number | null;
  readonly avgSeatFillPct: number | null;
  readonly traineesHosted: number;
  readonly missingReason: string | null;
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
  readonly metricKey: 'qualifications' | 'programmes' | 'resources' | 'bottlenecks' | 'assessments' | 'evidence';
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
  };
  readonly crewComplianceRows: readonly S8CrewComplianceRow[];
  readonly expiryRows: readonly S8ExpiryRow[];
  readonly expiryBuckets: Readonly<Record<S8ExpiryWindowBucket, number>>;
  readonly taskRows: readonly S8TaskRecord[];
  readonly departmentBottlenecks: readonly S8DepartmentBottleneckRow[];
  readonly programmeRows: readonly S8ProgrammeProgressRow[];
  readonly instructorRows: readonly S8InstructorWorkloadRow[];
  readonly resourceRows: readonly S8ResourceUtilisationRow[];
  readonly fssPendingRequests: readonly S8FssReqRecord[];
  readonly assessmentRows: readonly S8AssessmentResultRecord[];
  readonly remedialRows: readonly S8AssessmentResultRecord[];
  readonly evidenceGapRows: readonly S8EvidenceGapRow[];
}
