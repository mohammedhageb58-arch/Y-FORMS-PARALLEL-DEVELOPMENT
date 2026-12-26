import type {
  S8ClassProgressRow,
  S8CrewComplianceRow,
  S8CrewItemLifecycleState,
  S8CrewRecord,
  S8Locale,
  S8ProgrammeProgressRow,
  S8TaskViewRow,
} from '../../contracts/s8-reporting.contract.ts';
import type {
  S8DrillDownDetail,
  S8DrillDownDetailCard,
  S8DrillDownField,
} from './components/S8DrillDownDrawer.tsx';
import { formatS8TaskWorkspaceHeadline } from './engine.ts';
import { S8_I18N } from './i18n.ts';

export interface S8DetailSourceNavigationRef {
  readonly kind: 'task' | 'session' | 'crew' | 'assessment';
  readonly id: string;
}

function lifecycleTone(state: S8CrewItemLifecycleState): 'neutral' | 'ok' | 'warn' | 'err' {
  if (state === 'VERIFIED_VALID') return 'ok';
  if (state === 'VERIFIED_EXPIRED') return 'err';
  if (
    state === 'VERIFIED_EXPIRING' ||
    state === 'EVIDENCE_SUBMITTED_PENDING' ||
    state === 'COMPLETED_EVIDENCE_MISSING' ||
    state === 'TRAINING_NOT_COMPLETED'
  ) {
    return 'warn';
  }
  return 'neutral';
}

export function buildS8TaskWorkspaceDetail(
  row: S8TaskViewRow,
  locale: S8Locale,
  options?: {
    readonly departmentLabel?: string;
    readonly crewList?: readonly S8CrewRecord[];
    readonly onNavigateToSource?: (ref: S8DetailSourceNavigationRef) => void;
  },
): S8DrillDownDetail {
  const t = S8_I18N[locale];
  const isRtl = locale === 'ar';
  const { task: r, dueDate, dueState, context: ctx } = row;
  const priKey = (r.priority || r.pri || 'normal').toLowerCase() as keyof typeof t.taskPriorities;
  const originKey = ctx.sourceOrigin as keyof typeof t.taskOrigins;
  const deptName = options?.departmentLabel || r.department;

  const localizedCrew = ctx.crewDisplay
    ? (isRtl
        ? options?.crewList?.find((c) => c.id === r.crewId)?.nameAr || ctx.crewDisplay
        : ctx.crewDisplay)
    : t.taskWorkspace.departmentalScope;

  const scheduleTone: S8DrillDownField['tone'] =
    dueState === 'OVERDUE' ? 'err' : dueState === 'ON_HOLD' ? 'warn' : dueState === 'DONE' ? 'ok' : 'neutral';

  // Priority A: Task Identity
  const identityGrid: S8DrillDownField[] = [
    { label: t.taskWorkspace.crewLabel, value: localizedCrew },
    { label: t.taskWorkspace.dueDateLabel, value: dueDate || '—', mono: true },
    { label: t.taskWorkspace.scheduleStateLabel, value: t.taskStates[dueState], tone: scheduleTone },
    { label: t.taskWorkspace.priorityLabel, value: t.taskPriorities[priKey] ?? (r.priority || r.pri || 'normal') },
    {
      label: t.taskWorkspace.workflowStatusLabel,
      value: t.taskWorkflowStatuses[r.status as keyof typeof t.taskWorkflowStatuses] ?? r.status,
    },
    ...(r.doneAt
      ? [{ label: t.taskWorkspace.completedAtLabel, value: r.doneAt.slice(0, 10), mono: true, tone: 'ok' as const }]
      : []),
  ];

  // Priority B: Training Identification (Course, Class/Batch, Session, Training Date cleanly separated)
  const courseDisplay =
    (isRtl ? ctx.courseNameAr : ctx.courseName) || t.taskWorkspace.notApplicableLabel;
  const courseIdentityDisplay = ctx.courseCode || ctx.courseId || t.taskWorkspace.notApplicableLabel;

  const fieldsTrainingId: S8DrillDownField[] = [
    { label: t.taskWorkspace.courseLabel, value: courseDisplay },
    {
      label: t.taskWorkspace.courseIdentityLabel,
      value: courseIdentityDisplay,
      mono: Boolean(ctx.courseCode || ctx.courseId),
    },
    {
      label: t.taskWorkspace.classBatchLabel,
      value: isRtl ? ctx.classDisplayAr : ctx.classDisplayEn,
      tone: ctx.classCode ? 'neutral' : 'warn',
    },
    {
      label: t.taskWorkspace.sessionLabel,
      value: isRtl ? ctx.sessionDisplayAr : ctx.sessionDisplayEn,
    },
    {
      label: t.taskWorkspace.trainingDateLabel,
      value: isRtl ? ctx.trainingDateDisplayAr : ctx.trainingDateDisplayEn,
      mono: Boolean(ctx.sessionDate || ctx.trainingCompletedDate),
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
    ...(ctx.locationAndRoom || ctx.sessionId || ctx.classCode
      ? [
          {
            label: t.taskWorkspace.locationRoomLabel,
            value: ctx.locationAndRoom || t.taskWorkspace.missingInSourceLabel,
          },
        ]
      : []),
    ...(ctx.instructor || ctx.sessionId || ctx.classCode
      ? [
          {
            label: t.taskWorkspace.instructorLabel,
            value: ctx.instructor || t.taskWorkspace.missingInSourceLabel,
          },
        ]
      : []),
    ...(ctx.attendanceSummaryEn || ctx.attendanceSummaryAr
      ? [
          {
            label: t.taskWorkspace.attendanceLabel,
            value: (isRtl ? ctx.attendanceSummaryAr : ctx.attendanceSummaryEn) || t.taskWorkspace.missingInSourceLabel,
          },
        ]
      : []),
  ];

  // Priority C: Required Action & Evidence
  const actionTypeValue = ctx.isEvidenceFollowup
    ? t.taskWorkspace.actionPurposeFollowup
    : ctx.scopeType === 'COURSE_UNSCHEDULED'
      ? t.taskWorkspace.actionPurposeNew
      : t.taskWorkspace.actionPurposeAdmin;

  const fieldsAction: S8DrillDownField[] = [
    {
      label: t.taskWorkspace.actionTypeLabel,
      value: actionTypeValue,
      tone: ctx.isEvidenceFollowup ? 'warn' : 'neutral',
    },
    {
      label: t.taskWorkspace.whatToDoLabel,
      value: isRtl ? ctx.requiredActionAr : ctx.requiredActionEn,
    },
    {
      label: t.taskWorkspace.deliverableLabel,
      value: (isRtl ? r.deliverableAr : r.deliverable) || (isRtl && r.titleAr ? r.titleAr : r.title),
    },
    {
      label: t.taskWorkspace.evidenceStateLabel,
      value: isRtl ? ctx.evidenceSummaryAr : ctx.evidenceSummaryEn,
      tone: ctx.evidenceStatus === 'REJECTED' ? 'err' : ctx.evidenceStatus === 'RECORDED' ? 'warn' : 'neutral',
    },
  ];

  // Priority D: Technical Identifiers & Audit Details (Collapsed by default)
  const techFields: S8DrillDownField[] = [
    { label: 'Task ID', value: r.id, mono: true },
    { label: t.taskWorkspace.scopeLabel, value: isRtl ? ctx.scopeLabelAr : ctx.scopeLabelEn },
    { label: t.taskWorkspace.originLabel, value: t.taskOrigins[originKey] ?? ctx.sourceOrigin },
    { label: t.taskWorkspace.sourceRefLabel, value: ctx.sourceRecordRef || r.id, mono: true },
    ...(ctx.courseId ? [{ label: 'Course Record ID', value: ctx.courseId, mono: true }] : []),
    ...(ctx.trainingRecordId ? [{ label: 'Training Record ID', value: ctx.trainingRecordId, mono: true }] : []),
    ...(ctx.sessionId ? [{ label: 'Session ID', value: ctx.sessionId, mono: true }] : []),
    ...(ctx.linkedEvidenceRef ? [{ label: t.taskWorkspace.linkedEvidenceLabel, value: ctx.linkedEvidenceRef, mono: true }] : []),
    ...(ctx.linkedAssessmentRef ? [{ label: t.taskWorkspace.linkedAssessmentLabel, value: ctx.linkedAssessmentRef, mono: true }] : []),
    ...(ctx.linkedFssReqRef ? [{ label: t.taskWorkspace.linkedFssLabel, value: ctx.linkedFssReqRef, mono: true }] : []),
    ...(ctx.rosterSummaryEn || ctx.rosterSummaryAr
      ? [{ label: t.taskWorkspace.rosterLabel, value: (isRtl ? ctx.rosterSummaryAr : ctx.rosterSummaryEn) || '—' }]
      : []),
    ...(ctx.unassignedReasonEn || ctx.unassignedReasonAr
      ? [{ label: 'Context Note', value: (isRtl ? ctx.unassignedReasonAr : ctx.unassignedReasonEn) || '—' }]
      : []),
  ];

  const auditFields: S8DrillDownField[] =
    ctx.auditHistory.length > 0
      ? ctx.auditHistory.map((entry, idx) => ({
          label: `${idx + 1}. ${entry.timestamp}`,
          value: entry.actor ? `${entry.actor} — ${entry.action}` : entry.action,
        }))
      : [{ label: t.taskWorkspace.auditHistoryLabel, value: t.taskWorkspace.auditEmptyLabel }];

  return {
    kicker: t.taskWorkspace.priorityAHeading,
    title: formatS8TaskWorkspaceHeadline(r, locale),
    subtitle: `${deptName} · ${t.taskStates[dueState]}`,
    identityGrid,
    sections: [
      { heading: t.taskWorkspace.priorityBHeading, fields: fieldsTrainingId },
      { heading: t.taskWorkspace.priorityCHeading, fields: fieldsAction },
    ],
    disclosure: {
      heading: t.taskWorkspace.priorityDHeading,
      defaultOpen: false,
      sections: [
        { heading: t.taskWorkspace.sourceRefLabel, fields: techFields },
        { heading: t.taskWorkspace.auditHistoryLabel, fields: auditFields },
      ],
    },
    actionLabel: options?.onNavigateToSource
      ? isRtl
        ? 'فتح في تبويب المهام الأصلي (قراءة فقط)'
        : 'Open Source Task Record'
      : undefined,
    onAction: options?.onNavigateToSource
      ? () => options.onNavigateToSource?.({ kind: 'task', id: r.id })
      : undefined,
  };
}

export function buildS8CrewStatusDetail(
  row: S8CrewComplianceRow,
  locale: S8Locale,
  options?: {
    readonly initialFilterId?: string;
    readonly taskRows?: readonly S8TaskViewRow[];
    readonly onOpenTask?: (taskRow: S8TaskViewRow) => void;
  },
): S8DrillDownDetail {
  const t = S8_I18N[locale];
  const isRtl = locale === 'ar';

  const readinessTone: S8DrillDownField['tone'] =
    row.readinessStatus === 'ELIGIBLE'
      ? 'ok'
      : row.readinessStatus === 'EXPIRED' || row.readinessStatus === 'INELIGIBLE'
        ? 'err'
        : 'warn';

  const detailCards: S8DrillDownDetailCard[] = row.items.map((item) => {
    const linkedTaskRow = item.linkedTaskId
      ? options?.taskRows?.find((tr) => tr.task.id === item.linkedTaskId)
      : undefined;

    const meta: { label: string; value: string; mono?: boolean }[] = [];
    if (item.courseCode) meta.push({ label: t.taskWorkspace.courseIdentityLabel, value: item.courseCode, mono: true });
    if (item.completedDate) meta.push({ label: t.crewStatus.completedDateLabel, value: item.completedDate, mono: true });
    if (item.expiryDate) {
      const daysText = item.daysRemaining !== null ? ` (${item.daysRemaining}d)` : '';
      meta.push({ label: t.crewStatus.expiryDateLabel, value: `${item.expiryDate}${daysText}`, mono: true });
    }
    if (item.documentRef) meta.push({ label: t.crewStatus.docRefLabel, value: item.documentRef, mono: true });

    const rows: S8DrillDownField[] = [
      {
        label: t.crewStatus.missingWhatLabel,
        value: isRtl ? item.missingWhatAr : item.missingWhatEn,
        tone: item.countBucket === 'UNVERIFIED_PENDING' || item.countBucket === 'EXPIRED' ? 'warn' : 'neutral',
      },
      {
        label: t.crewStatus.reasonLabel,
        value: isRtl ? item.reasonAr : item.reasonEn,
      },
      {
        label: t.crewStatus.nextActionLabel,
        value: isRtl ? item.nextActionAr : item.nextActionEn,
      },
    ];

    return {
      id: item.recordId,
      filterId: item.countBucket,
      title: item.courseCode ? `${item.itemName} (${item.courseCode})` : item.itemName,
      statusLabel: t.crewStatus.lifecycleStates[item.lifecycleState],
      statusTone: lifecycleTone(item.lifecycleState),
      meta,
      rows,
      actionLabel: linkedTaskRow && options?.onOpenTask ? t.crewStatus.openLinkedTaskLabel : undefined,
      onAction: linkedTaskRow && options?.onOpenTask ? () => options.onOpenTask?.(linkedTaskRow) : undefined,
    };
  });

  const noticeCards: S8DrillDownDetailCard[] = row.supplementalNotices.map((notice) => {
    const linkedTaskRow = notice.linkedTaskId
      ? options?.taskRows?.find((tr) => tr.task.id === notice.linkedTaskId)
      : undefined;
    return {
      id: notice.id,
      filterId: 'NOTICE',
      title: notice.itemName,
      statusLabel: t.crewStatus.lifecycleStates[notice.lifecycleState],
      statusTone: lifecycleTone(notice.lifecycleState),
      rows: [
        { label: t.crewStatus.reasonLabel, value: isRtl ? notice.detailAr : notice.detailEn },
        { label: t.crewStatus.nextActionLabel, value: isRtl ? notice.nextActionAr : notice.nextActionEn },
      ],
      actionLabel: linkedTaskRow && options?.onOpenTask ? t.crewStatus.openLinkedTaskLabel : undefined,
      onAction: linkedTaskRow && options?.onOpenTask ? () => options.onOpenTask?.(linkedTaskRow) : undefined,
    };
  });

  return {
    kicker: t.nav.crew_compliance,
    title: isRtl ? row.nameAr : row.name,
    subtitle: `${row.staffId} · ${row.rank} · ${row.fleet} · ${row.crewStatus}`,
    identityGrid: [
      {
        label: isRtl ? 'حالة التأهيل' : 'Qualification Status',
        value: t.statuses[row.readinessStatus],
        tone: readinessTone,
      },
      {
        label: isRtl ? 'أقرب انتهاء موثق' : 'Next Verified Expiry',
        value: row.nextExpiryDate ?? '—',
        mono: true,
      },
      {
        label: isRtl ? 'المهام المفتوحة' : 'Open Tasks',
        value: String(row.openTasksCount),
        mono: true,
      },
      {
        label: t.crewStatus.summaryFilterAll,
        value: String(row.totalItems),
        mono: true,
      },
    ],
    summaryFilters: [
      { id: 'ALL', label: t.crewStatus.summaryFilterAll, count: row.totalItems, tone: 'neutral' },
      { id: 'VALID', label: t.crewStatus.summaryFilterValid, count: row.validItems, tone: 'ok' },
      {
        id: 'EXPIRING_SOON',
        label: t.crewStatus.summaryFilterExpiring,
        count: row.expiringSoonItems,
        tone: row.expiringSoonItems > 0 ? 'warn' : 'neutral',
      },
      {
        id: 'EXPIRED',
        label: t.crewStatus.summaryFilterExpired,
        count: row.expiredItems,
        tone: row.expiredItems > 0 ? 'err' : 'neutral',
      },
      {
        id: 'UNVERIFIED_PENDING',
        label: t.crewStatus.summaryFilterPending,
        count: row.pendingEvidenceCount,
        tone: row.pendingEvidenceCount > 0 ? 'warn' : 'neutral',
      },
    ],
    initialFilterId: options?.initialFilterId ?? 'ALL',
    cardsHeading: t.crewStatus.itemsSectionTitle,
    detailCards,
    emptyCardsMessage: t.crewStatus.noMatchingItems,
    noticesHeading: t.crewStatus.noticesSectionTitle,
    noticeCards,
  };
}

export function buildS8ClassRosterDetail(
  r: S8ClassProgressRow,
  locale: S8Locale,
  initialFilterId = 'ALL',
): S8DrillDownDetail {
  const t = S8_I18N[locale];
  const isRtl = locale === 'ar';
  return {
    kicker: t.sections.classesSummaryTitle,
    title: `${r.code} · ${isRtl ? r.titleAr : r.title}`,
    subtitle: `${r.courseName} · ${r.fleet} · ${r.sessionDateSpan}`,
    identityGrid: [
      { label: t.taskWorkspace.courseLabel, value: r.courseName },
      { label: t.taskWorkspace.classStatusLabel, value: r.status },
      { label: t.taskWorkspace.locationRoomLabel, value: r.location || t.taskWorkspace.missingInSourceLabel },
      { label: t.taskWorkspace.instructorLabel, value: r.leadInstructor || t.taskWorkspace.missingInSourceLabel },
    ],
    summaryFilters: [
      { id: 'ALL', label: t.rosters.classAll, count: r.enrolledCrewCount, tone: 'neutral' },
      { id: 'FULL', label: t.rosters.classFull, count: r.fullAttendanceCrewCount, tone: 'ok' },
      {
        id: 'PARTIAL',
        label: t.rosters.classPartial,
        count: r.partialAttendanceCrewCount,
        tone: r.partialAttendanceCrewCount > 0 ? 'warn' : 'neutral',
      },
      {
        id: 'ZERO',
        label: t.rosters.classZero,
        count: r.zeroAttendanceCrewCount,
        tone: r.zeroAttendanceCrewCount > 0 ? 'err' : 'neutral',
      },
    ],
    initialFilterId,
    cardsHeading: t.taskWorkspace.rosterLabel,
    emptyCardsMessage: t.crewStatus.noMatchingItems,
    detailCards: r.crewAttendanceRoster.map((entry) => ({
      id: entry.crewId,
      filterId: entry.classification,
      title: `${entry.staffId} · ${isRtl ? entry.crewNameAr : entry.crewName}`,
      statusLabel:
        entry.classification === 'FULL'
          ? t.rosters.classFull
          : entry.classification === 'PARTIAL'
            ? t.rosters.classPartial
            : entry.classification === 'ZERO'
              ? t.rosters.classZero
              : t.rosters.pendingSessionsLabel,
      statusTone:
        entry.classification === 'FULL'
          ? 'ok'
          : entry.classification === 'PARTIAL'
            ? 'warn'
            : entry.classification === 'ZERO'
              ? 'err'
              : 'neutral',
      meta:
        entry.totalCompletedSessions > 0
          ? [
              {
                label: t.taskWorkspace.attendanceLabel,
                value: `${entry.attendedSessions} / ${entry.totalCompletedSessions} ${t.rosters.sessionsAttendedSuffix}`,
                mono: true,
              },
            ]
          : undefined,
    })),
  };
}

export function buildS8ProgrammeRosterDetail(
  r: S8ProgrammeProgressRow,
  locale: S8Locale,
  initialFilterId = 'ALL',
): S8DrillDownDetail {
  const t = S8_I18N[locale];
  const isRtl = locale === 'ar';
  return {
    kicker: t.nav.programmes,
    title: `${r.code} · ${isRtl ? r.titleAr : r.title}`,
    subtitle: `${r.category} · ${r.fleet} · ${r.completionPct}%`,
    summaryFilters: [
      { id: 'ALL', label: t.rosters.progAll, count: r.enrolled, tone: 'neutral' },
      { id: 'COMPLETED', label: t.rosters.progCompleted, count: r.completed, tone: 'ok' },
      { id: 'IN_PROGRESS', label: t.rosters.progInProgress, count: r.inProgress, tone: 'warn' },
      { id: 'NOT_STARTED', label: t.rosters.progNotStarted, count: r.notStarted, tone: 'neutral' },
    ],
    initialFilterId,
    cardsHeading: t.taskWorkspace.rosterLabel,
    emptyCardsMessage: t.crewStatus.noMatchingItems,
    detailCards: r.rosterMembers.map((member) => ({
      id: member.crewId,
      filterId: member.bucket,
      title: `${member.staffId} · ${isRtl ? member.nameAr : member.name}`,
      statusLabel:
        member.bucket === 'COMPLETED'
          ? t.rosters.progCompleted
          : member.bucket === 'IN_PROGRESS'
            ? t.rosters.progInProgress
            : t.rosters.progNotStarted,
      statusTone: member.bucket === 'COMPLETED' ? 'ok' : member.bucket === 'IN_PROGRESS' ? 'warn' : 'neutral',
    })),
  };
}
