import { useEffect, useMemo, useState } from 'react';
import type {
  S8AssessmentResultRecord,
  S8ClassProgressRow,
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
  S8SessionAttendanceRow,
  S8TaskViewRow,
} from '../../contracts/s8-reporting.contract.ts';
import syntheticRaw from '../../fixtures/s8.reporting.synthetic.json';
import { normalizeYFormsSnapshot } from './adapter.ts';
import {
  computeS8Report,
  DEFAULT_S8_FILTERS,
  exportS8DomainCsv,
  formatS8TaskWorkspaceHeadline,
} from './engine.ts';
import { S8_I18N } from './i18n.ts';
import { S8BarChart } from './components/S8BarChart.tsx';
import { S8DataTable, type S8Column } from './components/S8DataTable.tsx';
import { S8DrillDownDrawer, type S8DrillDownDetail } from './components/S8DrillDownDrawer.tsx';
import { S8FilterBar, type S8ClassOption, type S8DeptOption } from './components/S8FilterBar.tsx';
import { S8KpiStrip, type S8KpiItem } from './components/S8KpiStrip.tsx';
import { S8StateNotice } from './components/S8StateNotice.tsx';

export type S8ViewportPreview = 'desktop' | 'tablet' | 'mobile';
export type S8WorkspaceMode = 'synthetic_demo' | 'live_partial' | 'loading' | 'empty' | 'error';

export interface S8SourceNavigationRef {
  readonly kind: 'task' | 'session' | 'crew' | 'assessment';
  readonly id: string;
}

export interface S8ReportingWorkspaceProps {
  /** Optional external dataset provided by host adapter (defaults to explicit synthetic demo). */
  readonly initialDataset?: S8InputDataset;
  readonly initialLocale?: S8Locale;
  /** Optional host integration callback for read-only jump to canonical tabs (never edits inside S8). */
  readonly onNavigateToSource?: (ref: S8SourceNavigationRef) => void;
}

const DOMAIN_ORDER: readonly S8ReportDomainId[] = [
  'overview',
  'crew_compliance',
  'expirations',
  'tasks_bottlenecks',
  'sessions_attendance',
  'programmes',
  'instructors',
  'resources',
  'assessments',
  'evidence_gaps',
  'departments',
];

/**
 * Simulated partial canonical Y-FORMS snapshot matching the schema gaps observed
 * in qa/s4/production/yforms_crew_ui_build.html (no classes, no programmes,
 * unverified creds, null room dailyAvailableHours, missing S5 department attribution).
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
    classes: [],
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
  onNavigateToSource,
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
          classes: [],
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

  const departmentOptions = useMemo<S8DeptOption[]>(() => {
    if (!activeDataset) return [];
    const map = new Map<string, string | undefined>();
    activeDataset.departments.forEach((d) => map.set(d.name, d.nameAr));
    activeDataset.tasks.forEach((tk) => {
      if (tk.department && !map.has(tk.department)) map.set(tk.department, undefined);
    });
    return [...map.entries()].map(([name, nameAr]) => ({ name, nameAr }));
  }, [activeDataset]);

  const deptLabel = (dept: string): string => {
    if (!isRtl) return dept;
    const found = departmentOptions.find((d) => d.name === dept);
    return found?.nameAr || dept;
  };

  const courseOptions = useMemo<string[]>(() => {
    if (!activeDataset) return [];
    const set = new Set<string>();
    activeDataset.courses.forEach((c) => {
      if (c.name) set.add(c.name);
    });
    activeDataset.classes.forEach((cl) => {
      if (cl.courseName) set.add(cl.courseName);
    });
    activeDataset.sessions.forEach((s) => {
      if (s.course) set.add(s.course);
    });
    return [...set];
  }, [activeDataset]);

  const classOptions = useMemo<S8ClassOption[]>(() => {
    if (!activeDataset) return [];
    return activeDataset.classes.map((c) => ({
      id: c.id,
      code: c.code,
      title: c.title,
      titleAr: c.titleAr,
    }));
  }, [activeDataset]);

  const hasActiveFilters = useMemo(
    () =>
      filters.fleet !== 'ALL' ||
      filters.department !== 'ALL' ||
      filters.course !== 'ALL' ||
      filters.classId !== 'ALL' ||
      filters.category !== 'All' ||
      filters.status !== 'ALL' ||
      Boolean(filters.dateFrom) ||
      Boolean(filters.dateTo) ||
      Boolean(filters.searchQuery.trim()),
    [filters],
  );

  const handlePatchFilters = (patch: Partial<S8FilterState>) => {
    setFilters((prev) => ({ ...prev, ...patch }));
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_S8_FILTERS);
  };

  const triggerCsvExport = () => {
    if (!report) return;
    const csv = exportS8DomainCsv(activeDomain, report, locale);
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
    if (
      code === 'ELIGIBLE' ||
      code === 'PASS' ||
      code === 'Normal' ||
      code === 'Balanced' ||
      code === 'VERIFIED' ||
      code === 'DONE' ||
      code === 'Completed'
    ) {
      return 'text-emerald-700 font-medium';
    }
    if (
      code === 'EXPIRING_SOON' ||
      code === 'AWAITING_EVIDENCE' ||
      code === 'High' ||
      code === 'Elevated' ||
      code === 'PENDING_VERIFICATION' ||
      code === 'UNVERIFIED_EVIDENCE' ||
      code === 'PENDING_APPROVAL' ||
      code === 'Rescheduled' ||
      code === 'ON_HOLD' ||
      code === 'In Progress'
    ) {
      return 'text-amber-700 font-medium';
    }
    if (
      code === 'EXPIRED' ||
      code === 'INELIGIBLE' ||
      code === 'FAIL' ||
      code === 'REMEDIAL_REQUIRED' ||
      code === 'Overloaded' ||
      code === 'Critical' ||
      code === 'OVERDUE' ||
      code === 'MISSING_EVIDENCE' ||
      code === 'REJECTED_EVIDENCE' ||
      code === 'ORPHAN_REFERENCE' ||
      code === 'Cancelled'
    ) {
      return 'text-[#D71920] font-semibold';
    }
    return 'text-slate-600';
  };

  const localizeOrigin = (origin: string): string => {
    const key = origin as keyof typeof t.taskOrigins;
    return t.taskOrigins[key] ?? origin;
  };

  const crewColumns: readonly S8Column<S8CrewComplianceRow>[] = [
    { key: 'staffId', header: isRtl ? 'الرقم' : 'ID', render: (r) => <span className="font-mono-num font-medium text-slate-900">{r.staffId}</span> },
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
    {
      key: 'source',
      header: isRtl ? 'حالة التوثيق' : 'Verification',
      render: (r) =>
        t.verificationStates[r.verificationState as keyof typeof t.verificationStates] ?? r.verificationState,
    },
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

  const openTaskWorkspace = (row: S8TaskViewRow) => {
    const { task: r, dueDate, dueState, context: ctx } = row;
    const priKey = (r.priority || r.pri || 'normal').toLowerCase() as keyof typeof t.taskPriorities;

    const classFallback =
      ctx.classLinkStatus === 'NOT_APPLICABLE'
        ? (isRtl ? ctx.unassignedReasonAr : ctx.unassignedReasonEn) || t.taskWorkspace.notApplicableLabel
        : (isRtl ? ctx.unassignedReasonAr : ctx.unassignedReasonEn) || t.taskWorkspace.unassignedLabel;

    const classDisplay = ctx.classCode
      ? `${ctx.classCode} · ${(isRtl ? ctx.classTitleAr : ctx.classTitle) || ''}`
      : classFallback;

    const sessionDisplay = ctx.sessionId
      ? `${ctx.sessionId}${ctx.sessionNumber ? ` (#${ctx.sessionNumber})` : ''}`
      : classFallback;

    const sessionDateDisplay = ctx.sessionDate
      ? `${ctx.sessionDate}${ctx.sessionTimeRange ? ` · ${ctx.sessionTimeRange}` : ''}`
      : classFallback;

    const fieldsWorkspace = [
      {
        label: t.taskWorkspace.deliverableLabel,
        value: (isRtl ? r.deliverableAr : r.deliverable) || (isRtl && r.titleAr ? r.titleAr : r.title),
      },
      {
        label: t.taskWorkspace.subjectLabel,
        value: isRtl ? r.subjectAr || r.subject || '—' : r.subject || '—',
      },
      {
        label: t.taskWorkspace.scopeLabel,
        value: isRtl ? ctx.scopeLabelAr : ctx.scopeLabelEn,
      },
      {
        label: t.taskWorkspace.crewLabel,
        value: ctx.crewDisplay
          ? (isRtl
              ? activeDataset?.crew.find((c) => c.id === r.crewId)?.nameAr || ctx.crewDisplay
              : ctx.crewDisplay)
          : t.taskWorkspace.departmentalScope,
      },
      { label: t.taskWorkspace.departmentLabel, value: deptLabel(r.department) },
      { label: t.taskWorkspace.dueDateLabel, value: dueDate || '—', mono: true },
      ...(r.doneAt ? [{ label: t.taskWorkspace.completedAtLabel, value: r.doneAt.slice(0, 10), mono: true }] : []),
      {
        label: t.taskWorkspace.workflowStatusLabel,
        value: t.taskWorkflowStatuses[r.status as keyof typeof t.taskWorkflowStatuses] ?? r.status,
      },
      {
        label: t.taskWorkspace.scheduleStateLabel,
        value: t.taskStates[dueState],
        tone: (dueState === 'OVERDUE' ? 'err' : dueState === 'ON_HOLD' ? 'warn' : dueState === 'DONE' ? 'ok' : 'neutral') as 'err' | 'warn' | 'ok' | 'neutral',
      },
      {
        label: t.taskWorkspace.priorityLabel,
        value: t.taskPriorities[priKey] ?? (r.priority || r.pri || 'normal'),
      },
    ];

    const fieldsOperationalContext = [
      {
        label: t.taskWorkspace.courseLabel,
        value: ctx.courseName || t.taskWorkspace.notApplicableLabel,
      },
      {
        label: t.taskWorkspace.classBatchLabel,
        value: classDisplay,
        tone: ctx.classCode ? ('neutral' as const) : ('warn' as const),
      },
      ...(ctx.classStatus
        ? [
            {
              label: t.taskWorkspace.classStatusLabel,
              value: ctx.classStatus,
            },
          ]
        : []),
      {
        label: t.taskWorkspace.sessionLabel,
        value: sessionDisplay,
        mono: Boolean(ctx.sessionId),
      },
      {
        label: t.taskWorkspace.sessionDateLabel,
        value: sessionDateDisplay,
        mono: Boolean(ctx.sessionDate),
      },
      ...(ctx.originalSessionDate
        ? [
            {
              label: t.taskWorkspace.originalSessionDateLabel,
              value: ctx.originalSessionDate,
              mono: true,
              tone: 'warn' as const,
            },
          ]
        : []),
      {
        label: t.taskWorkspace.locationRoomLabel,
        value:
          ctx.locationAndRoom ||
          (ctx.sessionId || ctx.classCode ? t.taskWorkspace.missingInSourceLabel : t.taskWorkspace.notApplicableLabel),
      },
      {
        label: t.taskWorkspace.instructorLabel,
        value:
          ctx.instructor ||
          (ctx.sessionId || ctx.classCode ? t.taskWorkspace.missingInSourceLabel : t.taskWorkspace.notApplicableLabel),
      },
      {
        label: t.taskWorkspace.rosterLabel,
        value:
          (isRtl ? ctx.rosterSummaryAr : ctx.rosterSummaryEn) || t.taskWorkspace.notApplicableLabel,
      },
      {
        label: t.taskWorkspace.attendanceLabel,
        value:
          (isRtl ? ctx.attendanceSummaryAr : ctx.attendanceSummaryEn) || t.taskWorkspace.notApplicableLabel,
      },
    ];

    const fieldsTraceability = [
      { label: t.taskWorkspace.originLabel, value: localizeOrigin(ctx.sourceOrigin) },
      { label: t.taskWorkspace.sourceRefLabel, value: ctx.sourceRecordRef || r.id, mono: true },
      ...(ctx.linkedEvidenceRef
        ? [{ label: t.taskWorkspace.linkedEvidenceLabel, value: ctx.linkedEvidenceRef, mono: true }]
        : []),
      ...(ctx.linkedAssessmentRef
        ? [{ label: t.taskWorkspace.linkedAssessmentLabel, value: ctx.linkedAssessmentRef, mono: true }]
        : []),
      ...(ctx.linkedFssReqRef
        ? [{ label: t.taskWorkspace.linkedFssLabel, value: ctx.linkedFssReqRef, mono: true }]
        : []),
      {
        label: t.taskWorkspace.canonicalRouteLabel,
        value: isRtl ? ctx.canonicalRouteNoteAr : ctx.canonicalRouteNoteEn,
      },
    ];

    setDrillDown({
      title: formatS8TaskWorkspaceHeadline(r, locale),
      subtitle: `${r.id} · ${deptLabel(r.department)} · ${t.taskWorkspace.dueDateLabel}: ${dueDate || '—'}`,
      sections: [
        { heading: t.taskWorkspace.workspaceHeading, fields: fieldsWorkspace },
        { heading: t.taskWorkspace.operationalContextHeading, fields: fieldsOperationalContext },
        { heading: t.taskWorkspace.traceabilityHeading, fields: fieldsTraceability },
      ],
      actionLabel: onNavigateToSource
        ? isRtl
          ? 'فتح في تبويب المهام الأصلي (قراءة فقط)'
          : 'Open in Canonical Task Tab'
        : undefined,
      onAction: onNavigateToSource
        ? () => onNavigateToSource({ kind: 'task', id: r.id })
        : undefined,
    });
  };

  const taskColumns: readonly S8Column<S8TaskViewRow>[] = [
    { key: 'dept', header: isRtl ? 'الإدارة' : 'Department', render: (row) => deptLabel(row.task.department) },
    {
      key: 'title',
      header: isRtl ? 'المهمة والسياق التشغيلي' : 'Task & Operational Context',
      render: (row) => {
        const ctx = row.context;
        const scopeTag = row.task.crewId ? t.taskWorkspace.crewTag : t.taskWorkspace.deptTag;
        const batchHint = ctx.classCode
          ? `${ctx.classCode}${ctx.sessionDate ? ` · ${isRtl ? 'جلسة' : 'Session'} ${ctx.sessionDate}` : ''}`
          : ctx.classLinkStatus === 'UNASSIGNED_CLASS'
            ? (isRtl ? 'دون صف مجدول' : 'No class assigned')
            : (isRtl ? 'إجراء سجل' : 'Record action');
        return (
          <div className="max-w-xl">
            <span className="block font-medium text-slate-900">
              {isRtl && row.task.titleAr ? row.task.titleAr : row.task.title}
            </span>
            <span className="mt-0.5 block text-[11px] text-slate-500">
              {scopeTag}
              {' · '}
              {ctx.courseName || (isRtl ? row.task.subjectAr || row.task.subject : row.task.subject)}
              {' · '}
              <span className="font-mono-num">{batchHint}</span>
            </span>
          </div>
        );
      },
    },
    {
      key: 'due',
      header: isRtl ? 'الموعد النهائي للمهمة' : 'Task Deadline',
      render: (row) => <span className="font-mono-num">{row.dueDate || '—'}</span>,
    },
    {
      key: 'state',
      header: isRtl ? 'الحالة' : 'State',
      render: (row) => (
        <span className={statusTextClass(row.dueState)}>{t.taskStates[row.dueState]}</span>
      ),
    },
  ];

  const classColumns: readonly S8Column<S8ClassProgressRow>[] = [
    { key: 'code', header: isRtl ? 'رمز الصف' : 'Class Code', render: (r) => <span className="font-mono-num font-medium text-slate-900">{r.code}</span> },
    {
      key: 'title',
      header: isRtl ? 'الصف / الدفعة التدريبية' : 'Class / Batch',
      render: (r) => (
        <div>
          <span className="block font-medium text-slate-900">{isRtl ? r.titleAr : r.title}</span>
          <span className="block text-[11px] text-slate-500 font-mono-num">{r.sessionDateSpan}</span>
        </div>
      ),
    },
    {
      key: 'sessions',
      header: isRtl ? 'الجلسات (منعقدة / إجمالي)' : 'Sessions (Done / Total)',
      align: 'end',
      render: (r) => `${r.completedSessions}/${r.totalSessions}${r.cancelledSessions ? ` (${r.cancelledSessions} ${isRtl ? 'ملغاة' : 'canc.'})` : ''}`,
    },
    { key: 'enrolled', header: isRtl ? 'المسجلون' : 'Enrolled', align: 'end', render: (r) => r.enrolledCrewCount },
    {
      key: 'attendance',
      header: isRtl ? 'حضور كامل / جزئي' : 'Full / Partial Attend.',
      align: 'end',
      render: (r) => `${r.fullAttendanceCrewCount} / ${r.partialAttendanceCrewCount}`,
    },
    {
      key: 'status',
      header: isRtl ? 'الحالة' : 'Status',
      render: (r) => <span className={statusTextClass(r.status)}>{r.status}</span>,
    },
  ];

  const sessionColumns: readonly S8Column<S8SessionAttendanceRow>[] = [
    { key: 'id', header: isRtl ? 'الجلسة' : 'Session', render: (r) => <span className="font-mono-num font-medium">{r.sessionId}</span> },
    {
      key: 'courseClass',
      header: isRtl ? 'الدورة والصف' : 'Course · Class',
      render: (r) => (
        <div>
          <span className="block font-medium text-slate-900">{r.course}</span>
          <span className="block text-[11px] text-slate-500 font-mono-num">
            {r.classCode || (isRtl ? 'غير مرتبط بصف' : 'Unlinked class')}
          </span>
        </div>
      ),
    },
    {
      key: 'when',
      header: isRtl ? 'تاريخ ووقت الجلسة' : 'Session Date & Time',
      render: (r) => (
        <div>
          <span className="block font-mono-num text-slate-900">{r.date} · {r.start}–{r.end}</span>
          {r.originalDate ? (
            <span className="block text-[11px] text-amber-700 font-mono-num">
              {isRtl ? `الموعد الأصلي: ${r.originalDate}` : `Original date: ${r.originalDate}`}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      key: 'whereWho',
      header: isRtl ? 'القاعة والمدرب' : 'Room & Instructor',
      render: (r) => (
        <div className="text-[11px]">
          <span className="block text-slate-800">
            {r.room || (isRtl ? 'قاعة مفقودة' : 'Missing room')}
            {r.location ? ` · ${r.location}` : ` · ${isRtl ? 'موقع مفقود' : 'Missing location'}`}
          </span>
          <span className={r.instructor ? 'text-slate-500' : 'text-[#D71920] font-medium'}>
            {r.instructor || (isRtl ? 'مدرب غير محدد (ناقص)' : 'Missing instructor')}
          </span>
        </div>
      ),
    },
    {
      key: 'attend',
      header: isRtl ? 'الحضور' : 'Attendance',
      align: 'end',
      render: (r) => {
        if (r.status === 'Cancelled') return isRtl ? 'ملغاة' : 'Cancelled';
        if (r.rosterStatus === 'MISSING') return isRtl ? 'كشف مفقود' : 'Roster missing';
        if (r.attendedCount !== null && r.enrolledCount !== null) {
          return `${r.attendedCount}/${r.enrolledCount} (${r.attendanceRatePct ?? 0}%)`;
        }
        return `${r.enrolledCount ?? '—'} ${isRtl ? 'مسجلين' : 'enrolled'}`;
      },
    },
    {
      key: 'status',
      header: isRtl ? 'حالة الجلسة' : 'Status',
      render: (r) => (
        <span className={statusTextClass(r.status)}>
          {t.sessionStatuses[r.status as keyof typeof t.sessionStatuses] ?? r.status}
        </span>
      ),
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
    { key: 'trainees', header: isRtl ? 'مقاعد التدريب' : 'Seat Enrollments', align: 'end', render: (r) => r.totalTrainees },
    { key: 'evals', header: isRtl ? 'التقييمات (رسوب)' : 'Evals (Fail)', align: 'end', render: (r) => `${r.evaluationsCount} (${r.failedEvaluationsCount})` },
    {
      key: 'level',
      header: isRtl ? 'العبء' : 'Load',
      render: (r) => <span className={statusTextClass(r.workloadLevel)}>{t.statuses[r.workloadLevel]}</span>,
    },
  ];

  const resourceColumns: readonly S8Column<S8ResourceUtilisationRow>[] = [
    { key: 'name', header: isRtl ? 'المرفق / المحاكي' : 'Resource', render: (r) => r.resourceName },
    {
      key: 'type',
      header: isRtl ? 'النوع' : 'Type',
      render: (r) => t.resourceTypes[r.resourceType] ?? r.resourceType,
    },
    { key: 'sessions', header: isRtl ? 'الجلسات النشطة' : 'Active Sessions', align: 'end', render: (r) => r.sessionsCount },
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
      render: (r) => (r.avgSeatFillPct !== null ? `${r.avgSeatFillPct}%` : t.states.dataUnavailableValue),
    },
  ];

  const assessmentColumns: readonly S8Column<S8AssessmentResultRecord>[] = [
    { key: 'date', header: isRtl ? 'تاريخ التقييم' : 'Assessment Date', render: (r) => <span className="font-mono-num">{r.date}</span> },
    { key: 'test', header: isRtl ? 'الاختبار' : 'Assessment', render: (r) => `${r.testCode} · ${r.testName}` },
    {
      key: 'crew',
      header: isRtl ? 'الطاقم' : 'Crew',
      render: (r) => {
        const crew = activeDataset?.crew.find((c) => c.id === r.crewId);
        return crew ? `${crew.staffId} · ${isRtl ? crew.nameAr || crew.name : crew.name}` : r.crewId;
      },
    },
    { key: 'score', header: isRtl ? 'الدرجة' : 'Score', align: 'end', render: (r) => `${r.score}%` },
    { key: 'attempt', header: isRtl ? 'المحاولة' : 'Attempt', align: 'end', render: (r) => r.attempt },
    {
      key: 'outcome',
      header: isRtl ? 'النتيجة' : 'Outcome',
      render: (r) => (
        <span className={statusTextClass(r.outcome)}>
          {t.assessmentOutcomes[r.outcome as keyof typeof t.assessmentOutcomes] ?? r.outcome}
        </span>
      ),
    },
  ];

  const evidenceGapColumns: readonly S8Column<S8EvidenceGapRow>[] = [
    { key: 'crew', header: isRtl ? 'الطاقم' : 'Crew', render: (r) => `${r.staffId} · ${isRtl ? r.crewNameAr : r.crewName}` },
    { key: 'item', header: isRtl ? 'البند المتأثر' : 'Item', render: (r) => r.itemName },
    { key: 'type', header: isRtl ? 'نوع الفجوة' : 'Gap Type', render: (r) => <span className={statusTextClass(r.gapType)}>{t.statuses[r.gapType]}</span> },
    { key: 'ref', header: isRtl ? 'المرجع' : 'Ref ID', render: (r) => <span className="font-mono-num">{r.referenceId}</span> },
  ];

  const deptColumns: readonly S8Column<S8DepartmentBottleneckRow>[] = [
    { key: 'dept', header: isRtl ? 'الإدارة' : 'Department', render: (r) => deptLabel(r.department) },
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

  const findDep = (
    key:
      | 'qualifications'
      | 'programmes'
      | 'resources'
      | 'bottlenecks'
      | 'assessments'
      | 'evidence'
      | 'classes_attendance',
  ) => report?.metricDependencies.find((d) => d.metricKey === key);

  const emptyHintText = hasActiveFilters ? t.filters.activeFiltersEmptyHint : undefined;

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
            ? `${report.kpis.openTasksCount} ${t.kpis.openTasks} · ${report.kpis.onHoldTasksCount} ${t.kpis.onHoldLabel}`
            : (isRtl ? findDep('bottlenecks')?.missingDependencyAr : findDep('bottlenecks')?.missingDependency) ?? '',
        tone: (report.kpis.overdueTasksCount ?? 0) > 0 ? 'err' : 'ok',
        onSelect: () => {
          handlePatchFilters({ status: 'OVERDUE' });
          setActiveDomain('tasks_bottlenecks');
        },
      },
      {
        id: 'programmes',
        label: t.kpis.programmeProgress,
        value: report.kpis.programmeAvgCompletionPct !== null ? `${report.kpis.programmeAvgCompletionPct}%` : null,
        unavailableText: t.states.dataUnavailableValue,
        detail:
          report.kpis.programmeAvgCompletionPct !== null
            ? `${report.programmeRows.length} ${t.kpis.activeProgrammesSuffix}`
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
        detail: `${report.instructorRows.length} ${t.kpis.activeInstructorsSuffix}`,
        onSelect: () => setActiveDomain('instructors'),
      },
      {
        id: 'resources',
        label: t.kpis.resourceUtilisation,
        value: report.kpis.resourceAvgUtilisationPct !== null ? `${report.kpis.resourceAvgUtilisationPct}%` : null,
        unavailableText: t.states.dataUnavailableValue,
        detail:
          report.kpis.resourceAvgUtilisationPct !== null
            ? `${report.resourceRows.length} ${t.kpis.facilitiesSuffix}`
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
            ? t.kpis.evidenceGapsDetail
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
              subtitle={
                findDep('bottlenecks')?.available
                  ? `${report.departmentBottlenecks.length} ${t.sections.departmentsCountSuffix}`
                  : t.states.dataUnavailableValue
              }
              emptyLabel={t.sections.noRecords}
              data={report.departmentBottlenecks.map((d) => ({
                id: d.department,
                label: deptLabel(d.department),
                value: d.openTasks,
                meta: `${d.overdueTasks} ${t.sections.overdueMetaSuffix}`,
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
            subtitle={`${report.crewComplianceRows.length} ${t.sections.crewRecordsCountSuffix} · ${t.asOfLabel} ${report.generatedForDate}`}
            columns={crewColumns}
            rows={report.crewComplianceRows}
            getRowKey={(r) => r.crewId}
            isMobilePreview={isCompactFrame}
            emptyLabel={t.sections.noRecords}
            emptyHint={emptyHintText}
            onResetFilters={hasActiveFilters ? handleResetFilters : undefined}
            resetLabel={t.resetFilters}
            onRowClick={(r) =>
              setDrillDown({
                title: isRtl ? r.nameAr : r.name,
                subtitle: `${r.staffId} · ${r.rank} · ${r.fleet}`,
                fields: [
                  { label: isRtl ? 'الحالة الوظيفية' : 'Crew Status', value: r.crewStatus },
                  { label: isRtl ? 'حالة التأهيل' : 'Qualification Status', value: t.statuses[r.readinessStatus] },
                  { label: isRtl ? 'موثق ساري' : 'Verified Valid Items', value: String(r.validItems), mono: true },
                  { label: isRtl ? 'قريب الانتهاء' : 'Verified Expiring Soon', value: String(r.expiringSoonItems), mono: true },
                  { label: isRtl ? 'منتهي موثق' : 'Verified Expired', value: String(r.expiredItems), mono: true },
                  { label: isRtl ? 'بنود بانتظار التوثيق' : 'Unverified / Pending Items', value: String(r.pendingEvidenceCount), mono: true },
                  { label: isRtl ? 'أقرب انتهاء موثق' : 'Next Verified Expiry', value: r.nextExpiryDate ?? '—', mono: true },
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
          subtitle={`${report.expiryRows.length} ${t.sections.sortedByDaysSuffix}`}
          columns={expiryColumns}
          rows={report.expiryRows}
          getRowKey={(r) => r.recordId}
          isMobilePreview={isCompactFrame}
          emptyLabel={t.sections.noRecords}
          emptyHint={emptyHintText}
          onResetFilters={hasActiveFilters ? handleResetFilters : undefined}
          resetLabel={t.resetFilters}
          onRowClick={(r) =>
            setDrillDown({
              title: r.requirementName,
              subtitle: `${r.staffId} · ${isRtl ? r.crewNameAr : r.crewName}`,
              fields: [
                { label: isRtl ? 'مصدر السجل' : 'Record Source', value: r.source },
                {
                  label: isRtl ? 'حالة الدليل' : 'Verification State',
                  value: t.verificationStates[r.verificationState as keyof typeof t.verificationStates] ?? r.verificationState,
                },
                { label: isRtl ? 'تاريخ الإتمام' : 'Completion Date', value: r.completedDate || '—', mono: true },
                { label: isRtl ? 'تاريخ الانتهاء' : 'Qualification Expiry Date', value: r.expiryDate || '—', mono: true },
                { label: isRtl ? 'الأيام المتبقية' : 'Days Remaining', value: String(r.daysRemaining ?? '—'), mono: true },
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
          subtitle={`${report.kpis.openTasksCount ?? 0} ${t.kpis.openTasks} · ${report.kpis.overdueTasksCount ?? 0} ${t.kpis.overdueTasks} · ${report.kpis.onHoldTasksCount ?? 0} ${t.kpis.onHoldLabel}`}
          columns={taskColumns}
          rows={report.taskViewRows}
          getRowKey={(row) => row.task.id}
          isMobilePreview={isCompactFrame}
          emptyLabel={t.sections.noRecords}
          emptyHint={emptyHintText}
          onResetFilters={hasActiveFilters ? handleResetFilters : undefined}
          resetLabel={t.resetFilters}
          onRowClick={openTaskWorkspace}
        />
      );
    }

    if (activeDomain === 'sessions_attendance') {
      const classDep = findDep('classes_attendance');
      return (
        <div className="space-y-4">
          {!classDep?.available ? (
            <S8StateNotice
              variant="unavailable"
              title={t.states.unavailableTitle}
              body={(isRtl ? classDep?.missingDependencyAr : classDep?.missingDependency) ?? t.states.unavailableBody}
            />
          ) : null}
          <S8DataTable
            title={t.sections.classesSummaryTitle}
            subtitle={`${report.classRows.length} ${isRtl ? 'صفاً / دفعة' : 'classes / batches'}`}
            columns={classColumns}
            rows={report.classRows}
            getRowKey={(r) => r.classId}
            isMobilePreview={isCompactFrame}
            emptyLabel={t.sections.noRecords}
            emptyHint={emptyHintText}
            onResetFilters={hasActiveFilters ? handleResetFilters : undefined}
            resetLabel={t.resetFilters}
            onRowClick={(r) =>
              setDrillDown({
                title: `${r.code} · ${isRtl ? r.titleAr : r.title}`,
                subtitle: `${r.courseName} · ${r.fleet} · ${r.sessionDateSpan}`,
                fields: [
                  { label: t.taskWorkspace.courseLabel, value: r.courseName },
                  { label: t.taskWorkspace.classStatusLabel, value: r.status },
                  { label: t.taskWorkspace.locationRoomLabel, value: r.location || t.taskWorkspace.missingInSourceLabel },
                  { label: t.taskWorkspace.instructorLabel, value: r.leadInstructor || t.taskWorkspace.missingInSourceLabel },
                  { label: isRtl ? 'الجلسات المكتملة / المجدولة / الملغاة / المؤجلة' : 'Sessions (Done / Sched / Canc / Resched)', value: `${r.completedSessions} / ${r.scheduledSessions} / ${r.cancelledSessions} / ${r.rescheduledSessions}`, mono: true },
                  { label: isRtl ? 'المتدربون المسجلون' : 'Enrolled Crew', value: String(r.enrolledCrewCount), mono: true },
                  { label: isRtl ? 'حضور كامل جميع الجلسات' : 'Full Session Attendance', value: String(r.fullAttendanceCrewCount), mono: true },
                  { label: isRtl ? 'حضور جزئي (بعض الجلسات فقط)' : 'Partial Attendance (Subset of Sessions)', value: String(r.partialAttendanceCrewCount), mono: true, tone: r.partialAttendanceCrewCount > 0 ? 'warn' : 'neutral' },
                ],
              })
            }
          />

          <S8DataTable
            title={t.sections.sessionsAttendanceTitle}
            subtitle={`${report.kpis.activeSessionsCount} ${isRtl ? 'نشطة' : 'active'} · ${report.kpis.rescheduledSessionsCount} ${isRtl ? 'مؤجلة' : 'rescheduled'} · ${report.kpis.cancelledSessionsCount} ${isRtl ? 'ملغاة' : 'cancelled'} · ${report.kpis.incompleteSessionsCount} ${isRtl ? 'ناقصة' : 'incomplete'}`}
            columns={sessionColumns}
            rows={report.sessionRows}
            getRowKey={(r) => r.sessionId}
            isMobilePreview={isCompactFrame}
            emptyLabel={t.sections.noRecords}
            emptyHint={emptyHintText}
            onResetFilters={hasActiveFilters ? handleResetFilters : undefined}
            resetLabel={t.resetFilters}
            onRowClick={(r) =>
              setDrillDown({
                title: `${r.sessionId} · ${r.course}`,
                subtitle: `${r.classCode || (isRtl ? 'غير مرتبط بصف' : 'Unlinked')} · ${r.date} ${r.start}–${r.end}`,
                fields: [
                  { label: t.taskWorkspace.classBatchLabel, value: r.classCode ? `${r.classCode} · ${isRtl ? r.classTitleAr : r.classTitle}` : t.taskWorkspace.unassignedLabel },
                  { label: t.taskWorkspace.sessionDateLabel, value: `${r.date} · ${r.start}–${r.end}`, mono: true },
                  ...(r.originalDate
                    ? [{ label: t.taskWorkspace.originalSessionDateLabel, value: r.originalDate, mono: true, tone: 'warn' as const }]
                    : []),
                  ...(r.rescheduleReason
                    ? [{ label: isRtl ? 'سبب إعادة الجدولة' : 'Reschedule Reason', value: r.rescheduleReason }]
                    : []),
                  ...(r.cancellationReason
                    ? [{ label: isRtl ? 'سبب الإلغاء' : 'Cancellation Reason', value: r.cancellationReason, tone: 'err' as const }]
                    : []),
                  { label: t.taskWorkspace.locationRoomLabel, value: [r.location, r.room].filter(Boolean).join(' · ') || t.taskWorkspace.missingInSourceLabel },
                  { label: t.taskWorkspace.instructorLabel, value: r.instructor || t.taskWorkspace.missingInSourceLabel },
                  { label: isRtl ? 'المسجلون / الحاضرون' : 'Enrolled / Attended', value: r.enrolledCount === null ? t.taskWorkspace.missingInSourceLabel : `${r.attendedCount ?? '—'} / ${r.enrolledCount}`, mono: true },
                  { label: isRtl ? 'حقول ناقصة' : 'Missing Data Flags', value: r.missingFields.length ? r.missingFields.join(', ') : (isRtl ? 'لا يوجد' : 'None') },
                ],
              })
            }
          />
        </div>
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
            subtitle={`${report.programmeRows.length} ${t.kpis.activeProgrammesSuffix} · ${report.kpis.programmeAvgCompletionPct ?? 0}%`}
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
            emptyHint={emptyHintText}
            onResetFilters={hasActiveFilters ? handleResetFilters : undefined}
            resetLabel={t.resetFilters}
          />
        </div>
      );
    }

    if (activeDomain === 'instructors') {
      return (
        <S8DataTable
          title={t.nav.instructors}
          subtitle={`${report.instructorRows.length} ${t.kpis.activeInstructorsSuffix} · ${report.kpis.instructorTotalHours} ${t.sections.scheduledHoursSuffix}`}
          columns={instructorColumns}
          rows={report.instructorRows}
          getRowKey={(r) => r.instructorName}
          isMobilePreview={isCompactFrame}
          emptyLabel={t.sections.noRecords}
          emptyHint={emptyHintText}
          onResetFilters={hasActiveFilters ? handleResetFilters : undefined}
          resetLabel={t.resetFilters}
          onRowClick={(r) =>
            setDrillDown({
              title: r.instructorName,
              subtitle: t.statuses[r.workloadLevel],
              fields: [
                { label: isRtl ? 'الجلسات النشطة' : 'Active Sessions', value: String(r.sessionsCount), mono: true },
                { label: isRtl ? 'الساعات المجدولة' : 'Scheduled Hours', value: `${r.scheduledHours} h`, mono: true },
                { label: isRtl ? 'مقاعد التدريب' : 'Seat Enrollments', value: String(r.totalTrainees), mono: true },
                { label: isRtl ? 'متدربون فريدون مرتبطون' : 'Distinct Crew Linked', value: r.distinctCrewCount !== null ? String(r.distinctCrewCount) : t.states.dataUnavailableValue, mono: true },
                { label: isRtl ? 'التقييمات' : 'Evaluations', value: `${r.evaluationsCount} (${r.failedEvaluationsCount} ${isRtl ? 'رسوب' : 'failed'})`, mono: true },
                { label: isRtl ? 'الدورات' : 'Courses', value: r.primaryCourses.join(', ') || '—' },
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
            subtitle={
              report.kpis.resourceAvgUtilisationPct !== null
                ? `${t.sections.averageUtilPrefix} ${report.kpis.resourceAvgUtilisationPct}%`
                : t.states.dataUnavailableValue
            }
            columns={resourceColumns}
            rows={report.resourceRows}
            getRowKey={(r) => r.resourceName}
            isMobilePreview={isCompactFrame}
            emptyLabel={t.sections.noRecords}
            emptyHint={emptyHintText}
            onResetFilters={hasActiveFilters ? handleResetFilters : undefined}
            resetLabel={t.resetFilters}
          />
          {report.fssPendingRequests.length > 0 ? (
            <section className="rounded-xl border border-slate-200 bg-white p-4">
              <h3 className="text-sm font-semibold text-slate-900">{t.sections.fssRequestsTitle}</h3>
              <ul className="mt-3 divide-y divide-slate-100 text-xs">
                {report.fssPendingRequests.map((req) => {
                  const crew = activeDataset.crew.find((c) => c.id === req.crewId);
                  const crewLabel = crew ? (isRtl ? crew.nameAr || crew.name : crew.name) : req.crewId;
                  return (
                    <li key={req.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2">
                      <span className="font-medium text-slate-800">{req.desc} · {crewLabel}</span>
                      <span className="font-mono-num text-slate-500">
                        {isRtl ? `المطلوب ${req.need}` : `Need ${req.need}`} · {req.status}
                      </span>
                    </li>
                  );
                })}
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
            subtitle={`${report.remedialRows.length} ${t.sections.remedialSubtitleSuffix}`}
            columns={assessmentColumns}
            rows={report.remedialRows}
            getRowKey={(r) => `rem-${r.id}`}
            isMobilePreview={isCompactFrame}
            emptyLabel={t.sections.noRecords}
            emptyHint={emptyHintText}
            onResetFilters={hasActiveFilters ? handleResetFilters : undefined}
            resetLabel={t.resetFilters}
          />
          <S8DataTable
            title={t.nav.assessments}
            subtitle={`${t.sections.passRatePrefix} ${report.kpis.assessmentPassRatePct ?? 0}% (${report.assessmentRows.length} ${t.sections.assessmentsUnit})`}
            columns={assessmentColumns}
            rows={report.assessmentRows}
            getRowKey={(r) => r.id}
            isMobilePreview={isCompactFrame}
            emptyLabel={t.sections.noRecords}
            emptyHint={emptyHintText}
            onResetFilters={hasActiveFilters ? handleResetFilters : undefined}
            resetLabel={t.resetFilters}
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
          subtitle={`${report.evidenceGapRows.length} ${t.sections.gapsSubtitleSuffix}`}
          columns={evidenceGapColumns}
          rows={report.evidenceGapRows}
          getRowKey={(r) => r.gapId}
          isMobilePreview={isCompactFrame}
          emptyLabel={t.sections.noRecords}
          emptyHint={emptyHintText}
          onResetFilters={hasActiveFilters ? handleResetFilters : undefined}
          resetLabel={t.resetFilters}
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
        subtitle={`${report.departmentBottlenecks.length} ${t.sections.departmentsRankedSuffix}`}
        columns={deptColumns}
        rows={report.departmentBottlenecks}
        getRowKey={(r) => r.department}
        isMobilePreview={isCompactFrame}
        emptyLabel={t.sections.noRecords}
        emptyHint={emptyHintText}
        onResetFilters={hasActiveFilters ? handleResetFilters : undefined}
        resetLabel={t.resetFilters}
      />
    );
  };

  const limitationsList = isRtl
    ? (activeDataset?.limitationsAr?.length ? activeDataset.limitationsAr : activeDataset?.limitations) ?? []
    : activeDataset?.limitations ?? [];

  const qualityWarningsList = isRtl
    ? report?.dataQualityWarningsAr ?? []
    : report?.dataQualityWarnings ?? [];

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} lang={locale} className="min-h-screen bg-slate-100/80 text-slate-900">
      {/* 3-Zone Top Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-[#0A1E46] text-white no-print">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-8 px-5 py-3">
          <span className="font-display text-base font-bold tracking-tight whitespace-nowrap shrink-0">
            {t.appBrand}
          </span>

          <nav className="hidden lg:flex items-center gap-5 text-xs font-medium text-slate-200">
            {(['overview', 'crew_compliance', 'expirations', 'tasks_bottlenecks', 'sessions_attendance', 'departments'] as const).map((id) => (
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
              {limitationsList.length ? (
                <span className="ms-2 text-slate-600">
                  · {limitationsList.join(' · ')}
                </span>
              ) : null}
              {qualityWarningsList.length ? (
                <p className="mt-1 text-amber-800">
                  {qualityWarningsList.join(' · ')}
                </p>
              ) : null}
            </div>
          </div>

          <div className={`grid ${isCompactFrame ? 'grid-cols-1' : 'grid-cols-1 xl:grid-cols-[248px_1fr]'}`}>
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
                departments={departmentOptions}
                courses={courseOptions}
                classes={classOptions}
                isRtl={isRtl}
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
        backLabel={t.backToReport}
        onClose={() => setDrillDown(null)}
      />
    </div>
  );
}
