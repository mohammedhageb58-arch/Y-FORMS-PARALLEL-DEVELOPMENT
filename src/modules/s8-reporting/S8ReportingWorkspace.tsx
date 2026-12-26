import { useEffect, useMemo, useState } from 'react';
import type {
  S8AssessmentResultRecord,
  S8CrewComplianceRow,
  S8DepartmentBottleneckRow,
  S8EvidenceGapRow,
  S8ExpiryRow,
  S8FilterState,
  S8InputDataset,
  S8InstructorWorkloadRow,
  S8Locale,
  S8ProgrammeProgressRow,
  S8ReportDomainId,
  S8ResourceUtilisationRow,
  S8TaskRecord,
} from '../../contracts/s8-reporting.contract.ts';
import syntheticRaw from '../../fixtures/s8.reporting.synthetic.json';
import { normalizeYFormsSnapshot } from './adapter.ts';
import {
  buildCsvDocument,
  computeS8Report,
  DEFAULT_S8_FILTERS,
  formatS8TaskWorkspaceHeadline,
  getTaskDueState,
} from './engine.ts';
import { S8_I18N } from './i18n.ts';
import { S8BarChart } from './components/S8BarChart.tsx';
import { S8DataTable, type S8Column } from './components/S8DataTable.tsx';
import { S8DrillDownDrawer, type S8DrillDownDetail } from './components/S8DrillDownDrawer.tsx';
import { S8FilterBar } from './components/S8FilterBar.tsx';
import { S8KpiStrip, type S8KpiItem } from './components/S8KpiStrip.tsx';
import { S8StateNotice } from './components/S8StateNotice.tsx';

export type S8ViewportPreview = 'desktop' | 'tablet' | 'mobile';
export type S8WorkspaceMode = 'synthetic_demo' | 'live_partial' | 'loading' | 'empty' | 'error';

export interface S8ReportingWorkspaceProps {
  /** Optional external dataset provided by host adapter (defaults to explicit synthetic demo). */
  readonly initialDataset?: S8InputDataset;
  readonly initialLocale?: S8Locale;
}

const DOMAIN_ORDER: readonly S8ReportDomainId[] = [
  'overview',
  'crew_compliance',
  'expirations',
  'tasks_bottlenecks',
  'programmes',
  'instructors',
  'resources',
  'assessments',
  'evidence_gaps',
  'departments',
];

/**
 * Simulated partial canonical Y-FORMS snapshot matching the schema gaps observed
 * in qa/s4/production/yforms_crew_ui_build.html (no programmes, unverified creds,
 * null room dailyAvailableHours, missing S5 department/SLA attribution).
 * Strictly contains zero synthetic fallback numbers in live KPI calculations.
 */
function buildSimulatedLivePartialInput(): Record<string, unknown> {
  return {
    _synthetic: false,
    datasetLabel: 'Live Adapter Simulation (Unfinished S4/S5 Canonical Schema)',
    datasetLabelAr: 'محاكاة المحول الحي (جداول S4/S5 غير مكتملة)',
    asOfDate: '2026-12-26',
    fleets: [
      { id: 'fl1', code: 'A320', name: 'Airbus A320', active: 'Yes' },
      { id: 'fl2', code: 'A330', name: 'Airbus A330', active: 'Yes' },
    ],
    crew: [
      {
        id: 'LIVE-PROBE-1',
        staffId: 'SYN-LIVE-01',
        name: 'Simulated Canonical Crew Record',
        nameAr: 'سجل طاقم حي افتراضي (غير موثق)',
        rank: 'CAPT',
        group: 'Flight',
        fleet: 'A320',
        status: 'Active',
        creds: [{ name: 'Class 1 Medical', expiry: '2027-03-01' }],
      },
    ],
    rooms: [{ id: 'rm1', name: 'Classroom 1', capacity: 20 }],
    venues: [{ id: 'vn1', name: 'External FSS Venue', type: 'Simulator (FSS) centre', capacity: null }],
    sessions: [
      {
        id: 'ses1',
        date: '2026-12-27',
        start: '08:00',
        end: '12:00',
        room: 'Classroom 1',
        course: 'A320 Recurrent Ground',
        instructor: 'Instructor Pending S4 Link',
        trainees: 10,
        fleet: 'A320',
      },
    ],
    programmes: [],
    trainingRecords: [],
    evidence: [],
    qualStates: [],
    tasks: [],
    testResults: [],
  };
}

export function S8ReportingWorkspace({
  initialDataset,
  initialLocale = 'en',
}: S8ReportingWorkspaceProps) {
  const [locale, setLocale] = useState<S8Locale>(initialLocale);
  const [activeDomain, setActiveDomain] = useState<S8ReportDomainId>('overview');
  const [viewport, setViewport] = useState<S8ViewportPreview>('desktop');
  const [workspaceMode, setWorkspaceMode] = useState<S8WorkspaceMode>(
    initialDataset && initialDataset.dataOrigin !== 'synthetic_demo' ? 'live_partial' : 'synthetic_demo',
  );
  const [filters, setFilters] = useState<S8FilterState>(DEFAULT_S8_FILTERS);
  const [drillDown, setDrillDown] = useState<S8DrillDownDetail | null>(null);

  const t = S8_I18N[locale];
  const isRtl = locale === 'ar';
  const isCompactFrame = viewport === 'mobile';

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.dir = isRtl ? 'rtl' : 'ltr';
      document.documentElement.lang = locale;
    }
  }, [isRtl, locale]);

  const activeDataset = useMemo<S8InputDataset | null>(() => {
    if (workspaceMode === 'error') return null;
    if (workspaceMode === 'empty') {
      return normalizeYFormsSnapshot(
        {
          _synthetic: true,
          datasetLabel: 'Empty Operational Snapshot',
          asOfDate: '2026-12-26',
          crew: [],
          trainingRecords: [],
          evidence: [],
          qualStates: [],
          tasks: [],
          sessions: [],
          rooms: [],
          programmes: [],
          testResults: [],
        },
        { dataOrigin: 'synthetic_demo' },
      );
    }
    if (workspaceMode === 'live_partial') {
      if (initialDataset && initialDataset.dataOrigin !== 'synthetic_demo') return initialDataset;
      return normalizeYFormsSnapshot(buildSimulatedLivePartialInput(), {
        dataOrigin: 'partial_adapter',
      });
    }
    return initialDataset ?? normalizeYFormsSnapshot(syntheticRaw, { dataOrigin: 'synthetic_demo' });
  }, [initialDataset, workspaceMode]);

  const report = useMemo(() => {
    if (!activeDataset) return null;
    return computeS8Report(activeDataset, filters);
  }, [activeDataset, filters]);

  const fleets = useMemo(
    () => (activeDataset ? activeDataset.fleets.map((f) => f.code) : []),
    [activeDataset],
  );
  const departments = useMemo(() => {
    if (!activeDataset) return [];
    const set = new Set<string>(activeDataset.departments.map((d) => d.name));
    activeDataset.tasks.forEach((tk) => {
      if (tk.department) set.add(tk.department);
    });
    return [...set];
  }, [activeDataset]);

  const handlePatchFilters = (patch: Partial<S8FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_S8_FILTERS);
  };

  const triggerCsvExport = () => {
    if (!report) return;
    let csv = '';
    if (activeDomain === 'expirations') {
      csv = buildCsvDocument(
        ['Record ID', 'Staff ID', 'Crew Name', 'Rank', 'Fleet', 'Requirement', 'Expiry Date', 'Days Remaining', 'Verification'],
        report.expiryRows.map((r) => [
          r.recordId,
          r.staffId,
          isRtl ? r.crewNameAr : r.crewName,
          r.rank,
          r.fleet,
          r.requirementName,
          r.expiryDate,
          r.daysRemaining ?? '',
          r.verificationState,
        ]),
      );
    } else if (activeDomain === 'tasks_bottlenecks' || activeDomain === 'departments') {
      csv = buildCsvDocument(
        ['Task ID', 'Department', 'Title', 'Status', 'Priority', 'Due Date', 'Done'],
        report.taskRows.map((tk) => [
          tk.id,
          tk.department,
          isRtl && tk.titleAr ? tk.titleAr : tk.title,
          t.taskWorkflowStatuses[tk.status as keyof typeof t.taskWorkflowStatuses] ?? tk.status,
          t.taskPriorities[(tk.priority || tk.pri || 'normal').toLowerCase() as keyof typeof t.taskPriorities] ?? (tk.priority || tk.pri || ''),
          tk.dueDate || tk.due || '',
          tk.done ? 'Yes' : 'No',
        ]),
      );
    } else {
      csv = buildCsvDocument(
        ['Staff ID', 'Name', 'Rank', 'Category', 'Fleet', 'Status', 'Readiness', 'Valid', 'Expiring Soon', 'Expired'],
        report.crewComplianceRows.map((r) => [
          r.staffId,
          isRtl ? r.nameAr : r.name,
          r.rank,
          r.group,
          r.fleet,
          r.crewStatus,
          r.readinessStatus,
          r.validItems,
          r.expiringSoonItems,
          r.expiredItems,
        ]),
      );
    }
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yforms-s8-${activeDomain}-${report.generatedForDate}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const frameWidthClass =
    viewport === 'desktop'
      ? 'max-w-[1440px]'
      : viewport === 'tablet'
        ? 'max-w-[820px]'
        : 'max-w-[390px]';

  const statusTextClass = (code: string) => {
    if (code === 'ELIGIBLE' || code === 'PASS' || code === 'Normal' || code === 'Balanced' || code === 'VERIFIED' || code === 'DONE') {
      return 'text-emerald-700 font-medium';
    }
    if (code === 'EXPIRING_SOON' || code === 'AWAITING_EVIDENCE' || code === 'High' || code === 'Elevated' || code === 'PENDING_VERIFICATION' || code === 'UNVERIFIED_EVIDENCE' || code === 'PENDING_APPROVAL') {
      return 'text-amber-700 font-medium';
    }
    if (code === 'EXPIRED' || code === 'INELIGIBLE' || code === 'FAIL' || code === 'REMEDIAL_REQUIRED' || code === 'Overloaded' || code === 'Critical' || code === 'OVERDUE' || code === 'MISSING_EVIDENCE' || code === 'REJECTED_EVIDENCE' || code === 'ORPHAN_REFERENCE') {
      return 'text-[#D71920] font-semibold';
    }
    return 'text-slate-600';
  };

  const crewColumns: readonly S8Column<S8CrewComplianceRow>[] = [
    { key: 'staffId', header: 'ID', render: (r) => <span className="font-mono-num font-medium text-slate-900">{r.staffId}</span> },
    { key: 'name', header: isRtl ? 'الاسم' : 'Crew Member', render: (r) => isRtl ? r.nameAr : r.name },
    { key: 'rankFleet', header: isRtl ? 'الرتبة / الأسطول' : 'Rank · Fleet', render: (r) => `${r.rank} · ${r.fleet}` },
    { key: 'verified', header: isRtl ? 'مؤهل موثق' : 'Verified', align: 'end', render: (r) => r.validItems },
    { key: 'expiring', header: isRtl ? 'قريب الانتهاء' : 'Expiring', align: 'end', render: (r) => r.expiringSoonItems },
    { key: 'expired', header: isRtl ? 'منتهي' : 'Expired', align: 'end', render: (r) => r.expiredItems },
    {
      key: 'readiness',
      header: isRtl ? 'الجاهزية' : 'Readiness',
      render: (r) => <span className={statusTextClass(r.readinessStatus)}>{t.statuses[r.readinessStatus]}</span>,
    },
  ];

  const expiryColumns: readonly S8Column<S8ExpiryRow>[] = [
    { key: 'crew', header: isRtl ? 'الطاقم' : 'Crew', render: (r) => `${r.staffId} · ${isRtl ? r.crewNameAr : r.crewName}` },
    { key: 'req', header: isRtl ? 'المتطلب' : 'Requirement', render: (r) => r.requirementName },
    { key: 'source', header: isRtl ? 'المصدر' : 'Verification', render: (r) => r.verificationState },
    { key: 'expiry', header: isRtl ? 'تاريخ الانتهاء' : 'Expiry Date', render: (r) => <span className="font-mono-num">{r.expiryDate || '—'}</span> },
    {
      key: 'days',
      header: isRtl ? 'الأيام المتبقية' : 'Days Left',
      align: 'end',
      render: (r) => (
        <span className={r.daysRemaining !== null && r.daysRemaining < 0 ? 'text-[#D71920] font-semibold' : 'text-slate-800'}>
          {r.daysRemaining === null ? '—' : r.daysRemaining}
        </span>
      ),
    },
  ];

  const taskColumns: readonly S8Column<S8TaskRecord>[] = [
    { key: 'dept', header: isRtl ? 'الإدارة' : 'Department', render: (r) => r.department },
    {
      key: 'title',
      header: isRtl ? 'المهمة' : 'Task',
      render: (r) => (
        <span className="block max-w-xl font-medium text-slate-900">
          {isRtl && r.titleAr ? r.titleAr : r.title}
        </span>
      ),
    },
    { key: 'due', header: isRtl ? 'الاستحقاق' : 'Due Date', render: (r) => <span className="font-mono-num">{r.dueDate || r.due || '—'}</span> },
    {
      key: 'state',
      header: isRtl ? 'الحالة' : 'State',
      render: (r) => {
        const dueState = report ? getTaskDueState(r, report.generatedForDate) : 'OPEN';
        return <span className={statusTextClass(dueState)}>{t.taskStates[dueState]}</span>;
      },
    },
  ];

  const programmeColumns: readonly S8Column<S8ProgrammeProgressRow>[] = [
    { key: 'code', header: isRtl ? 'الرمز' : 'Code', render: (r) => <span className="font-mono-num font-medium">{r.code}</span> },
    { key: 'title', header: isRtl ? 'البرنامج' : 'Programme', render: (r) => (isRtl ? r.titleAr : r.title) },
    { key: 'fleet', header: isRtl ? 'الفئة / الأسطول' : 'Scope', render: (r) => `${r.category} · ${r.fleet}` },
    { key: 'enrolled', header: isRtl ? 'المسجلون' : 'Enrolled', align: 'end', render: (r) => r.enrolled },
    { key: 'completed', header: isRtl ? 'المكتملون' : 'Completed', align: 'end', render: (r) => r.completed },
    { key: 'pct', header: isRtl ? 'الإنجاز' : 'Completion', align: 'end', render: (r) => `${r.completionPct}%` },
  ];

  const instructorColumns: readonly S8Column<S8InstructorWorkloadRow>[] = [
    { key: 'name', header: isRtl ? 'المدرب / الممتحن' : 'Instructor / Examiner', render: (r) => r.instructorName },
    { key: 'sessions', header: isRtl ? 'الجلسات' : 'Sessions', align: 'end', render: (r) => r.sessionsCount },
    { key: 'hours', header: isRtl ? 'الساعات' : 'Hours', align: 'end', render: (r) => r.scheduledHours },
    { key: 'trainees', header: isRtl ? 'المتدربون' : 'Trainees', align: 'end', render: (r) => r.totalTrainees },
    { key: 'evals', header: isRtl ? 'التقييمات' : 'Evals (Fail)', align: 'end', render: (r) => `${r.evaluationsCount} (${r.failedEvaluationsCount})` },
    {
      key: 'level',
      header: isRtl ? 'العبء' : 'Load',
      render: (r) => <span className={statusTextClass(r.workloadLevel)}>{t.statuses[r.workloadLevel]}</span>,
    },
  ];

  const resourceColumns: readonly S8Column<S8ResourceUtilisationRow>[] = [
    { key: 'name', header: isRtl ? 'المرفق / المحاكي' : 'Resource', render: (r) => r.resourceName },
    { key: 'type', header: isRtl ? 'النوع' : 'Type', render: (r) => r.resourceType },
    { key: 'sessions', header: isRtl ? 'الجلسات' : 'Sessions', align: 'end', render: (r) => r.sessionsCount },
    { key: 'booked', header: isRtl ? 'الساعات المحجوزة' : 'Booked Hrs', align: 'end', render: (r) => r.bookedHours },
    {
      key: 'util',
      header: isRtl ? 'نسبة الاستغلال' : 'Utilisation',
      align: 'end',
      render: (r) => (r.utilisationPct !== null ? `${r.utilisationPct}%` : t.states.dataUnavailableValue),
    },
    {
      key: 'seat',
      header: isRtl ? 'إشغال المقاعد' : 'Seat Fill',
      align: 'end',
      render: (r) => (r.avgSeatFillPct !== null ? `${r.avgSeatFillPct}%` : '—'),
    },
  ];

  const assessmentColumns: readonly S8Column<S8AssessmentResultRecord>[] = [
    { key: 'date', header: isRtl ? 'التاريخ' : 'Date', render: (r) => <span className="font-mono-num">{r.date}</span> },
    { key: 'test', header: isRtl ? 'الاختبار' : 'Assessment', render: (r) => `${r.testCode} · ${r.testName}` },
    { key: 'crew', header: isRtl ? 'الطاقم' : 'Crew ID', render: (r) => <span className="font-mono-num">{r.crewId}</span> },
    { key: 'score', header: isRtl ? 'الدرجة' : 'Score', align: 'end', render: (r) => `${r.score}%` },
    { key: 'attempt', header: isRtl ? 'المحاولة' : 'Attempt', align: 'end', render: (r) => r.attempt },
    { key: 'outcome', header: isRtl ? 'النتيجة' : 'Outcome', render: (r) => <span className={statusTextClass(r.outcome)}>{r.outcome}</span> },
  ];

  const evidenceGapColumns: readonly S8Column<S8EvidenceGapRow>[] = [
    { key: 'crew', header: isRtl ? 'الطاقم' : 'Crew', render: (r) => `${r.staffId} · ${isRtl ? r.crewNameAr : r.crewName}` },
    { key: 'item', header: isRtl ? 'البند المتأثر' : 'Item', render: (r) => r.itemName },
    { key: 'type', header: isRtl ? 'نوع الفجوة' : 'Gap Type', render: (r) => <span className={statusTextClass(r.gapType)}>{t.statuses[r.gapType]}</span> },
    { key: 'ref', header: isRtl ? 'المرجع' : 'Ref ID', render: (r) => <span className="font-mono-num">{r.referenceId}</span> },
  ];

  const deptColumns: readonly S8Column<S8DepartmentBottleneckRow>[] = [
    { key: 'dept', header: isRtl ? 'الإدارة' : 'Department', render: (r) => r.department },
    { key: 'open', header: isRtl ? 'مفتوحة' : 'Open', align: 'end', render: (r) => r.openTasks },
    { key: 'overdue', header: isRtl ? 'متأخرة' : 'Overdue', align: 'end', render: (r) => r.overdueTasks },
    { key: 'hold', header: isRtl ? 'معلقة' : 'On Hold', align: 'end', render: (r) => r.onHoldTasks },
    { key: 'aging', header: isRtl ? 'متوسط العمر (يوم)' : 'Avg Age (d)', align: 'end', render: (r) => r.avgAgingDays },
    {
      key: 'sev',
      header: isRtl ? 'الاختناق' : 'Severity',
      render: (r) => <span className={statusTextClass(r.bottleneckSeverity)}>{t.statuses[r.bottleneckSeverity]}</span>,
    },
  ];

  const findDep = (key: 'qualifications' | 'programmes' | 'resources' | 'bottlenecks' | 'assessments' | 'evidence') =>
    report?.metricDependencies.find((d) => d.metricKey === key);

  const renderMainBody = () => {
    if (workspaceMode === 'loading') {
      return <S8StateNotice variant="loading" title={t.states.loadingTitle} body={t.states.loadingBody} />;
    }
    if (workspaceMode === 'error' || !report || !activeDataset) {
      return (
        <S8StateNotice
          variant="error"
          title={t.states.errorTitle}
          body={t.states.errorBody}
          actionLabel={t.states.retryAction}
          onAction={() => setWorkspaceMode('synthetic_demo')}
        />
      );
    }
    if (workspaceMode === 'empty') {
      return (
        <S8StateNotice
          variant="empty"
          title={t.states.emptyTitle}
          body={t.states.emptyBody}
          actionLabel={t.states.retryAction}
          onAction={() => setWorkspaceMode('synthetic_demo')}
        />
      );
    }

    const overviewKpis: S8KpiItem[] = [
      {
        id: 'compliance',
        label: t.kpis.complianceRate,
        value: report.kpis.complianceRatePct !== null ? `${report.kpis.complianceRatePct}%` : null,
        unavailableText: t.states.dataUnavailableValue,
        detail:
          report.kpis.complianceRatePct !== null
            ? `${report.kpis.eligibleCrewCount} / ${report.kpis.activeCrewCount} ${t.kpis.activeCrew}`
            : (isRtl ? findDep('qualifications')?.missingDependencyAr : findDep('qualifications')?.missingDependency) ?? '',
        tone: report.kpis.complianceRatePct !== null && report.kpis.complianceRatePct >= 75 ? 'ok' : 'warn',
        onSelect: () => setActiveDomain('crew_compliance'),
      },
      {
        id: 'expired',
        label: t.kpis.expiredItems,
        value: report.kpis.expiredItemsCount,
        unavailableText: t.states.dataUnavailableValue,
        detail:
          report.kpis.expiredItemsCount !== null
            ? `${report.kpis.expiring30Count} ≤30d · ${report.kpis.expiring60Count} ≤60d · ${report.kpis.expiring90Count} ≤90d`
            : (isRtl ? findDep('qualifications')?.missingDependencyAr : findDep('qualifications')?.missingDependency) ?? '',
        tone: (report.kpis.expiredItemsCount ?? 0) > 0 ? 'err' : 'ok',
        onSelect: () => setActiveDomain('expirations'),
      },
      {
        id: 'overdue',
        label: t.kpis.overdueTasks,
        value: report.kpis.overdueTasksCount,
        unavailableText: t.states.dataUnavailableValue,
        detail:
          report.kpis.overdueTasksCount !== null
            ? `${report.kpis.openTasksCount} ${t.kpis.openTasks} · ${report.kpis.onHoldTasksCount} On Hold`
            : (isRtl ? findDep('bottlenecks')?.missingDependencyAr : findDep('bottlenecks')?.missingDependency) ?? '',
        tone: (report.kpis.overdueTasksCount ?? 0) > 0 ? 'err' : 'ok',
        onSelect: () => setActiveDomain('tasks_bottlenecks'),
      },
      {
        id: 'programmes',
        label: t.kpis.programmeProgress,
        value: report.kpis.programmeAvgCompletionPct !== null ? `${report.kpis.programmeAvgCompletionPct}%` : null,
        unavailableText: t.states.dataUnavailableValue,
        detail:
          report.kpis.programmeAvgCompletionPct !== null
            ? `${report.programmeRows.length} active programmes`
            : (isRtl ? findDep('programmes')?.missingDependencyAr : findDep('programmes')?.missingDependency) ?? '',
        tone: 'neutral',
        onSelect: () => setActiveDomain('programmes'),
      },
    ];

    const secondaryKpis: S8KpiItem[] = [
      {
        id: 'instructors',
        label: t.kpis.instructorHours,
        value: `${report.kpis.instructorTotalHours} h`,
        detail: `${report.instructorRows.length} active instructors`,
        onSelect: () => setActiveDomain('instructors'),
      },
      {
        id: 'resources',
        label: t.kpis.resourceUtilisation,
        value: report.kpis.resourceAvgUtilisationPct !== null ? `${report.kpis.resourceAvgUtilisationPct}%` : null,
        unavailableText: t.states.dataUnavailableValue,
        detail:
          report.kpis.resourceAvgUtilisationPct !== null
            ? `${report.resourceRows.length} facilities / simulators`
            : (isRtl ? findDep('resources')?.missingDependencyAr : findDep('resources')?.missingDependency) ?? '',
        onSelect: () => setActiveDomain('resources'),
      },
      {
        id: 'assessments',
        label: t.kpis.assessmentPassRate,
        value: report.kpis.assessmentPassRatePct !== null ? `${report.kpis.assessmentPassRatePct}%` : null,
        unavailableText: t.states.dataUnavailableValue,
        detail:
          report.kpis.remedialRequiredCount !== null
            ? `${report.kpis.remedialRequiredCount} ${t.kpis.remedialCount}`
            : (isRtl ? findDep('assessments')?.missingDependencyAr : findDep('assessments')?.missingDependency) ?? '',
        tone: (report.kpis.remedialRequiredCount ?? 0) > 0 ? 'warn' : 'ok',
        onSelect: () => setActiveDomain('assessments'),
      },
      {
        id: 'evidence',
        label: t.kpis.evidenceGaps,
        value: report.kpis.evidenceGapCount,
        unavailableText: t.states.dataUnavailableValue,
        detail:
          report.kpis.evidenceGapCount !== null
            ? 'Missing, unverified, rejected, or orphan items'
            : (isRtl ? findDep('evidence')?.missingDependencyAr : findDep('evidence')?.missingDependency) ?? '',
        tone: (report.kpis.evidenceGapCount ?? 0) > 0 ? 'warn' : 'ok',
        onSelect: () => setActiveDomain('evidence_gaps'),
      },
    ];

    if (activeDomain === 'overview') {
      return (
        <div className="space-y-5">
          <S8KpiStrip items={overviewKpis} compact={isCompactFrame} />
          <S8KpiStrip items={secondaryKpis} compact={isCompactFrame} />
          <div className={`grid gap-4 ${isCompactFrame ? 'grid-cols-1' : 'grid-cols-1 lg:grid-cols-2'}`}>
            <S8BarChart
              title={t.sections.expiryWindowsTitle}
              subtitle={findDep('qualifications')?.available ? t.kpis.complianceRate : t.states.dataUnavailableValue}
              emptyLabel={t.sections.noRecords}
              data={
                findDep('qualifications')?.available
                  ? [
                      { id: 'exp', label: isRtl ? 'منتهي الصلاحية' : 'Expired (< 0d)', value: report.expiryBuckets.EXPIRED, tone: 'err', onClick: () => setActiveDomain('expirations') },
                      { id: 'd30', label: isRtl ? '١–٣٠ يوماً' : '1–30 Days', value: report.expiryBuckets.D1_30, tone: 'warn', onClick: () => setActiveDomain('expirations') },
                      { id: 'd60', label: isRtl ? '٣١–٦٠ يوماً' : '31–60 Days', value: report.expiryBuckets.D31_60, tone: 'warn', onClick: () => setActiveDomain('expirations') },
                      { id: 'd90', label: isRtl ? '٦١–٩٠ يوماً' : '61–90 Days', value: report.expiryBuckets.D61_90, tone: 'navy', onClick: () => setActiveDomain('expirations') },
                      { id: 'v90', label: isRtl ? '+٩٠ يوماً (ساري)' : 'Valid 90+ Days', value: report.expiryBuckets.VALID_90_PLUS, tone: 'ok', onClick: () => setActiveDomain('expirations') },
                    ]
                  : []
              }
            />
            <S8BarChart
              title={t.sections.bottleneckSummaryTitle}
              subtitle={findDep('bottlenecks')?.available ? `${report.departmentBottlenecks.length} departments` : t.states.dataUnavailableValue}
              emptyLabel={t.sections.noRecords}
              data={report.departmentBottlenecks.map((d) => ({
                id: d.department,
                label: d.department,
                value: d.openTasks,
                meta: `${d.overdueTasks} overdue`,
                tone: d.bottleneckSeverity === 'Critical' ? 'err' : d.bottleneckSeverity === 'Elevated' ? 'warn' : 'navy',
                onClick: () => setActiveDomain('departments'),
              }))}
            />
          </div>
        </div>
      );
    }

    if (activeDomain === 'crew_compliance') {
      const qualDep = findDep('qualifications');
      return (
        <div className="space-y-4">
          {!qualDep?.available ? (
            <S8StateNotice
              variant="unavailable"
              title={t.states.unavailableTitle}
              body={(isRtl ? qualDep?.missingDependencyAr : qualDep?.missingDependency) ?? t.states.unavailableBody}
            />
          ) : null}
          <S8DataTable
            title={t.nav.crew_compliance}
            subtitle={`${report.crewComplianceRows.length} crew records · ${t.asOfLabel} ${report.generatedForDate}`}
            columns={crewColumns}
            rows={report.crewComplianceRows}
            getRowKey={(r) => r.crewId}
            isMobilePreview={isCompactFrame}
            emptyLabel={t.sections.noRecords}
            onRowClick={(r) =>
              setDrillDown({
                title: isRtl ? r.nameAr : r.name,
                subtitle: `${r.staffId} · ${r.rank} · ${r.fleet}`,
                fields: [
                  { label: isRtl ? 'الحالة الوظيفية' : 'Crew Status', value: r.crewStatus },
                  { label: isRtl ? 'حالة التأهيل' : 'Qualification Status', value: t.statuses[r.readinessStatus] },
                  { label: isRtl ? 'موثق ساري' : 'Verified Valid Items', value: String(r.validItems) },
                  { label: isRtl ? 'قريب الانتهاء' : 'Verified Expiring Soon', value: String(r.expiringSoonItems) },
                  { label: isRtl ? 'منتهي موثق' : 'Verified Expired', value: String(r.expiredItems) },
                  { label: isRtl ? 'بنود بانتظار التوثيق' : 'Unverified / Pending Items', value: String(r.pendingEvidenceCount) },
                  { label: isRtl ? 'أقرب انتهاء' : 'Next Verified Expiry', value: r.nextExpiryDate ?? '—' },
                ],
              })
            }
          />
        </div>
      );
    }

    if (activeDomain === 'expirations') {
      return (
        <S8DataTable
          title={t.nav.expirations}
          subtitle={`${report.expiryRows.length} records sorted by days remaining`}
          columns={expiryColumns}
          rows={report.expiryRows}
          getRowKey={(r) => r.recordId}
          isMobilePreview={isCompactFrame}
          emptyLabel={t.sections.noRecords}
          onRowClick={(r) =>
            setDrillDown({
              title: r.requirementName,
              subtitle: `${r.staffId} · ${isRtl ? r.crewNameAr : r.crewName}`,
              fields: [
                { label: isRtl ? 'مصدر السجل' : 'Record Source', value: r.source },
                { label: isRtl ? 'حالة الدليل' : 'Verification State', value: r.verificationState },
                { label: isRtl ? 'تاريخ الإتمام' : 'Completed Date', value: r.completedDate || '—' },
                { label: isRtl ? 'تاريخ الانتهاء' : 'Expiry Date', value: r.expiryDate || '—' },
                { label: isRtl ? 'الأيام المتبقية' : 'Days Remaining', value: String(r.daysRemaining ?? '—') },
              ],
            })
          }
        />
      );
    }

    if (activeDomain === 'tasks_bottlenecks') {
      const taskDep = findDep('bottlenecks');
      if (!taskDep?.available) {
        return (
          <S8StateNotice
            variant="unavailable"
            title={t.states.unavailableTitle}
            body={(isRtl ? taskDep?.missingDependencyAr : taskDep?.missingDependency) ?? t.states.unavailableBody}
          />
        );
      }
      return (
        <S8DataTable
          title={t.nav.tasks_bottlenecks}
          subtitle={`${report.kpis.openTasksCount} open · ${report.kpis.overdueTasksCount} overdue · ${report.kpis.onHoldTasksCount} on hold`}
          columns={taskColumns}
          rows={report.taskRows}
          getRowKey={(r) => r.id}
          isMobilePreview={isCompactFrame}
          emptyLabel={t.sections.noRecords}
          onRowClick={(r) => {
            const linkedCrew = r.crewId
              ? activeDataset.crew.find((c) => c.id === r.crewId)
              : undefined;
            const crewDisplayValue = linkedCrew
              ? isRtl
                ? linkedCrew.nameAr || linkedCrew.name
                : linkedCrew.name
              : r.crewDisplay || t.taskWorkspace.departmentalScope;
            const dueState = getTaskDueState(r, report.generatedForDate);
            const priKey = (r.priority || r.pri || 'normal').toLowerCase() as keyof typeof t.taskPriorities;
            setDrillDown({
              title: formatS8TaskWorkspaceHeadline(r, locale),
              subtitle: `${t.taskWorkspace.workspaceHeading} · ${r.department}`,
              fields: [
                {
                  label: t.taskWorkspace.deliverableLabel,
                  value: (isRtl ? r.deliverableAr : r.deliverable) || (isRtl && r.titleAr ? r.titleAr : r.title),
                },
                {
                  label: t.taskWorkspace.subjectLabel,
                  value: isRtl ? r.subjectAr || r.subject || '—' : r.subject || '—',
                },
                {
                  label: t.taskWorkspace.crewLabel,
                  value: crewDisplayValue,
                },
                { label: t.taskWorkspace.departmentLabel, value: r.department },
                { label: t.taskWorkspace.dueDateLabel, value: r.dueDate || r.due || '—' },
                {
                  label: t.taskWorkspace.workflowStatusLabel,
                  value: t.taskWorkflowStatuses[r.status as keyof typeof t.taskWorkflowStatuses] ?? r.status,
                },
                { label: t.taskWorkspace.scheduleStateLabel, value: t.taskStates[dueState] },
                { label: t.taskWorkspace.priorityLabel, value: t.taskPriorities[priKey] ?? (r.priority || r.pri || 'normal') },
                { label: t.taskWorkspace.originLabel, value: r.origin || '—' },
              ],
            });
          }}
        />
      );
    }

    if (activeDomain === 'programmes') {
      const progDep = findDep('programmes');
      if (!progDep?.available) {
        return (
          <S8StateNotice
            variant="unavailable"
            title={t.states.unavailableTitle}
            body={(isRtl ? progDep?.missingDependencyAr : progDep?.missingDependency) ?? t.states.unavailableBody}
          />
        );
      }
      return (
        <div className="space-y-4">
          <S8BarChart
            title={t.nav.programmes}
            subtitle={`${report.programmeRows.length} active programmes · Avg ${report.kpis.programmeAvgCompletionPct}%`}
            emptyLabel={t.sections.noRecords}
            data={report.programmeRows.map((p) => ({
              id: p.programmeId,
              label: isRtl ? p.titleAr : p.title,
              value: p.completionPct,
              maxValue: 100,
              meta: `${p.completed}/${p.enrolled}`,
              tone: p.completionPct >= 60 ? 'ok' : p.completionPct >= 35 ? 'warn' : 'err',
            }))}
          />
          <S8DataTable
            title={t.nav.programmes}
            columns={programmeColumns}
            rows={report.programmeRows}
            getRowKey={(r) => r.programmeId}
            isMobilePreview={isCompactFrame}
            emptyLabel={t.sections.noRecords}
          />
        </div>
      );
    }

    if (activeDomain === 'instructors') {
      return (
        <S8DataTable
          title={t.nav.instructors}
          subtitle={`${report.instructorRows.length} instructors · ${report.kpis.instructorTotalHours} scheduled hours`}
          columns={instructorColumns}
          rows={report.instructorRows}
          getRowKey={(r) => r.instructorName}
          isMobilePreview={isCompactFrame}
          emptyLabel={t.sections.noRecords}
          onRowClick={(r) =>
            setDrillDown({
              title: r.instructorName,
              subtitle: t.statuses[r.workloadLevel],
              fields: [
                { label: 'Sessions', value: String(r.sessionsCount) },
                { label: 'Scheduled Hours', value: `${r.scheduledHours} h` },
                { label: 'Trainees', value: String(r.totalTrainees) },
                { label: 'Evaluations', value: `${r.evaluationsCount} (${r.failedEvaluationsCount} failed)` },
                { label: 'Courses', value: r.primaryCourses.join(', ') || '—' },
              ],
            })
          }
        />
      );
    }

    if (activeDomain === 'resources') {
      const resDep = findDep('resources');
      return (
        <div className="space-y-4">
          {!resDep?.available ? (
            <S8StateNotice
              variant="unavailable"
              title={t.states.unavailableTitle}
              body={(isRtl ? resDep?.missingDependencyAr : resDep?.missingDependency) ?? t.states.unavailableBody}
            />
          ) : null}
          <S8DataTable
            title={t.nav.resources}
            subtitle={report.kpis.resourceAvgUtilisationPct !== null ? `Average utilisation: ${report.kpis.resourceAvgUtilisationPct}%` : t.states.dataUnavailableValue}
            columns={resourceColumns}
            rows={report.resourceRows}
            getRowKey={(r) => r.resourceName}
            isMobilePreview={isCompactFrame}
            emptyLabel={t.sections.noRecords}
          />
          {report.fssPendingRequests.length > 0 ? (
            <section className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="text-sm font-semibold text-slate-900">{t.sections.fssRequestsTitle}</h3>
              <ul className="mt-3 divide-y divide-slate-100 text-xs">
                {report.fssPendingRequests.map((req) => (
                  <li key={req.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2">
                    <span className="font-medium text-slate-800">{req.desc} · {req.crewId}</span>
                    <span className="font-mono-num text-slate-500">Need {req.need} · {req.status}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      );
    }

    if (activeDomain === 'assessments') {
      const asmDep = findDep('assessments');
      if (!asmDep?.available) {
        return (
          <S8StateNotice
            variant="unavailable"
            title={t.states.unavailableTitle}
            body={(isRtl ? asmDep?.missingDependencyAr : asmDep?.missingDependency) ?? t.states.unavailableBody}
          />
        );
      }
      return (
        <div className="space-y-4">
          <S8DataTable
            title={t.sections.remedialQueueTitle}
            subtitle={`${report.remedialRows.length} failures / retakes / remedial candidates`}
            columns={assessmentColumns}
            rows={report.remedialRows}
            getRowKey={(r) => `rem-${r.id}`}
            isMobilePreview={isCompactFrame}
            emptyLabel={t.sections.noRecords}
          />
          <S8DataTable
            title={t.nav.assessments}
            subtitle={`Pass rate: ${report.kpis.assessmentPassRatePct ?? 0}% (${report.assessmentRows.length} assessments)`}
            columns={assessmentColumns}
            rows={report.assessmentRows}
            getRowKey={(r) => r.id}
            isMobilePreview={isCompactFrame}
            emptyLabel={t.sections.noRecords}
          />
        </div>
      );
    }

    if (activeDomain === 'evidence_gaps') {
      const evDep = findDep('evidence');
      if (!evDep?.available) {
        return (
          <S8StateNotice
            variant="unavailable"
            title={t.states.unavailableTitle}
            body={(isRtl ? evDep?.missingDependencyAr : evDep?.missingDependency) ?? t.states.unavailableBody}
          />
        );
      }
      return (
        <S8DataTable
          title={t.nav.evidence_gaps}
          subtitle={`${report.evidenceGapRows.length} items requiring verification, correction, or orphan resolution`}
          columns={evidenceGapColumns}
          rows={report.evidenceGapRows}
          getRowKey={(r) => r.gapId}
          isMobilePreview={isCompactFrame}
          emptyLabel={t.sections.noRecords}
        />
      );
    }

    const botDep = findDep('bottlenecks');
    if (!botDep?.available) {
      return (
        <S8StateNotice
          variant="unavailable"
          title={t.states.unavailableTitle}
          body={(isRtl ? botDep?.missingDependencyAr : botDep?.missingDependency) ?? t.states.unavailableBody}
        />
      );
    }
    return (
      <S8DataTable
        title={t.nav.departments}
        subtitle={`${report.departmentBottlenecks.length} departments ranked by overdue backlog`}
        columns={deptColumns}
        rows={report.departmentBottlenecks}
        getRowKey={(r) => r.department}
        isMobilePreview={isCompactFrame}
        emptyLabel={t.sections.noRecords}
      />
    );
  };

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} lang={locale} className="min-h-screen bg-slate-100/80 text-slate-900">
      {/* 3-Zone Top Bar (Brand Title — Navigation Summary — Primary Action) */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-[#0A1E46] text-white no-print">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-5 py-3">
          <span className="font-display text-base font-bold tracking-tight whitespace-nowrap shrink-0">
            {t.appBrand}
          </span>

          <nav className="hidden lg:flex items-center gap-5 text-xs font-medium text-slate-200">
            {(['overview', 'crew_compliance', 'expirations', 'tasks_bottlenecks', 'departments'] as const).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveDomain(id)}
                className={`whitespace-nowrap shrink-0 transition-colors ${
                  activeDomain === id ? 'text-white underline underline-offset-4' : 'hover:text-white'
                }`}
              >
                {t.nav[id]}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={triggerCsvExport}
            disabled={!report}
            className="min-h-9 rounded-lg bg-[#D71920] px-4 py-1.5 text-xs font-medium text-white whitespace-nowrap shrink-0 hover:bg-[#B9141A] disabled:opacity-50"
          >
            {t.exportCsv}
          </button>
        </div>
      </header>

      {/* Responsive Frame Container (Demonstrates Desktop 1440px / iPad 820px / iPhone 390px) */}
      <main className={`mx-auto px-3 py-5 sm:px-6 transition-[max-width] duration-200 ${frameWidthClass}`}>
        <div className="rounded-2xl border border-slate-200 bg-slate-50 shadow-sm">
          {/* Workspace Hero Header & Provenance Banner */}
          <div className="border-b border-slate-200 bg-white px-5 py-4 rounded-t-2xl">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="font-display text-xl font-semibold tracking-tight text-slate-900">
                  {t.workspaceTitle}
                </h1>
                <p className="mt-1 text-xs text-slate-500">
                  {workspaceMode === 'live_partial' ? t.livePartialText : t.syntheticBadgeText}
                  <span aria-hidden="true"> · </span>
                  <span className="font-mono-num">
                    {t.asOfLabel} {activeDataset?.asOfDate ?? '2026-12-26'}
                  </span>
                </p>
              </div>

              {/* Workspace Control Strip (Language, Device Frame, Data Mode) */}
              <div className="flex flex-wrap items-center gap-2 no-print">
                <button
                  type="button"
                  onClick={() => setLocale((l) => (l === 'en' ? 'ar' : 'en'))}
                  className="min-h-9 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 whitespace-nowrap hover:bg-slate-50"
                >
                  {t.langToggleLabel}
                </button>

                <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                  {([
                    ['desktop', t.viewportDesktop],
                    ['tablet', t.viewportTablet],
                    ['mobile', t.viewportMobile],
                  ] as const).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => setViewport(mode)}
                      className={`min-h-8 rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap ${
                        viewport === mode ? 'bg-white text-[#0A1E46] shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                <select
                  aria-label={t.stateModeLabel}
                  value={workspaceMode}
                  onChange={(e) => setWorkspaceMode(e.target.value as S8WorkspaceMode)}
                  className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-800 focus:border-[#0A1E46] focus:outline-none"
                >
                  <option value="synthetic_demo">{t.statePopulated}</option>
                  <option value="live_partial">{t.statePartialUnavailable}</option>
                  <option value="loading">{t.stateLoading}</option>
                  <option value="empty">{t.stateEmpty}</option>
                  <option value="error">{t.stateError}</option>
                </select>
              </div>
            </div>

            {/* Persistent Provenance Line (Synthetic Demo vs Partial Live Adapter) */}
            <div
              className={`mt-3 rounded-lg border px-3.5 py-2 text-xs ${
                workspaceMode === 'live_partial'
                  ? 'border-amber-200 bg-amber-50/70 text-amber-900'
                  : 'border-slate-200 bg-slate-50 text-slate-700'
              }`}
            >
              <span className="font-semibold">
                {workspaceMode === 'live_partial' ? t.livePartialText : t.syntheticBadgeText}
              </span>
              {activeDataset?.limitations.length ? (
                <span className="ms-2 text-slate-600">
                  · {activeDataset.limitations.join(' · ')}
                </span>
              ) : null}
            </div>
          </div>

          {/* Main Split Workspace: macOS Sidebar (Desktop) + Report Viewport */}
          <div className={`grid ${isCompactFrame ? 'grid-cols-1' : 'grid-cols-1 xl:grid-cols-[248px_1fr]'}`}>
            {/* Sidebar / Mobile Domain Picker */}
            <aside
              className={`border-b xl:border-b-0 xl:border-e border-slate-200 bg-white/70 p-3 no-print ${
                isCompactFrame ? '' : 'xl:min-h-[680px]'
              }`}
            >
              <div className={`flex ${isCompactFrame ? 'overflow-x-auto gap-1 pb-1' : 'flex-wrap xl:flex-col gap-1'}`}>
                {DOMAIN_ORDER.map((id) => {
                  const active = activeDomain === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveDomain(id)}
                      className={`min-h-9 rounded-lg px-3 py-2 text-start text-xs font-medium whitespace-nowrap transition-colors ${
                        active
                          ? 'bg-[#0A1E46] text-white'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {t.nav[id]}
                    </button>
                  );
                })}
              </div>
            </aside>

            <div className="space-y-4 p-4 sm:p-5">
              <S8FilterBar
                filters={filters}
                fleets={fleets}
                departments={departments}
                t={t}
                onChange={handlePatchFilters}
                onReset={handleResetFilters}
                compact={isCompactFrame}
              />

              {renderMainBody()}
            </div>
          </div>
        </div>
      </main>

      <S8DrillDownDrawer
        item={drillDown}
        heading={t.drillDownTitle}
        closeLabel={t.closePanel}
        onClose={() => setDrillDown(null)}
      />
    </div>
  );
}
