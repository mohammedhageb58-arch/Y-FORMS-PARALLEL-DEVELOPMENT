import type { S8DateFilterScope, S8Locale, S8ReportDomainId } from '../../contracts/s8-reporting.contract.ts';

export interface S8Dictionary {
  readonly appBrand: string;
  readonly workspaceTitle: string;
  readonly syntheticBadgeText: string;
  readonly livePartialText: string;
  readonly asOfLabel: string;
  readonly langToggleLabel: string;
  readonly exportCsv: string;
  readonly printReport: string;
  readonly resetFilters: string;
  readonly drillDownTitle: string;
  readonly closePanel: string;
  readonly backToReport: string;
  readonly viewportDesktop: string;
  readonly viewportTablet: string;
  readonly viewportMobile: string;
  readonly stateModeLabel: string;
  readonly statePopulated: string;
  readonly stateLoading: string;
  readonly stateEmpty: string;
  readonly stateError: string;
  readonly statePartialUnavailable: string;
  readonly filters: {
    readonly searchPlaceholder: string;
    readonly fleet: string;
    readonly department: string;
    readonly course: string;
    readonly classBatch: string;
    readonly category: string;
    readonly status: string;
    readonly dateScope: string;
    readonly dateFrom: string;
    readonly dateTo: string;
    readonly all: string;
    readonly flight: string;
    readonly cabin: string;
    readonly ground: string;
    readonly activeFiltersEmptyHint: string;
    readonly dateScopes: Readonly<Record<S8DateFilterScope, string>>;
  };
  readonly nav: Readonly<Record<S8ReportDomainId, string>>;
  readonly kpis: {
    readonly complianceRate: string;
    readonly activeCrew: string;
    readonly expiredItems: string;
    readonly expiringSoon: string;
    readonly openTasks: string;
    readonly overdueTasks: string;
    readonly programmeProgress: string;
    readonly instructorHours: string;
    readonly resourceUtilisation: string;
    readonly assessmentPassRate: string;
    readonly remedialCount: string;
    readonly evidenceGaps: string;
    readonly activeProgrammesSuffix: string;
    readonly activeInstructorsSuffix: string;
    readonly facilitiesSuffix: string;
    readonly evidenceGapsDetail: string;
    readonly onHoldLabel: string;
  };
  readonly statuses: {
    readonly ELIGIBLE: string;
    readonly EXPIRING_SOON: string;
    readonly EXPIRED: string;
    readonly AWAITING_EVIDENCE: string;
    readonly INELIGIBLE: string;
    readonly Normal: string;
    readonly High: string;
    readonly Overloaded: string;
    readonly Critical: string;
    readonly Elevated: string;
    readonly Balanced: string;
    readonly UNVERIFIED_EVIDENCE: string;
    readonly REJECTED_EVIDENCE: string;
    readonly MISSING_EVIDENCE: string;
    readonly PENDING_APPROVAL: string;
    readonly ORPHAN_REFERENCE: string;
  };
  readonly assessmentOutcomes: {
    readonly PASS: string;
    readonly FAIL: string;
    readonly REMEDIAL_REQUIRED: string;
    readonly INCOMPLETE: string;
  };
  readonly verificationStates: {
    readonly VERIFIED: string;
    readonly REJECTED: string;
    readonly PENDING_VERIFICATION: string;
    readonly NO_EVIDENCE: string;
    readonly LEGACY_UNVERIFIED: string;
  };
  readonly resourceTypes: {
    readonly Classroom: string;
    readonly FSS_Simulator: string;
    readonly VACBI: string;
  };
  readonly sessionStatuses: {
    readonly Scheduled: string;
    readonly Completed: string;
    readonly Cancelled: string;
    readonly Rescheduled: string;
    readonly Requested: string;
  };
  readonly taskOrigins: {
    readonly RULES_ENGINE: string;
    readonly BRAIN: string;
    readonly manual: string;
    readonly Unspecified: string;
  };
  readonly states: {
    readonly loadingTitle: string;
    readonly loadingBody: string;
    readonly emptyTitle: string;
    readonly emptyBody: string;
    readonly errorTitle: string;
    readonly errorBody: string;
    readonly unavailableTitle: string;
    readonly unavailableBody: string;
    readonly retryAction: string;
    readonly dataUnavailableValue: string;
  };
  readonly sections: {
    readonly expiryWindowsTitle: string;
    readonly fleetReadinessTitle: string;
    readonly bottleneckSummaryTitle: string;
    readonly fssRequestsTitle: string;
    readonly remedialQueueTitle: string;
    readonly classesSummaryTitle: string;
    readonly sessionsAttendanceTitle: string;
    readonly noRecords: string;
    readonly departmentsCountSuffix: string;
    readonly crewRecordsCountSuffix: string;
    readonly sortedByDaysSuffix: string;
    readonly scheduledHoursSuffix: string;
    readonly averageUtilPrefix: string;
    readonly remedialSubtitleSuffix: string;
    readonly passRatePrefix: string;
    readonly assessmentsUnit: string;
    readonly gapsSubtitleSuffix: string;
    readonly departmentsRankedSuffix: string;
    readonly overdueMetaSuffix: string;
  };
  readonly taskWorkspace: {
    readonly workspaceHeading: string;
    readonly operationalContextHeading: string;
    readonly traceabilityHeading: string;
    readonly priorityAHeading: string;
    readonly priorityBHeading: string;
    readonly priorityCHeading: string;
    readonly priorityDHeading: string;
    readonly scopeLabel: string;
    readonly actionTypeLabel: string;
    readonly actionPurposeFollowup: string;
    readonly actionPurposeNew: string;
    readonly actionPurposeAdmin: string;
    readonly whatToDoLabel: string;
    readonly deliverableLabel: string;
    readonly evidenceStateLabel: string;
    readonly subjectLabel: string;
    readonly courseLabel: string;
    readonly courseIdentityLabel: string;
    readonly classBatchLabel: string;
    readonly classStatusLabel: string;
    readonly sessionLabel: string;
    readonly sessionDateLabel: string;
    readonly trainingDateLabel: string;
    readonly originalSessionDateLabel: string;
    readonly locationRoomLabel: string;
    readonly instructorLabel: string;
    readonly rosterLabel: string;
    readonly attendanceLabel: string;
    readonly crewLabel: string;
    readonly departmentalScope: string;
    readonly departmentLabel: string;
    readonly dueDateLabel: string;
    readonly completedAtLabel: string;
    readonly workflowStatusLabel: string;
    readonly scheduleStateLabel: string;
    readonly priorityLabel: string;
    readonly originLabel: string;
    readonly sourceRefLabel: string;
    readonly linkedEvidenceLabel: string;
    readonly linkedAssessmentLabel: string;
    readonly linkedFssLabel: string;
    readonly auditHistoryLabel: string;
    readonly auditEmptyLabel: string;
    readonly unassignedLabel: string;
    readonly notApplicableLabel: string;
    readonly missingInSourceLabel: string;
    readonly crewTag: string;
    readonly deptTag: string;
  };
  readonly crewStatus: {
    readonly summaryFilterAll: string;
    readonly summaryFilterValid: string;
    readonly summaryFilterExpiring: string;
    readonly summaryFilterExpired: string;
    readonly summaryFilterPending: string;
    readonly itemsSectionTitle: string;
    readonly noticesSectionTitle: string;
    readonly noMatchingItems: string;
    readonly missingWhatLabel: string;
    readonly reasonLabel: string;
    readonly nextActionLabel: string;
    readonly completedDateLabel: string;
    readonly expiryDateLabel: string;
    readonly docRefLabel: string;
    readonly openLinkedTaskLabel: string;
    readonly lifecycleStates: {
      readonly TRAINING_NOT_COMPLETED: string;
      readonly COMPLETED_EVIDENCE_MISSING: string;
      readonly EVIDENCE_SUBMITTED_PENDING: string;
      readonly VERIFIED_VALID: string;
      readonly VERIFIED_EXPIRING: string;
      readonly VERIFIED_EXPIRED: string;
      readonly NOT_ASSESSED_OR_NA: string;
    };
  };
  readonly rosters: {
    readonly classAll: string;
    readonly classFull: string;
    readonly classPartial: string;
    readonly classZero: string;
    readonly progAll: string;
    readonly progCompleted: string;
    readonly progInProgress: string;
    readonly progNotStarted: string;
    readonly sessionsAttendedSuffix: string;
    readonly pendingSessionsLabel: string;
  };
  readonly taskStates: {
    readonly OVERDUE: string;
    readonly OPEN: string;
    readonly ON_HOLD: string;
    readonly DONE: string;
  };
  readonly taskWorkflowStatuses: {
    readonly Open: string;
    readonly Pending: string;
    readonly 'On Hold': string;
    readonly Done: string;
    readonly Superseded: string;
  };
  readonly taskPriorities: {
    readonly high: string;
    readonly normal: string;
    readonly low: string;
  };
}

export const S8_I18N: Readonly<Record<S8Locale, S8Dictionary>> = {
  en: {
    appBrand: 'Y-FORMS Intelligence',
    workspaceTitle: 'Operational Intelligence & Training Reporting',
    syntheticBadgeText: 'Synthetic Demonstration Data · Not Live Airline Records',
    livePartialText: 'Read-Only Adapter · Partial Live Collection Coverage',
    asOfLabel: 'As of',
    langToggleLabel: 'العربية (RTL)',
    exportCsv: 'Export CSV',
    printReport: 'Print Summary',
    resetFilters: 'Reset Filters',
    drillDownTitle: 'Record Inspection',
    closePanel: 'Close',
    backToReport: 'Back to Report',
    viewportDesktop: 'Desktop 1440px',
    viewportTablet: 'iPad 820px',
    viewportMobile: 'iPhone 390px',
    stateModeLabel: 'Workspace Mode',
    statePopulated: 'Synthetic Demo',
    stateLoading: 'Loading',
    stateEmpty: 'Empty',
    stateError: 'Error',
    statePartialUnavailable: 'Live-Partial (Incomplete Sources)',
    filters: {
      searchPlaceholder: 'Search crew ID, course, class, session, instructor, task...',
      fleet: 'Fleet',
      department: 'Department',
      course: 'Course',
      classBatch: 'Class / Batch',
      category: 'Crew Category',
      status: 'Status / Readiness',
      dateScope: 'Date Filter Applies To',
      dateFrom: 'From',
      dateTo: 'To',
      all: 'All',
      flight: 'Flight Deck',
      cabin: 'Cabin Crew',
      ground: 'Ground / Dispatch',
      activeFiltersEmptyHint: 'No records match the active filter combination. Reset filters to view all operational records.',
      dateScopes: {
        ALL_RELEVANT: 'Tasks, Sessions & Assessments',
        TASK_DEADLINE: 'Task Deadlines Only',
        SESSION_DATE: 'Training Session Dates',
        ASSESSMENT_DATE: 'Assessment Dates',
        EXPIRY_DATE: 'Qualification Expiry Dates',
      },
    },
    nav: {
      overview: 'Executive Overview',
      crew_compliance: 'Crew Qualifications',
      expirations: 'Expiring & Expired',
      tasks_bottlenecks: 'Tasks & Overdue',
      sessions_attendance: 'Classes & Attendance',
      programmes: 'Training Programmes',
      instructors: 'Instructor Workload',
      resources: 'Simulators & Rooms',
      assessments: 'Assessments & Remedial',
      evidence_gaps: 'Evidence Gaps',
      departments: 'Department Bottlenecks',
    },
    kpis: {
      complianceRate: 'Qualification Readiness',
      activeCrew: 'Active Crew Filtered',
      expiredItems: 'Expired Items',
      expiringSoon: 'Expiring (1–90 Days)',
      openTasks: 'Open Tasks',
      overdueTasks: 'Overdue Tasks',
      programmeProgress: 'Programme Completion',
      instructorHours: 'Instructor Hours',
      resourceUtilisation: 'Resource Utilisation',
      assessmentPassRate: 'Assessment Pass Rate',
      remedialCount: 'Remedial Queue',
      evidenceGaps: 'Evidence & Record Gaps',
      activeProgrammesSuffix: 'active programmes',
      activeInstructorsSuffix: 'active instructors',
      facilitiesSuffix: 'facilities / simulators',
      evidenceGapsDetail: 'Missing, unverified, rejected, or orphan items',
      onHoldLabel: 'On Hold',
    },
    statuses: {
      ELIGIBLE: 'Eligible',
      EXPIRING_SOON: 'Expiring Soon',
      EXPIRED: 'Expired',
      AWAITING_EVIDENCE: 'Awaiting Evidence',
      INELIGIBLE: 'Ineligible / Suspended',
      Normal: 'Normal',
      High: 'High Load',
      Overloaded: 'Overloaded',
      Critical: 'Critical Bottleneck',
      Elevated: 'Elevated Load',
      Balanced: 'Balanced',
      UNVERIFIED_EVIDENCE: 'Unverified Upload',
      REJECTED_EVIDENCE: 'Rejected Document',
      MISSING_EVIDENCE: 'Missing Evidence',
      PENDING_APPROVAL: 'Pending Approval',
      ORPHAN_REFERENCE: 'Orphaned Crew Link',
    },
    assessmentOutcomes: {
      PASS: 'Pass',
      FAIL: 'Fail',
      REMEDIAL_REQUIRED: 'Remedial Required',
      INCOMPLETE: 'Incomplete',
    },
    verificationStates: {
      VERIFIED: 'Verified Evidence',
      REJECTED: 'Rejected Evidence',
      PENDING_VERIFICATION: 'Pending Verification',
      NO_EVIDENCE: 'Missing Evidence',
      LEGACY_UNVERIFIED: 'Legacy Unverified',
    },
    resourceTypes: {
      Classroom: 'Classroom',
      FSS_Simulator: 'FSS Simulator',
      VACBI: 'VACBI Room',
    },
    sessionStatuses: {
      Scheduled: 'Scheduled',
      Completed: 'Completed',
      Cancelled: 'Cancelled',
      Rescheduled: 'Rescheduled',
      Requested: 'Requested',
    },
    taskOrigins: {
      RULES_ENGINE: 'Rules Engine',
      BRAIN: 'Task Generator',
      manual: 'Manual Entry',
      Unspecified: 'Unspecified Source',
    },
    states: {
      loadingTitle: 'Aggregating Operational Snapshot',
      loadingBody: 'Validating crew assignments, qualification expiries, classes, sessions, and evidence records.',
      emptyTitle: 'No Matching Operational Records',
      emptyBody: 'No records match the active filter combination or the selected collection is currently empty.',
      errorTitle: 'Snapshot Adapter Error',
      errorBody: 'Unable to parse or reconcile the incoming operational snapshot. Canonical records remain untouched.',
      unavailableTitle: 'Source Collection Unavailable',
      unavailableBody: 'This report section depends on a canonical collection that is absent or unpopulated in this snapshot. Synthetic values are never substituted.',
      retryAction: 'Restore Synthetic Dataset',
      dataUnavailableValue: 'Data unavailable',
    },
    sections: {
      expiryWindowsTitle: 'Qualification Expiry Windows',
      fleetReadinessTitle: 'Crew Readiness Distribution',
      bottleneckSummaryTitle: 'Department Workload & Overdue Aging',
      fssRequestsTitle: 'External Simulator (FSS) Requests',
      remedialQueueTitle: 'Failures & Remedial Action Queue',
      classesSummaryTitle: 'Classes & Multi-Session Batch Progress',
      sessionsAttendanceTitle: 'Scheduled, Rescheduled & Cancelled Sessions',
      noRecords: 'No records match the current view',
      departmentsCountSuffix: 'departments',
      crewRecordsCountSuffix: 'crew records',
      sortedByDaysSuffix: 'records sorted by days remaining',
      scheduledHoursSuffix: 'scheduled hours (active sessions)',
      averageUtilPrefix: 'Average utilisation:',
      remedialSubtitleSuffix: 'failures / retakes / remedial candidates',
      passRatePrefix: 'Pass rate:',
      assessmentsUnit: 'assessments',
      gapsSubtitleSuffix: 'items requiring verification, correction, or orphan resolution',
      departmentsRankedSuffix: 'departments ranked by overdue backlog',
      overdueMetaSuffix: 'overdue',
    },
    taskWorkspace: {
      workspaceHeading: 'Task Identity',
      operationalContextHeading: 'Training Identification',
      traceabilityHeading: 'Technical & Audit Details',
      priorityAHeading: 'Task Identity',
      priorityBHeading: 'Training Identification',
      priorityCHeading: 'Required Action & Evidence',
      priorityDHeading: 'Technical & Audit Details',
      scopeLabel: 'Operational Scope',
      actionTypeLabel: 'Action Type',
      actionPurposeFollowup: 'Evidence Follow-Up (Previously Completed Training)',
      actionPurposeNew: 'New Training Assignment',
      actionPurposeAdmin: 'Operational / Compliance Administration',
      whatToDoLabel: 'What Department Must Do',
      deliverableLabel: 'Expected Deliverable',
      evidenceStateLabel: 'Completion Evidence',
      subjectLabel: 'Training / Compliance Subject',
      courseLabel: 'Course',
      courseIdentityLabel: 'Course Code / Identity',
      classBatchLabel: 'Class / Batch',
      classStatusLabel: 'Class Status',
      sessionLabel: 'Session',
      sessionDateLabel: 'Session Date & Time',
      trainingDateLabel: 'Training Date',
      originalSessionDateLabel: 'Original Date (Before Reschedule)',
      locationRoomLabel: 'Location & Room',
      instructorLabel: 'Instructor / Examiner',
      rosterLabel: 'Trainee Group / Roster',
      attendanceLabel: 'Session Attendance',
      crewLabel: 'Affected Crew Member',
      departmentalScope: 'Departmental Deliverable (No Individual Crew)',
      departmentLabel: 'Responsible Department',
      dueDateLabel: 'Task Deadline',
      completedAtLabel: 'Task Completed On',
      workflowStatusLabel: 'Workflow Status',
      scheduleStateLabel: 'Schedule State',
      priorityLabel: 'Priority',
      originLabel: 'Created By / Origin',
      sourceRefLabel: 'Source Record Reference',
      linkedEvidenceLabel: 'Linked Evidence Record',
      linkedAssessmentLabel: 'Linked Assessment Record',
      linkedFssLabel: 'Linked FSS Request',
      auditHistoryLabel: 'Audit History',
      auditEmptyLabel: 'No prior audit events recorded',
      unassignedLabel: 'Not yet scheduled',
      notApplicableLabel: 'Not applicable',
      missingInSourceLabel: 'Not recorded in source data',
      crewTag: 'Crew',
      deptTag: 'Departmental',
    },
    crewStatus: {
      summaryFilterAll: 'All Items',
      summaryFilterValid: 'Verified Valid',
      summaryFilterExpiring: 'Expiring Soon',
      summaryFilterExpired: 'Expired',
      summaryFilterPending: 'Unverified / Pending',
      itemsSectionTitle: 'Identified Qualifications, Courses & Documents',
      noticesSectionTitle: 'Open Training Actions & Coverage Notes',
      noMatchingItems: 'No underlying qualification items fall in the selected count bucket.',
      missingWhatLabel: 'Missing Item / Evidence',
      reasonLabel: 'Verification Status & Reason',
      nextActionLabel: 'Required Next Action',
      completedDateLabel: 'Completed Date',
      expiryDateLabel: 'Expiry Date',
      docRefLabel: 'Document Ref',
      openLinkedTaskLabel: 'Inspect Linked Task',
      lifecycleStates: {
        TRAINING_NOT_COMPLETED: 'Training Not Completed',
        COMPLETED_EVIDENCE_MISSING: 'Completed — Evidence Missing',
        EVIDENCE_SUBMITTED_PENDING: 'Evidence Submitted — Pending Verification',
        VERIFIED_VALID: 'Verified Valid',
        VERIFIED_EXPIRING: 'Verified — Expiring Soon',
        VERIFIED_EXPIRED: 'Verified — Expired',
        NOT_ASSESSED_OR_NA: 'Not Assessed / Not Applicable',
      },
    },
    rosters: {
      classAll: 'Enrolled Crew',
      classFull: 'Full Attendance',
      classPartial: 'Partial Attendance',
      classZero: 'Zero Attendance',
      progAll: 'Enrolled Cohort',
      progCompleted: 'Completed',
      progInProgress: 'In Progress',
      progNotStarted: 'Not Started',
      sessionsAttendedSuffix: 'completed session(s) attended',
      pendingSessionsLabel: 'Completed session attendance not yet logged',
    },
    taskStates: {
      OVERDUE: 'Overdue',
      OPEN: 'Open',
      ON_HOLD: 'On Hold',
      DONE: 'Done',
    },
    taskWorkflowStatuses: {
      Open: 'Open',
      Pending: 'Pending',
      'On Hold': 'On Hold',
      Done: 'Done',
      Superseded: 'Superseded',
    },
    taskPriorities: {
      high: 'High',
      normal: 'Normal',
      low: 'Low',
    },
  },
  ar: {
    appBrand: 'تقارير Y-FORMS',
    workspaceTitle: 'الذكاء التشغيلي وتقارير التدريب',
    syntheticBadgeText: 'بيانات عرض اصطناعية · ليست سجلات تشغيلية حية',
    livePartialText: 'محول قراءة فقط · تغطية جزئية للمجموعات الحية',
    asOfLabel: 'بتاريخ',
    langToggleLabel: 'English (LTR)',
    exportCsv: 'تصدير CSV',
    printReport: 'طباعة الملخص',
    resetFilters: 'إعادة ضبط المرشحات',
    drillDownTitle: 'تفاصيل السجل',
    closePanel: 'إغلاق',
    backToReport: 'العودة إلى التقرير',
    viewportDesktop: 'سطح المكتب 1440px',
    viewportTablet: 'آيباد 820px',
    viewportMobile: 'آيفون 390px',
    stateModeLabel: 'حالة البيانات',
    statePopulated: 'بيانات اصطناعية',
    stateLoading: 'جار التحميل',
    stateEmpty: 'فارغ',
    stateError: 'خطأ',
    statePartialUnavailable: 'مصادر حية غير مكتملة',
    filters: {
      searchPlaceholder: 'ابحث بالرقم الوظيفي، الدورة، الصف، الجلسة، المدرب، المهمة...',
      fleet: 'الأسطول',
      department: 'الإدارة',
      course: 'الدورة التدريبية',
      classBatch: 'الصف / الدفعة',
      category: 'فئة الطاقم',
      status: 'الحالة / الجاهزية',
      dateScope: 'نطاق تطبيق التاريخ',
      dateFrom: 'من',
      dateTo: 'إلى',
      all: 'الكل',
      flight: 'طاقم القيادة',
      cabin: 'طاقم الضيافة',
      ground: 'العمليات الأرضية والترحيل',
      activeFiltersEmptyHint: 'لا توجد سجلات تطابق مجموعة المرشحات الحالية. أعد ضبط المرشحات لعرض جميع السجلات.',
      dateScopes: {
        ALL_RELEVANT: 'المهام والجلسات والتقييمات',
        TASK_DEADLINE: 'الموعد النهائي للمهمة فقط',
        SESSION_DATE: 'تاريخ الجلسة التدريبية',
        ASSESSMENT_DATE: 'تاريخ التقييم',
        EXPIRY_DATE: 'تاريخ انتهاء الصلاحية',
      },
    },
    nav: {
      overview: 'الملخص التنفيذي',
      crew_compliance: 'أهلية الطاقم',
      expirations: 'المؤهلات المنتهية والقريبة',
      tasks_bottlenecks: 'المهام والمتأخرات',
      sessions_attendance: 'الصفوف والجلسات والحضور',
      programmes: 'تقدم البرامج التدريبية',
      instructors: 'أعباء المدربين والممتحنين',
      resources: 'أجهزة المحاكاة والقاعات',
      assessments: 'نتائج التقييم والإعادة',
      evidence_gaps: 'نواقص الأدلة والسجلات',
      departments: 'اختناقات الإدارات',
    },
    kpis: {
      complianceRate: 'نسبة جاهزية الطاقم',
      activeCrew: 'الطاقم النشط المصفى',
      expiredItems: 'سجلات منتهية الصلاحية',
      expiringSoon: 'قريبة الانتهاء (١–٩٠ يوماً)',
      openTasks: 'المهام المفتوحة',
      overdueTasks: 'المهام المتأخرة',
      programmeProgress: 'إنجاز البرامج التدريبية',
      instructorHours: 'ساعات التدريب المسجلة',
      resourceUtilisation: 'استغلال القاعات والمحاكاة',
      assessmentPassRate: 'نسبة النجاح في التقييم',
      remedialCount: 'قائمة التدريب العلاجي',
      evidenceGaps: 'فجوات الأدلة والسجلات',
      activeProgrammesSuffix: 'برامج تدريبية نشطة',
      activeInstructorsSuffix: 'مدربين / ممتحنين نشطين',
      facilitiesSuffix: 'قاعات وأجهزة محاكاة',
      evidenceGapsDetail: 'أدلة مفقودة أو غير معتمدة أو مرفوضة أو يتيمة',
      onHoldLabel: 'معلقة',
    },
    statuses: {
      ELIGIBLE: 'مؤهل',
      EXPIRING_SOON: 'ينتهي قريباً',
      EXPIRED: 'منتهي الصلاحية',
      AWAITING_EVIDENCE: 'بانتظار الدليل',
      INELIGIBLE: 'غير مؤهل / موقوف',
      Normal: 'طبيعي',
      High: 'ضغط مرتفع',
      Overloaded: 'عبء زائد',
      Critical: 'اختناق حرج',
      Elevated: 'ضغط متزايد',
      Balanced: 'متوازن',
      UNVERIFIED_EVIDENCE: 'دليل غير معتمد',
      REJECTED_EVIDENCE: 'مستند مرفوض',
      MISSING_EVIDENCE: 'دليل مفقود',
      PENDING_APPROVAL: 'بانتظار الاعتماد',
      ORPHAN_REFERENCE: 'رابط طاقم يتيم',
    },
    assessmentOutcomes: {
      PASS: 'ناجح',
      FAIL: 'راسب',
      REMEDIAL_REQUIRED: 'يتطلب تدريباً علاجياً',
      INCOMPLETE: 'غير مكتمل',
    },
    verificationStates: {
      VERIFIED: 'دليل معتمد',
      REJECTED: 'دليل مرفوض',
      PENDING_VERIFICATION: 'بانتظار الاعتماد',
      NO_EVIDENCE: 'دليل مفقود',
      LEGACY_UNVERIFIED: 'سجل قديم غير موثق',
    },
    resourceTypes: {
      Classroom: 'قاعة تدريب',
      FSS_Simulator: 'جهاز محاكاة (FSS)',
      VACBI: 'قاعة VACBI',
    },
    sessionStatuses: {
      Scheduled: 'مجدولة',
      Completed: 'منعقدة / مكتملة',
      Cancelled: 'ملغاة',
      Rescheduled: 'أُعيد جدولتها',
      Requested: 'مطلوبة',
    },
    taskOrigins: {
      RULES_ENGINE: 'محرك القواعد التلقائي',
      BRAIN: 'مولد المهام',
      manual: 'إدخال يدوي',
      Unspecified: 'مصدر غير محدد',
    },
    states: {
      loadingTitle: 'جاري تجميع اللقطة التشغيلية',
      loadingBody: 'يتم التحقق من تعيينات الطاقم وصلاحية المؤهلات والصفوف والجلسات وسجلات الأدلة.',
      emptyTitle: 'لا توجد سجلات مطابقة',
      emptyBody: 'لا تطابق أي سجلات مرشحات البحث الحالية أو أن المجموعة المحددة فارغة حالياً.',
      errorTitle: 'تعذر قراءة محول البيانات',
      errorBody: 'تعذر تحليل اللقطة التشغيلية الواردة. تظل السجلات الأصلية دون أي تعديل.',
      unavailableTitle: 'مصدر البيانات غير متوفر',
      unavailableBody: 'يعتمد هذا التقرير على مجموعة بيانات غير متوفرة في اللقطة الحالية. لا يتم استبدالها بأرقام افتراضية.',
      retryAction: 'استعادة البيانات الاصطناعية',
      dataUnavailableValue: 'البيانات غير متوفرة',
    },
    sections: {
      expiryWindowsTitle: 'نوافذ انتهاء الصلاحية',
      fleetReadinessTitle: 'توزيع جاهزية الطاقم',
      bottleneckSummaryTitle: 'أعباء الإدارات وتقادم المتأخرات',
      fssRequestsTitle: 'طلبات أجهزة المحاكاة الخارجية',
      remedialQueueTitle: 'حالات الرسوب والتدريب العلاجي',
      classesSummaryTitle: 'الصفوف والدفعات متعددة الجلسات',
      sessionsAttendanceTitle: 'سجل الجلسات (المنعقدة والمؤجلة والملغاة)',
      noRecords: 'لا توجد سجلات تطابق العرض الحالي',
      departmentsCountSuffix: 'إدارات',
      crewRecordsCountSuffix: 'سجلات طاقم',
      sortedByDaysSuffix: 'سجلاً مرتبة حسب الأيام المتبقية',
      scheduledHoursSuffix: 'ساعات مجدولة (للجلسات النشطة)',
      averageUtilPrefix: 'متوسط الاستغلال:',
      remedialSubtitleSuffix: 'حالات رسوب / إعادة / تدريب علاجي',
      passRatePrefix: 'نسبة النجاح:',
      assessmentsUnit: 'تقييمات',
      gapsSubtitleSuffix: 'بنود تتطلب اعتماداً أو استبدالاً أو معالجة مرجع مفقود',
      departmentsRankedSuffix: 'إدارات مرتبة حسب تراكم المتأخرات',
      overdueMetaSuffix: 'متأخرة',
    },
    taskWorkspace: {
      workspaceHeading: 'هوية المهمة',
      operationalContextHeading: 'بيانات التدريب المرتبط',
      traceabilityHeading: 'التفاصيل التقنية وسجل التدقيق',
      priorityAHeading: 'هوية المهمة',
      priorityBHeading: 'بيانات التدريب المرتبط',
      priorityCHeading: 'الإجراء المطلوب والدليل',
      priorityDHeading: 'التفاصيل التقنية وسجل التدقيق',
      scopeLabel: 'النطاق التشغيلي للمهمة',
      actionTypeLabel: 'نوع الإجراء',
      actionPurposeFollowup: 'متابعة دليل تدريب مكتمل مسبقاً',
      actionPurposeNew: 'تكليف بتدريب جديد',
      actionPurposeAdmin: 'إجراء تشغيلي / تنظيمي',
      whatToDoLabel: 'المطلوب من الإدارة تنفيذه',
      deliverableLabel: 'المخرج المتوقع',
      evidenceStateLabel: 'حالة دليل الإتمام',
      subjectLabel: 'الموضوع التدريبي / التنظيمي',
      courseLabel: 'الدورة التدريبية',
      courseIdentityLabel: 'رمز وهوية الدورة',
      classBatchLabel: 'الصف / الدفعة التدريبية',
      classStatusLabel: 'حالة الصف / الدفعة',
      sessionLabel: 'الجلسة المحددة',
      sessionDateLabel: 'تاريخ ووقت الجلسة الفعلي',
      trainingDateLabel: 'تاريخ التدريب',
      originalSessionDateLabel: 'التاريخ الأصلي قبل التأجيل',
      locationRoomLabel: 'الموقع والقاعة',
      instructorLabel: 'المدرب / الممتحن',
      rosterLabel: 'مجموعة المتدربين / القائمة الاسمية',
      attendanceLabel: 'حالة الحضور',
      crewLabel: 'فرد الطاقم المعني',
      departmentalScope: 'مخرج إداري (دون ارتباط بفرد طاقم محدد)',
      departmentLabel: 'الإدارة المسؤولة',
      dueDateLabel: 'الموعد النهائي للمهمة',
      completedAtLabel: 'تاريخ إتمام المهمة الإدارية',
      workflowStatusLabel: 'حالة سير العمل',
      scheduleStateLabel: 'حالة الجدولة',
      priorityLabel: 'الأولوية',
      originLabel: 'مصدر المهمة',
      sourceRefLabel: 'مرجع السجل المصدري',
      linkedEvidenceLabel: 'سجل الدليل المرتبط',
      linkedAssessmentLabel: 'سجل التقييم المرتبط',
      linkedFssLabel: 'طلب المحاكاة الخارجي المرتبط',
      auditHistoryLabel: 'سجل التدقيق',
      auditEmptyLabel: 'لا توجد أحداث تدقيق سابقة مسجلة',
      unassignedLabel: 'غير مجدول بعد',
      notApplicableLabel: 'لا ينطبق',
      missingInSourceLabel: 'غير مسجل في البيانات المصدرية',
      crewTag: 'فردي',
      deptTag: 'إداري',
    },
    crewStatus: {
      summaryFilterAll: 'جميع البنود',
      summaryFilterValid: 'ساري موثق',
      summaryFilterExpiring: 'ينتهي قريباً',
      summaryFilterExpired: 'منتهي',
      summaryFilterPending: 'غير موثق / معلق',
      itemsSectionTitle: 'المؤهلات والدورات والمستندات المحددة',
      noticesSectionTitle: 'إجراءات التدريب المفتوحة وملاحظات التغطية',
      noMatchingItems: 'لا توجد بنود تأهيل تطابق التصنيف المحدد.',
      missingWhatLabel: 'البند / الدليل المفقود',
      reasonLabel: 'حالة التحقق والسبب',
      nextActionLabel: 'الإجراء التالي المطلوب',
      completedDateLabel: 'تاريخ الإتمام',
      expiryDateLabel: 'تاريخ الانتهاء',
      docRefLabel: 'مرجع المستند',
      openLinkedTaskLabel: 'فتح المهمة المرتبطة',
      lifecycleStates: {
        TRAINING_NOT_COMPLETED: 'التدريب غير مكتمل',
        COMPLETED_EVIDENCE_MISSING: 'مكتمل — الدليل مفقود',
        EVIDENCE_SUBMITTED_PENDING: 'دليل مرفوع — بانتظار الاعتماد',
        VERIFIED_VALID: 'معتمد وساري المفعول',
        VERIFIED_EXPIRING: 'معتمد — ينتهي قريباً',
        VERIFIED_EXPIRED: 'معتمد — منتهي الصلاحية',
        NOT_ASSESSED_OR_NA: 'غير مقيم / لا ينطبق',
      },
    },
    rosters: {
      classAll: 'المسجلون',
      classFull: 'حضور كامل',
      classPartial: 'حضور جزئي',
      classZero: 'غائب',
      progAll: 'المنتسبون',
      progCompleted: 'مكتمل',
      progInProgress: 'قيد التنفيذ',
      progNotStarted: 'لم يبدأ',
      sessionsAttendedSuffix: 'جلسات مكتملة تم حضورها',
      pendingSessionsLabel: 'لم يُسجل حضور الجلسات المكتملة بعد',
    },
    taskStates: {
      OVERDUE: 'متأخرة',
      OPEN: 'مفتوحة',
      ON_HOLD: 'معلقة',
      DONE: 'مكتملة',
    },
    taskWorkflowStatuses: {
      Open: 'مفتوحة',
      Pending: 'قيد الانتظار',
      'On Hold': 'معلقة',
      Done: 'منجزة',
      Superseded: 'مستبدلة',
    },
    taskPriorities: {
      high: 'عالية',
      normal: 'عادية',
      low: 'منخفضة',
    },
  },
};
