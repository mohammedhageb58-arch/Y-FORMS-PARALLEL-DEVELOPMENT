import type { S8Locale, S8ReportDomainId } from '../../contracts/s8-reporting.contract.ts';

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
    readonly category: string;
    readonly status: string;
    readonly dateFrom: string;
    readonly dateTo: string;
    readonly all: string;
    readonly flight: string;
    readonly cabin: string;
    readonly ground: string;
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
    readonly noRecords: string;
  };
  readonly taskWorkspace: {
    readonly workspaceHeading: string;
    readonly deliverableLabel: string;
    readonly subjectLabel: string;
    readonly crewLabel: string;
    readonly departmentalScope: string;
    readonly departmentLabel: string;
    readonly dueDateLabel: string;
    readonly workflowStatusLabel: string;
    readonly scheduleStateLabel: string;
    readonly priorityLabel: string;
    readonly originLabel: string;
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
    viewportDesktop: 'Desktop 1440px',
    viewportTablet: 'iPad 820px',
    viewportMobile: 'iPhone 390px',
    stateModeLabel: 'Workspace Mode',
    statePopulated: 'Synthetic Demo',
    stateLoading: 'Loading',
    stateEmpty: 'Empty',
    stateError: 'Error',
    statePartialUnavailable: 'Live-Partial (Missing S4/S5)',
    filters: {
      searchPlaceholder: 'Search crew ID, course, instructor, task...',
      fleet: 'Fleet',
      department: 'Department',
      category: 'Crew Category',
      status: 'Readiness',
      dateFrom: 'From',
      dateTo: 'To',
      all: 'All',
      flight: 'Flight Deck',
      cabin: 'Cabin Crew',
      ground: 'Ground / Dispatch',
    },
    nav: {
      overview: 'Executive Overview',
      crew_compliance: 'Crew Qualifications',
      expirations: 'Expiring & Expired',
      tasks_bottlenecks: 'Tasks & Overdue',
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
    states: {
      loadingTitle: 'Aggregating Operational Snapshot',
      loadingBody: 'Validating crew assignments, qualification expiries, sessions, and evidence records.',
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
      noRecords: 'No records in this view',
    },
    taskWorkspace: {
      workspaceHeading: 'Task Workspace',
      deliverableLabel: 'Expected Deliverable',
      subjectLabel: 'Training / Compliance Subject',
      crewLabel: 'Affected / Responsible Crew',
      departmentalScope: 'Departmental Deliverable (No Individual Crew)',
      departmentLabel: 'Department',
      dueDateLabel: 'Due Date',
      workflowStatusLabel: 'Workflow Status',
      scheduleStateLabel: 'Schedule State',
      priorityLabel: 'Priority',
      originLabel: 'Source Origin',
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
    viewportDesktop: 'سطح المكتب 1440px',
    viewportTablet: 'آيباد 820px',
    viewportMobile: 'آيفون 390px',
    stateModeLabel: 'حالة البيانات',
    statePopulated: 'بيانات اصطناعية',
    stateLoading: 'جار التحميل',
    stateEmpty: 'فارغ',
    stateError: 'خطأ',
    statePartialUnavailable: 'مصادر غير متوفرة',
    filters: {
      searchPlaceholder: 'ابحث برقم الموظف، الدورة، المدرب، المهمة...',
      fleet: 'الأسطول',
      department: 'الإدارة',
      category: 'فئة الطاقم',
      status: 'الجاهزية',
      dateFrom: 'من',
      dateTo: 'إلى',
      all: 'الكل',
      flight: 'طاقم القيادة',
      cabin: 'طاقم الضيافة',
      ground: 'العمليات الأرضية والترحيل',
    },
    nav: {
      overview: 'الملخص التنفيذي',
      crew_compliance: 'أهلية الطاقم',
      expirations: 'المؤهلات المنتهية والقريبة',
      tasks_bottlenecks: 'المهام والمتأخرات',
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
    states: {
      loadingTitle: 'جاري تجميع اللقطة التشغيلية',
      loadingBody: 'يتم التحقق من تعيينات الطاقم وصلاحية المؤهلات والجلسات وسجلات الأدلة.',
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
      noRecords: 'لا توجد سجلات في هذا العرض',
    },
    taskWorkspace: {
      workspaceHeading: 'تفاصيل ومهام التنفيذ',
      deliverableLabel: 'المخرج المتوقع',
      subjectLabel: 'الموضوع التدريبي / التنظيمي',
      crewLabel: 'فرد الطاقم المعني',
      departmentalScope: 'مخرج إداري (دون ارتباط بفرد طاقم محدد)',
      departmentLabel: 'الإدارة المسؤولة',
      dueDateLabel: 'تاريخ الاستحقاق',
      workflowStatusLabel: 'حالة سير العمل',
      scheduleStateLabel: 'حالة الجدولة',
      priorityLabel: 'الأولوية',
      originLabel: 'مصدر المهمة',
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
