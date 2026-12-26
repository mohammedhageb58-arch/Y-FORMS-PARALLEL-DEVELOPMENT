import type {
  S8ClassProgressRow,
  S8ClassRecord,
  S8CrewComplianceRow,
  S8CrewRecord,
  S8DepartmentBottleneckRow,
  S8EvidenceGapRow,
  S8EvidenceRecord,
  S8ExpiryRow,
  S8ExpiryWindowBucket,
  S8FilterState,
  S8InputDataset,
  S8InstructorWorkloadRow,
  S8MetricDependencyNotice,
  S8ProgrammeProgressRow,
  S8QualificationStatus,
  S8ReportSnapshot,
  S8ResourceUtilisationRow,
  S8SessionAttendanceRow,
  S8SessionRecord,
  S8TaskClassLinkStatus,
  S8TaskOperationalContext,
  S8TaskRecord,
  S8TaskScopeType,
  S8TaskViewRow,
} from '../../contracts/s8-reporting.contract.ts';
import { isValidIsoDate } from './adapter.ts';

export const DEFAULT_S8_FILTERS: S8FilterState = {
  dateFrom: '',
  dateTo: '',
  dateScope: 'ALL_RELEVANT',
  fleet: 'ALL',
  department: 'ALL',
  course: 'ALL',
  classId: 'ALL',
  category: 'All',
  status: 'ALL',
  searchQuery: '',
};

const MS_PER_DAY = 86_400_000;

export function diffDaysIso(targetDate: string, asOfDate: string): number | null {
  if (!isValidIsoDate(targetDate) || !isValidIsoDate(asOfDate)) return null;
  const t = Date.parse(`${targetDate}T00:00:00Z`);
  const a = Date.parse(`${asOfDate}T00:00:00Z`);
  return Math.round((t - a) / MS_PER_DAY);
}

export function classifyExpiryBucket(daysRemaining: number | null): S8ExpiryWindowBucket {
  if (daysRemaining === null) return 'NO_EXPIRY';
  if (daysRemaining < 0) return 'EXPIRED';
  if (daysRemaining <= 30) return 'D1_30';
  if (daysRemaining <= 60) return 'D31_60';
  if (daysRemaining <= 90) return 'D61_90';
  return 'VALID_90_PLUS';
}

function parseHmHours(start: string, end: string): number {
  const sm = /^(\d{1,2}):(\d{2})$/.exec(String(start || '').trim());
  const em = /^(\d{1,2}):(\d{2})$/.exec(String(end || '').trim());
  if (!sm || !em) return 0;
  const sMins = Number(sm[1]) * 60 + Number(sm[2]);
  const eMins = Number(em[1]) * 60 + Number(em[2]);
  return eMins > sMins ? Number(((eMins - sMins) / 60).toFixed(2)) : 0;
}

function inDateRange(dateStr: string | undefined, from: string, to: string): boolean {
  if (!from && !to) return true;
  const d = String(dateStr || '').slice(0, 10);
  if (!isValidIsoDate(d)) return false;
  if (from && isValidIsoDate(from) && d < from) return false;
  if (to && isValidIsoDate(to) && d > to) return false;
  return true;
}

function matchesSearch(haystack: ReadonlyArray<string | undefined | null>, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return haystack.some((v) => String(v || '').toLowerCase().includes(q));
}

function uniqueStrings(arr: ReadonlyArray<string> | undefined): string[] {
  if (!Array.isArray(arr)) return [];
  return [...new Set(arr.map((x) => String(x || '').trim()).filter(Boolean))];
}

function normalizeScopeType(task: S8TaskRecord, hasSession: boolean, hasClass: boolean): S8TaskScopeType {
  if (
    task.scopeType === 'CLASS_SESSION' ||
    task.scopeType === 'CLASS' ||
    task.scopeType === 'CREW_REQUIREMENT' ||
    task.scopeType === 'COURSE_UNSCHEDULED' ||
    task.scopeType === 'DEPARTMENTAL'
  ) {
    return task.scopeType;
  }
  if (hasSession) return 'CLASS_SESSION';
  if (hasClass) return 'CLASS';
  if (task.crewId) return 'CREW_REQUIREMENT';
  return 'DEPARTMENTAL';
}

const SCOPE_LABELS: Readonly<Record<S8TaskScopeType, { readonly en: string; readonly ar: string }>> = {
  CLASS_SESSION: {
    en: 'Scheduled Session Task (Class & Session Linked)',
    ar: 'مهمة مرتبطة بصف وجلسة محددة',
  },
  CLASS: {
    en: 'Class / Batch Task (Multi-Session Cohort)',
    ar: 'مهمة مرتبطة بصف / دفعة تدريبية',
  },
  CREW_REQUIREMENT: {
    en: 'Individual Crew Qualification / Record Action',
    ar: 'إجراء متطلب تأهيل فردي لطاقم محدد',
  },
  COURSE_UNSCHEDULED: {
    en: 'Course Requirement (No Class/Session Scheduled Yet)',
    ar: 'متطلب دورة تدريبية (دون صف أو جلسة مجدولة بعد)',
  },
  DEPARTMENTAL: {
    en: 'Departmental Operational Deliverable (No Class Linked)',
    ar: 'مخرج تشغيلي إداري (غير مرتبط بصف محدد)',
  },
};

export interface S8LookupMaps {
  readonly crewMap: Map<string, S8CrewRecord>;
  readonly classMap: Map<string, S8ClassRecord>;
  readonly sessionMap: Map<string, S8SessionRecord>;
  readonly evidenceMap: Map<string, S8EvidenceRecord>;
  readonly courseNameMap: Map<string, string>;
  readonly roomLocationMap: Map<string, string>;
}

export function resolveTaskOperationalContext(
  task: S8TaskRecord,
  dataset: S8InputDataset,
  maps: S8LookupMaps,
): S8TaskOperationalContext {
  const sessionRec = task.sessionId ? maps.sessionMap.get(String(task.sessionId)) : undefined;
  const resolvedClassId = task.classId || sessionRec?.classId;
  const classRec = resolvedClassId ? maps.classMap.get(String(resolvedClassId)) : undefined;
  const crewRec = task.crewId ? maps.crewMap.get(String(task.crewId)) : undefined;
  const evidenceRec = task.evidenceId ? maps.evidenceMap.get(String(task.evidenceId)) : undefined;
  const fssRec = task.fssReqId
    ? dataset.fssReqs.find((f) => String(f.id) === String(task.fssReqId))
    : undefined;
  const asmRec = task.assessmentId
    ? dataset.testResults.find((a) => String(a.id) === String(task.assessmentId))
    : undefined;

  const scopeType = normalizeScopeType(task, Boolean(sessionRec), Boolean(classRec));
  const scopeLabels = SCOPE_LABELS[scopeType];

  const courseName =
    (task.courseId ? maps.courseNameMap.get(String(task.courseId)) : undefined) ||
    sessionRec?.course ||
    classRec?.courseName ||
    task.subject ||
    null;

  let classLinkStatus: S8TaskClassLinkStatus = 'NOT_APPLICABLE';
  if (sessionRec) classLinkStatus = 'LINKED_SESSION';
  else if (classRec) classLinkStatus = 'LINKED_CLASS';
  else if (scopeType === 'COURSE_UNSCHEDULED' || scopeType === 'DEPARTMENTAL') classLinkStatus = 'UNASSIGNED_CLASS';
  else if (task.classId || task.sessionId) classLinkStatus = 'UNASSIGNED_CLASS';

  const room = sessionRec?.room?.trim() || classRec?.defaultRoom?.trim() || '';
  const location =
    sessionRec?.location?.trim() ||
    (room ? maps.roomLocationMap.get(room) || '' : '') ||
    classRec?.location?.trim() ||
    '';
  const locationAndRoom =
    location && room ? `${location} · ${room}` : room || location || null;

  const instructor =
    sessionRec?.instructor?.trim() || classRec?.leadInstructor?.trim() || null;

  const enrolledIds = sessionRec?.traineeIds?.length
    ? sessionRec.traineeIds
    : classRec?.enrolledCrewIds?.length
      ? classRec.enrolledCrewIds
      : [];

  let rosterSummaryEn: string | null = null;
  let rosterSummaryAr: string | null = null;
  if (enrolledIds.length > 0) {
    rosterSummaryEn = `${enrolledIds.length} enrolled crew (${enrolledIds.map((id) => maps.crewMap.get(id)?.name || id).join(', ')})`;
    rosterSummaryAr = `${enrolledIds.length} متدرباً مسجلاً (${enrolledIds.map((id) => maps.crewMap.get(id)?.nameAr || maps.crewMap.get(id)?.name || id).join('، ')})`;
  } else if (typeof sessionRec?.trainees === 'number') {
    rosterSummaryEn = `${sessionRec.trainees} trainees (count only — named roster unavailable)`;
    rosterSummaryAr = `${sessionRec.trainees} متدربين (عدد فقط — القائمة الاسمية غير متوفرة)`;
  } else if (sessionRec || classRec) {
    rosterSummaryEn = 'Roster missing in source snapshot';
    rosterSummaryAr = 'قائمة المتدربين مفقودة في المصدر';
  }

  let attendanceSummaryEn: string | null = null;
  let attendanceSummaryAr: string | null = null;
  if (sessionRec) {
    if (sessionRec.status === 'Cancelled') {
      attendanceSummaryEn = `Cancelled (${sessionRec.cancellationReason || 'No reason recorded'})`;
      attendanceSummaryAr = `ملغاة (${sessionRec.cancellationReason || 'دون سبب مسجل'})`;
    } else if (Array.isArray(sessionRec.attendedCrewIds)) {
      const expected = enrolledIds.length || sessionRec.attendedCrewIds.length;
      attendanceSummaryEn = `${sessionRec.attendedCrewIds.length} / ${expected} attended`;
      attendanceSummaryAr = `حضر ${sessionRec.attendedCrewIds.length} من ${expected}`;
    } else if (sessionRec.status === 'Scheduled' || sessionRec.status === 'Rescheduled') {
      attendanceSummaryEn = 'Pending delivery (session not yet held)';
      attendanceSummaryAr = 'بانتظار التنفيذ (لم تُعقد الجلسة بعد)';
    } else {
      attendanceSummaryEn = 'Attendance log unavailable';
      attendanceSummaryAr = 'سجل الحضور غير متوفر';
    }
  } else if (classRec) {
    const classSessions = dataset.sessions.filter((s) => s.classId === classRec.id);
    const active = classSessions.filter((s) => s.status !== 'Cancelled');
    const cancelled = classSessions.filter((s) => s.status === 'Cancelled');
    attendanceSummaryEn = `${active.length} active session(s), ${cancelled.length} cancelled`;
    attendanceSummaryAr = `${active.length} جلسة نشطة، ${cancelled.length} ملغاة`;
  }

  const originalSessionDate =
    sessionRec?.originalDate ||
    sessionRec?.rescheduledFrom ||
    sessionRec?.rescheduleHistory?.[0]?.fromDate ||
    null;

  let unassignedReasonEn: string | null = null;
  let unassignedReasonAr: string | null = null;
  if (classLinkStatus === 'UNASSIGNED_CLASS') {
    unassignedReasonEn =
      task.classAssignmentNote ||
      'No scheduled class batch or session assigned in source records.';
    unassignedReasonAr =
      task.classAssignmentNoteAr ||
      'لم يُخصص صف أو جلسة تدريبية مجدولة في السجلات المصدرية.';
  } else if (classLinkStatus === 'NOT_APPLICABLE') {
    unassignedReasonEn =
      task.classAssignmentNote ||
      'Not applicable — record action does not belong to a classroom or simulator class.';
    unassignedReasonAr =
      task.classAssignmentNoteAr ||
      'لا ينطبق — هذا الإجراء لا يتبع صفاً أو جلسة تدريبية محددة.';
  }

  return {
    taskId: task.id,
    scopeType,
    scopeLabelEn: scopeLabels.en,
    scopeLabelAr: scopeLabels.ar,
    classLinkStatus,
    courseName,
    classCode: classRec?.code || null,
    classTitle: classRec?.title || null,
    classTitleAr: classRec?.titleAr || classRec?.title || null,
    classStatus: classRec?.status || null,
    sessionId: sessionRec?.id || null,
    sessionNumber: sessionRec?.sessionNumber ?? null,
    sessionDate: sessionRec?.date || null,
    sessionTimeRange: sessionRec ? `${sessionRec.start}–${sessionRec.end}` : null,
    sessionStatus: sessionRec?.status || null,
    originalSessionDate,
    locationAndRoom,
    instructor,
    crewDisplay: crewRec ? crewRec.name : task.crewDisplay || null,
    rosterSummaryEn,
    rosterSummaryAr,
    attendanceSummaryEn,
    attendanceSummaryAr,
    linkedEvidenceRef: evidenceRec ? `${evidenceRec.id} (${evidenceRec.document_ref || 'No Doc Ref'} · ${evidenceRec.status})` : null,
    linkedAssessmentRef: asmRec ? `${asmRec.id} (${asmRec.testCode} · ${asmRec.score}% · ${asmRec.outcome})` : null,
    linkedFssReqRef: fssRec ? `${fssRec.id} (${fssRec.desc} · Need ${fssRec.need} · ${fssRec.status || 'Requested'})` : null,
    sourceOrigin: task.origin || 'Unspecified',
    sourceRecordRef: task.sourceRecordRef || null,
    unassignedReasonEn,
    unassignedReasonAr,
    canonicalRouteNoteEn:
      'Y-FORMS canonical Task Management lives in Dashboard -> Tasks (no standalone URL route in single-file app; host callback required for direct jump).',
    canonicalRouteNoteAr:
      'تُدار المهام الأصلية في تبويب لوحة المعلومات ← المهام (لا يوجد رابط عنوان URL مستقل داخل التطبيق أحادي الملف؛ يتطلب ربط دالة انتقال من التطبيق المضيف).',
  };
}

export function computeS8Report(
  dataset: S8InputDataset,
  filters: Partial<S8FilterState> = {},
): S8ReportSnapshot {
  const f: S8FilterState = { ...DEFAULT_S8_FILTERS, ...filters };
  const asOf = dataset.asOfDate;

  const hasVerifiedTrainingSource =
    dataset.collectionAvailability.trainingRecords === 'available' &&
    dataset.collectionAvailability.evidence === 'available';
  const hasTasksSource = dataset.collectionAvailability.tasks === 'available';
  const hasProgrammesSource = dataset.collectionAvailability.programmes === 'available';
  const hasAssessmentsSource = dataset.collectionAvailability.testResults === 'available';

  const dataQualityWarnings: string[] = [];
  const dataQualityWarningsAr: string[] = [];

  // Build deduplicated maps & detect duplicate source records (Scenario 11)
  const crewMap = new Map<string, S8CrewRecord>();
  const uniqueCrew: S8CrewRecord[] = [];
  for (const c of dataset.crew) {
    const id = String(c.id || '');
    if (!id) continue;
    if (crewMap.has(id)) {
      dataQualityWarnings.push(`Duplicate crew ID skipped: ${id}`);
      dataQualityWarningsAr.push(`تم تجاهل سجل طاقم مكرر للمعرف: ${id}`);
      continue;
    }
    crewMap.set(id, c);
    uniqueCrew.push(c);
  }

  const evidenceMap = new Map<string, S8EvidenceRecord>();
  for (const ev of dataset.evidence) {
    if (ev.id) evidenceMap.set(String(ev.id), ev);
  }

  const classMap = new Map<string, S8ClassRecord>();
  for (const cls of dataset.classes) {
    if (cls.id) classMap.set(String(cls.id), cls);
  }

  const sessionMap = new Map<string, S8SessionRecord>();
  for (const ses of dataset.sessions) {
    if (ses.id) sessionMap.set(String(ses.id), ses);
  }

  const courseNameMap = new Map<string, string>();
  for (const co of dataset.courses) {
    if (co.id) courseNameMap.set(String(co.id), co.name);
    if (co.code) courseNameMap.set(String(co.code), co.name);
  }

  const roomLocationMap = new Map<string, string>();
  for (const rm of dataset.rooms) {
    if (rm.name && rm.location) roomLocationMap.set(rm.name, rm.location);
  }

  const maps: S8LookupMaps = {
    crewMap,
    classMap,
    sessionMap,
    evidenceMap,
    courseNameMap,
    roomLocationMap,
  };

  // Deduplicate trainingRecords by ID and natural signature (crew_id + name + completed + expiry)
  const seenTrIds = new Set<string>();
  const seenTrSigs = new Set<string>();
  const uniqueTrainingRecords = dataset.trainingRecords.filter((tr) => {
    const id = String(tr.id || '');
    if (id && seenTrIds.has(id)) {
      dataQualityWarnings.push(`Duplicate training record ID skipped: ${id}`);
      dataQualityWarningsAr.push(`تم تجاهل سجل تدريب مكرر للمعرف: ${id}`);
      return false;
    }
    if (id) seenTrIds.add(id);
    const sig = `${tr.crew_id}|${String(tr.name || '').trim().toLowerCase()}|${tr.completed || ''}|${tr.expiry || ''}`;
    if (seenTrSigs.has(sig)) {
      dataQualityWarnings.push(`Duplicate training completion skipped for ${tr.crew_id} (${tr.name} · ${tr.completed})`);
      dataQualityWarningsAr.push(`تم تجاهل تكرار لنفس سجل التدريب (${tr.crew_id} · ${tr.name})`);
      return false;
    }
    seenTrSigs.add(sig);
    return true;
  });

  // Check for class cohort membership when class filter is active
  const activeClassFilter = f.classId !== 'ALL' ? classMap.get(f.classId) : undefined;
  const activeClassCrewIds = activeClassFilter?.enrolledCrewIds
    ? new Set(activeClassFilter.enrolledCrewIds)
    : null;

  // 1. Attribute-level crew cohort (Fleet, Category, Class, Crew Status — before free-text searchQuery)
  const attributeFilteredCrew = uniqueCrew.filter((c) => {
    if (f.fleet !== 'ALL' && c.fleet !== f.fleet) return false;
    if (f.category !== 'All' && c.group !== f.category) return false;
    if (activeClassCrewIds && !activeClassCrewIds.has(String(c.id))) return false;
    if (
      f.status !== 'ALL' &&
      ['Active', 'Inactive', 'Suspended'].includes(f.status) &&
      c.status !== f.status
    ) {
      return false;
    }
    return true;
  });
  const attributeFilteredCrewIds = new Set(attributeFilteredCrew.map((c) => String(c.id)));

  // Search-filtered crew (used for Crew Compliance table & KPIs)
  const filteredCrew = attributeFilteredCrew.filter((c) =>
    matchesSearch([c.staffId, c.name, c.nameAr, c.rank, c.fleet, c.base], f.searchQuery),
  );

  // 2. Gather expiry items for crew compliance & expiration reporting.
  //    CRITICAL FIX: Date filter only filters expiryRows when dateScope === 'EXPIRY_DATE',
  //    and NEVER strips valid future expiries from crew readiness calculations!
  const allCrewExpiryItems: S8ExpiryRow[] = [];
  const seenCrewItemKey = new Set<string>();

  for (const tr of uniqueTrainingRecords) {
    const crew = crewMap.get(String(tr.crew_id));
    if (!crew) continue;
    if (!attributeFilteredCrewIds.has(String(crew.id))) continue;
    if (f.course !== 'ALL' && tr.name !== f.course) continue;

    const linkedEv = (tr.evidence_ids || [])
      .map((id) => evidenceMap.get(String(id)))
      .filter((x): x is S8EvidenceRecord => Boolean(x));

    let verificationState = 'NO_EVIDENCE';
    if (linkedEv.some((e) => e.status === 'VERIFIED')) verificationState = 'VERIFIED';
    else if (linkedEv.length > 0 && linkedEv.every((e) => e.status === 'REJECTED'))
      verificationState = 'REJECTED';
    else if (linkedEv.length > 0) verificationState = 'PENDING_VERIFICATION';

    const daysRemaining = diffDaysIso(tr.expiry, asOf);
    const bucket = classifyExpiryBucket(daysRemaining);

    seenCrewItemKey.add(`${crew.id}|${tr.name.toLowerCase()}`);
    allCrewExpiryItems.push({
      recordId: tr.id,
      crewId: String(crew.id),
      staffId: crew.staffId,
      crewName: crew.name,
      crewNameAr: crew.nameAr || crew.name,
      rank: crew.rank,
      fleet: crew.fleet,
      group: crew.group,
      requirementName: tr.name,
      source: 'trainingRecords',
      completedDate: tr.completed || '',
      expiryDate: tr.expiry || '',
      daysRemaining,
      bucket,
      verificationState,
    });
  }

  for (const crew of attributeFilteredCrew) {
    for (const cred of crew.creds || []) {
      const key = `${crew.id}|${String(cred.name || '').toLowerCase()}`;
      if (!cred.name || seenCrewItemKey.has(key)) continue;
      if (f.course !== 'ALL' && cred.name !== f.course) continue;
      const daysRemaining = diffDaysIso(cred.expiry || '', asOf);
      allCrewExpiryItems.push({
        recordId: `cred:${crew.id}:${cred.name}`,
        crewId: String(crew.id),
        staffId: crew.staffId,
        crewName: crew.name,
        crewNameAr: crew.nameAr || crew.name,
        rank: crew.rank,
        fleet: crew.fleet,
        group: crew.group,
        requirementName: cred.name,
        source: 'legacyCreds',
        completedDate: '',
        expiryDate: cred.expiry || '',
        daysRemaining,
        bucket: classifyExpiryBucket(daysRemaining),
        verificationState: 'LEGACY_UNVERIFIED',
      });
    }
    for (const rec of crew.courseRecs || []) {
      const cName = courseNameMap.get(String(rec.courseId)) || rec.courseId;
      const key = `${crew.id}|${cName.toLowerCase()}`;
      if (seenCrewItemKey.has(key)) continue;
      if (f.course !== 'ALL' && cName !== f.course) continue;
      const daysRemaining = diffDaysIso(rec.expiry || '', asOf);
      allCrewExpiryItems.push({
        recordId: `crec:${crew.id}:${rec.courseId}`,
        crewId: String(crew.id),
        staffId: crew.staffId,
        crewName: crew.name,
        crewNameAr: crew.nameAr || crew.name,
        rank: crew.rank,
        fleet: crew.fleet,
        group: crew.group,
        requirementName: cName,
        source: 'courseRecs',
        completedDate: rec.done || '',
        expiryDate: rec.expiry || '',
        daysRemaining,
        bucket: classifyExpiryBucket(daysRemaining),
        verificationState: 'LEGACY_UNVERIFIED',
      });
    }
  }

  // Expiry rows filtered by date ONLY when dateScope === 'EXPIRY_DATE', plus domain/crew search
  const allExpiryRows = allCrewExpiryItems.filter((r) => {
    if (f.dateScope === 'EXPIRY_DATE' && (f.dateFrom || f.dateTo)) {
      if (!inDateRange(r.expiryDate, f.dateFrom, f.dateTo)) return false;
    }
    return matchesSearch(
      [r.recordId, r.staffId, r.crewName, r.crewNameAr, r.rank, r.fleet, r.requirementName, r.verificationState],
      f.searchQuery,
    );
  });

  allExpiryRows.sort((a, b) => {
    if (a.daysRemaining === null && b.daysRemaining === null) return 0;
    if (a.daysRemaining === null) return 1;
    if (b.daysRemaining === null) return -1;
    return a.daysRemaining - b.daysRemaining;
  });

  const verifiedExpiryRows = allExpiryRows.filter((r) => r.verificationState === 'VERIFIED');
  const expiryBuckets: Record<S8ExpiryWindowBucket, number> = {
    EXPIRED: 0,
    D1_30: 0,
    D31_60: 0,
    D61_90: 0,
    VALID_90_PLUS: 0,
    NO_EXPIRY: 0,
  };
  for (const row of hasVerifiedTrainingSource ? verifiedExpiryRows : []) {
    expiryBuckets[row.bucket] += 1;
  }

  // 3. Deduplicate & cross-filter tasks with full operational context
  const seenTaskIds = new Set<string>();
  const uniqueTasks: S8TaskRecord[] = [];
  for (const tk of dataset.tasks) {
    if (tk.id && seenTaskIds.has(tk.id)) {
      dataQualityWarnings.push(`Duplicate task ID skipped: ${tk.id}`);
      dataQualityWarningsAr.push(`تم تجاهل مهمة مكررة للمعرف: ${tk.id}`);
      continue;
    }
    if (tk.id) seenTaskIds.add(tk.id);
    uniqueTasks.push(tk);
  }

  const shouldDateFilterTasks =
    (f.dateScope === 'ALL_RELEVANT' || f.dateScope === 'TASK_DEADLINE') &&
    Boolean(f.dateFrom || f.dateTo);

  const taskViewRowsAll: S8TaskViewRow[] = hasTasksSource
    ? uniqueTasks
        .map((t) => {
          const context = resolveTaskOperationalContext(t, dataset, maps);
          const dueDate = (t.dueDate || t.due || '').slice(0, 10);
          const dueState = getTaskDueState(t, asOf);
          return { task: t, dueDate, dueState, context };
        })
        .filter((row) => {
          const t = row.task;
          const ctx = row.context;
          const linkedCrew = t.crewId ? crewMap.get(String(t.crewId)) : undefined;
          const linkedClass = t.classId
            ? classMap.get(String(t.classId))
            : t.sessionId
              ? classMap.get(String(sessionMap.get(String(t.sessionId))?.classId || ''))
              : undefined;
          const linkedSession = t.sessionId ? sessionMap.get(String(t.sessionId)) : undefined;

          if (f.department !== 'ALL' && t.department !== f.department) return false;
          if (f.fleet !== 'ALL') {
            const taskFleet = linkedCrew?.fleet || linkedClass?.fleet || linkedSession?.fleet || '';
            if (taskFleet !== f.fleet) return false;
          }
          if (f.category !== 'All') {
            const taskCat =
              linkedCrew?.group ||
              linkedClass?.category ||
              linkedSession?.category ||
              (t.department === 'Cabin Crew' ? 'Cabin' : t.department === 'Flight Operations' ? 'Flight' : '');
            if (taskCat !== f.category) return false;
          }
          if (f.course !== 'ALL' && ctx.courseName !== f.course) return false;
          if (f.classId !== 'ALL' && (t.classId || linkedSession?.classId) !== f.classId) return false;
          if (
            f.status !== 'ALL' &&
            ['OVERDUE', 'OPEN', 'ON_HOLD', 'DONE'].includes(f.status) &&
            row.dueState !== f.status
          ) {
            return false;
          }
          if (shouldDateFilterTasks) {
            const refDate = (t.dueDate || t.due || t.createdAt || '').slice(0, 10);
            if (!inDateRange(refDate, f.dateFrom, f.dateTo)) return false;
          }
          if (
            !matchesSearch(
              [
                t.id,
                t.title,
                t.titleAr,
                t.subject,
                t.subjectAr,
                t.deliverable,
                t.deliverableAr,
                t.department,
                t.status,
                t.origin,
                ctx.crewDisplay,
                ctx.courseName,
                ctx.classCode,
                ctx.classTitle,
                ctx.sessionId,
                ctx.locationAndRoom,
                ctx.instructor,
              ],
              f.searchQuery,
            )
          ) {
            return false;
          }
          return true;
        })
    : [];

  const filteredTasks = taskViewRowsAll.map((r) => r.task);

  const deptAcc = new Map<
    string,
    {
      open: number;
      overdue: number;
      onHold: number;
      highPri: number;
      completed: number;
      agingSum: number;
      agingCount: number;
    }
  >();

  let openTasksCount = 0;
  let overdueTasksCount = 0;
  let onHoldTasksCount = 0;

  for (const row of taskViewRowsAll) {
    const t = row.task;
    const dept = String(t.department || '').trim();
    if (!dept) continue;

    const cur = deptAcc.get(dept) ?? {
      open: 0,
      overdue: 0,
      onHold: 0,
      highPri: 0,
      completed: 0,
      agingSum: 0,
      agingCount: 0,
    };
    const isDone = row.dueState === 'DONE';

    if (isDone) {
      cur.completed += 1;
    } else {
      cur.open += 1;
      openTasksCount += 1;
      if (row.dueState === 'ON_HOLD') {
        cur.onHold += 1;
        onHoldTasksCount += 1;
      }
      if (row.dueState === 'OVERDUE') {
        cur.overdue += 1;
        overdueTasksCount += 1;
      }
      if ((t.priority || t.pri || '').toLowerCase() === 'high') {
        cur.highPri += 1;
      }
      const createdDay = (t.createdAt || '').slice(0, 10);
      const age = isValidIsoDate(createdDay) ? diffDaysIso(asOf, createdDay) : null;
      if (age !== null && age >= 0) {
        cur.agingSum += age;
        cur.agingCount += 1;
      }
    }
    deptAcc.set(dept, cur);
  }

  const hasAttributedTasks = hasTasksSource && (deptAcc.size > 0 || dataset.tasks.every((tk) => Boolean(tk.department?.trim())));
  const departmentBottlenecks: S8DepartmentBottleneckRow[] =
    hasTasksSource && deptAcc.size > 0
      ? [...deptAcc.entries()]
          .map(([department, s]) => {
            const avgAgingDays = s.agingCount > 0 ? Number((s.agingSum / s.agingCount).toFixed(1)) : 0;
            const bottleneckSeverity: 'Critical' | 'Elevated' | 'Balanced' =
              s.overdue >= 2 || s.onHold >= 2 ? 'Critical' : s.overdue >= 1 || s.open >= 3 ? 'Elevated' : 'Balanced';
            return {
              department,
              openTasks: s.open,
              overdueTasks: s.overdue,
              onHoldTasks: s.onHold,
              highPriorityTasks: s.highPri,
              completedTasks: s.completed,
              avgAgingDays,
              bottleneckSeverity,
            };
          })
          .sort((a, b) => b.overdueTasks - a.overdueTasks || b.openTasks - a.openTasks)
      : [];

  // 4. Crew qualification compliance (evaluated against allCrewExpiryItems so non-expiry date filters never corrupt readiness)
  const crewComplianceRowsAll: S8CrewComplianceRow[] = filteredCrew.map((c) => {
    const crewItems = allCrewExpiryItems.filter((e) => e.crewId === String(c.id));
    const verifiedItems = crewItems.filter((i) => i.verificationState === 'VERIFIED');
    const expiredItems = verifiedItems.filter((i) => i.bucket === 'EXPIRED').length;
    const expiringSoonItems = verifiedItems.filter(
      (i) => i.bucket === 'D1_30' || i.bucket === 'D31_60' || i.bucket === 'D61_90',
    ).length;
    const validItems = verifiedItems.filter(
      (i) => i.bucket === 'VALID_90_PLUS' || i.bucket === 'NO_EXPIRY',
    ).length;
    const pendingEvidenceCount = crewItems.filter(
      (i) => i.verificationState !== 'VERIFIED',
    ).length;
    const openTasksCountForCrew = taskViewRowsAll.filter(
      (row) =>
        row.dueState !== 'DONE' &&
        ((row.task.crewId && row.task.crewId === String(c.id)) ||
          row.task.title.includes(c.name) ||
          row.task.title.includes(c.staffId)),
    ).length;

    let readinessStatus: S8QualificationStatus = 'AWAITING_EVIDENCE';
    if (c.status !== 'Active') {
      readinessStatus = 'INELIGIBLE';
    } else if (expiredItems > 0) {
      readinessStatus = 'EXPIRED';
    } else if (pendingEvidenceCount > 0 || verifiedItems.length === 0) {
      readinessStatus = 'AWAITING_EVIDENCE';
    } else if (expiringSoonItems > 0) {
      readinessStatus = 'EXPIRING_SOON';
    } else {
      readinessStatus = 'ELIGIBLE';
    }

    const futureDates = verifiedItems
      .map((i) => i.expiryDate)
      .filter((d) => isValidIsoDate(d))
      .sort();

    return {
      crewId: String(c.id),
      staffId: c.staffId,
      name: c.name,
      nameAr: c.nameAr || c.name,
      rank: c.rank,
      group: c.group,
      fleet: c.fleet,
      crewStatus: c.status,
      readinessStatus,
      totalItems: crewItems.length,
      validItems,
      expiringSoonItems,
      expiredItems,
      pendingEvidenceCount,
      openTasksCount: openTasksCountForCrew,
      nextExpiryDate: futureDates[0] || null,
    };
  });

  const isReadinessFilter =
    f.status !== 'ALL' &&
    ['ELIGIBLE', 'EXPIRING_SOON', 'EXPIRED', 'AWAITING_EVIDENCE', 'INELIGIBLE'].includes(f.status);

  const crewComplianceRows = isReadinessFilter
    ? crewComplianceRowsAll.filter((r) => r.readinessStatus === f.status)
    : crewComplianceRowsAll;

  // Keep numerator & denominator consistent over filtered active crew; when filtering by a specific readiness status, keep activeCrewFiltered matching the table!
  const activeCrewCount = crewComplianceRows.filter((r) => r.crewStatus === 'Active').length;
  const eligibleCrewCount = hasVerifiedTrainingSource
    ? crewComplianceRows.filter(
        (r) => r.readinessStatus === 'ELIGIBLE' || r.readinessStatus === 'EXPIRING_SOON',
      ).length
    : null;
  const complianceRatePct =
    hasVerifiedTrainingSource && activeCrewCount > 0 && eligibleCrewCount !== null
      ? Number(((eligibleCrewCount / activeCrewCount) * 100).toFixed(1))
      : null;

  // 5. Training programmes completion & progress (deduplicated cohort sets + targetDate filtering)
  const shouldDateFilterProgrammes =
    f.dateScope === 'ALL_RELEVANT' && Boolean(f.dateFrom || f.dateTo);

  const programmeRows: S8ProgrammeProgressRow[] = hasProgrammesSource
    ? dataset.programmes
        .filter((p) => {
          const enrolledIds = uniqueStrings(p.enrolledCrewIds);
          if (enrolledIds.length === 0) return false;
          if (f.fleet !== 'ALL' && p.fleet && p.fleet !== 'ALL' && p.fleet !== f.fleet) return false;
          if (f.category !== 'All' && p.category !== f.category) return false;
          if (shouldDateFilterProgrammes && p.targetDate && !inDateRange(p.targetDate, f.dateFrom, f.dateTo)) {
            return false;
          }
          if (!matchesSearch([p.code, p.title, p.titleAr, p.category, p.fleet], f.searchQuery)) {
            return false;
          }
          return true;
        })
        .map((p) => {
          const enrolledSet = new Set(uniqueStrings(p.enrolledCrewIds));
          const completedSet = new Set(
            uniqueStrings(p.completedCrewIds).filter((id) => enrolledSet.has(id)),
          );
          const inProgressSet = new Set(
            uniqueStrings(p.inProgressCrewIds).filter(
              (id) => enrolledSet.has(id) && !completedSet.has(id),
            ),
          );
          const enrolled = enrolledSet.size;
          const completed = completedSet.size;
          const inProgress = inProgressSet.size;
          const notStarted = Math.max(0, enrolled - completed - inProgress);
          const completionPct = enrolled > 0 ? Number(((completed / enrolled) * 100).toFixed(1)) : 0;
          return {
            programmeId: p.id,
            code: p.code,
            title: p.title,
            titleAr: p.titleAr || p.title,
            category: p.category,
            fleet: p.fleet || 'ALL',
            enrolled,
            completed,
            inProgress,
            notStarted,
            completionPct,
            targetDate: p.targetDate || '',
          };
        })
    : [];

  const programmeAvgCompletionPct =
    hasProgrammesSource && programmeRows.length > 0
      ? Number(
          (
            programmeRows.reduce((acc, r) => acc + r.completionPct, 0) / programmeRows.length
          ).toFixed(1),
        )
      : null;

  // 6. Assessments, failures & remedial training
  const shouldDateFilterAssessments =
    (f.dateScope === 'ALL_RELEVANT' || f.dateScope === 'ASSESSMENT_DATE') &&
    Boolean(f.dateFrom || f.dateTo);

  const assessmentRows = hasAssessmentsSource
    ? dataset.testResults.filter((a) => {
        const crew = crewMap.get(String(a.crewId));
        if (f.fleet !== 'ALL' && (a.fleet || crew?.fleet) !== f.fleet) return false;
        if (f.category !== 'All' && crew && crew.group !== f.category) return false;
        if (f.classId !== 'ALL' && a.classId !== f.classId) return false;
        if (f.course !== 'ALL') {
          const cls = a.classId ? classMap.get(a.classId) : undefined;
          if (!cls || cls.courseName !== f.course) return false;
        }
        if (shouldDateFilterAssessments && !inDateRange(a.date, f.dateFrom, f.dateTo)) return false;
        if (
          !matchesSearch(
            [a.id, a.testCode, a.testName, a.domain, a.evaluator, a.outcome, crew?.name, crew?.staffId],
            f.searchQuery,
          )
        ) {
          return false;
        }
        return true;
      })
    : [];

  const passedAssessments = assessmentRows.filter((a) => a.outcome === 'PASS').length;
  const assessmentPassRatePct =
    hasAssessmentsSource && assessmentRows.length > 0
      ? Number(((passedAssessments / assessmentRows.length) * 100).toFixed(1))
      : null;
  const remedialRows = assessmentRows.filter(
    (a) => a.outcome === 'FAIL' || a.outcome === 'REMEDIAL_REQUIRED' || a.retake,
  );

  // 7. Classes, Sessions & Attendance (tracks Cancelled, Rescheduled originalDate, Partial Attendance & Missing Fields)
  const shouldDateFilterSessions =
    (f.dateScope === 'ALL_RELEVANT' || f.dateScope === 'SESSION_DATE') &&
    Boolean(f.dateFrom || f.dateTo);

  const allMatchingSessions = dataset.sessions.filter((s) => {
    const cls = s.classId ? classMap.get(String(s.classId)) : undefined;
    const sesFleet = s.fleet || cls?.fleet || '';
    const sesCat = s.category || cls?.category || '';
    if (f.fleet !== 'ALL' && sesFleet !== f.fleet) return false;
    if (f.category !== 'All' && sesCat && sesCat !== f.category) return false;
    if (f.course !== 'ALL' && s.course !== f.course && cls?.courseName !== f.course) return false;
    if (f.classId !== 'ALL' && s.classId !== f.classId) return false;

    const origDate = s.originalDate || s.rescheduledFrom || s.rescheduleHistory?.[0]?.fromDate || '';
    if (shouldDateFilterSessions) {
      const currentMatch = inDateRange(s.date, f.dateFrom, f.dateTo);
      const origMatch = Boolean(origDate) && inDateRange(origDate, f.dateFrom, f.dateTo);
      if (!currentMatch && !origMatch) return false;
    }

    if (
      !matchesSearch(
        [
          s.id,
          s.course,
          s.instructor,
          s.room,
          s.location,
          sesFleet,
          cls?.code,
          cls?.title,
          cls?.titleAr,
          s.status,
        ],
        f.searchQuery,
      )
    ) {
      return false;
    }
    return true;
  });

  const sessionRows: S8SessionAttendanceRow[] = allMatchingSessions.map((s) => {
    const cls = s.classId ? classMap.get(String(s.classId)) : undefined;
    const room = s.room?.trim() || null;
    const location =
      s.location?.trim() || (room ? roomLocationMap.get(room) || null : null) || cls?.location?.trim() || null;
    const instructor = s.instructor?.trim() || null;
    const origDate =
      s.originalDate || s.rescheduledFrom || s.rescheduleHistory?.[0]?.fromDate || null;

    const namedTrainees = uniqueStrings(s.traineeIds);
    let rosterStatus: 'NAMED_ROSTER' | 'HEADCOUNT_ONLY' | 'MISSING' = 'MISSING';
    let enrolledCount: number | null = null;
    if (namedTrainees.length > 0) {
      rosterStatus = 'NAMED_ROSTER';
      enrolledCount = namedTrainees.length;
    } else if (typeof s.trainees === 'number' && s.trainees > 0) {
      rosterStatus = 'HEADCOUNT_ONLY';
      enrolledCount = s.trainees;
    }

    const attendedIds = Array.isArray(s.attendedCrewIds) ? uniqueStrings(s.attendedCrewIds) : null;
    const absentIds = Array.isArray(s.absentCrewIds) ? uniqueStrings(s.absentCrewIds) : null;
    const attendedCount = attendedIds !== null ? attendedIds.length : null;
    const absentCount =
      absentIds !== null
        ? absentIds.length
        : enrolledCount !== null && attendedCount !== null
          ? Math.max(0, enrolledCount - attendedCount)
          : null;
    const attendanceRatePct =
      enrolledCount !== null && enrolledCount > 0 && attendedCount !== null
        ? Number(((attendedCount / enrolledCount) * 100).toFixed(1))
        : null;

    const missingFields: Array<'instructor' | 'location' | 'room' | 'roster'> = [];
    if (!instructor) missingFields.push('instructor');
    if (!location) missingFields.push('location');
    if (!room) missingFields.push('room');
    if (rosterStatus === 'MISSING') missingFields.push('roster');

    return {
      sessionId: s.id,
      classId: s.classId || null,
      classCode: cls?.code || null,
      classTitle: cls?.title || null,
      classTitleAr: cls?.titleAr || cls?.title || null,
      sessionNumber: s.sessionNumber ?? null,
      course: s.course,
      fleet: s.fleet || cls?.fleet || '—',
      date: s.date,
      start: s.start,
      end: s.end,
      originalDate: origDate,
      rescheduleReason: s.rescheduleReason || s.rescheduleHistory?.[0]?.reason || null,
      cancellationReason: s.cancellationReason || null,
      status: s.status || 'Scheduled',
      room,
      location,
      instructor,
      enrolledCount,
      attendedCount,
      absentCount,
      rosterStatus,
      attendanceRatePct,
      missingFields,
    };
  });

  const cancelledSessionsCount = sessionRows.filter((s) => s.status === 'Cancelled').length;
  const rescheduledSessionsCount = sessionRows.filter(
    (s) => s.status === 'Rescheduled' || Boolean(s.originalDate),
  ).length;
  const incompleteSessionsCount = sessionRows.filter(
    (s) => s.status !== 'Cancelled' && s.missingFields.length > 0,
  ).length;

  const filteredSessions = allMatchingSessions.filter((s) => s.status !== 'Cancelled');

  // Build Class / Batch multi-session progress rows
  const classRows: S8ClassProgressRow[] = dataset.classes
    .filter((cls) => {
      if (f.fleet !== 'ALL' && cls.fleet && cls.fleet !== f.fleet) return false;
      if (f.category !== 'All' && cls.category && cls.category !== f.category) return false;
      if (f.course !== 'ALL' && cls.courseName !== f.course) return false;
      if (f.classId !== 'ALL' && cls.id !== f.classId) return false;
      if (
        !matchesSearch(
          [cls.id, cls.code, cls.title, cls.titleAr, cls.courseName, cls.location, cls.leadInstructor],
          f.searchQuery,
        )
      ) {
        return false;
      }
      return true;
    })
    .map((cls) => {
      const sesForClass = sessionRows.filter((sr) => sr.classId === cls.id);
      const rawSesForClass = dataset.sessions.filter((s) => s.classId === cls.id);
      const completedSes = rawSesForClass.filter((s) => s.status === 'Completed');
      const cancelledSes = sesForClass.filter((s) => s.status === 'Cancelled');
      const scheduledSes = sesForClass.filter(
        (s) => s.status === 'Scheduled' || s.status === 'Rescheduled' || s.status === 'Requested',
      );
      const rescheduledSes = sesForClass.filter(
        (s) => s.status === 'Rescheduled' || Boolean(s.originalDate),
      );

      const enrolledIds = new Set(uniqueStrings(cls.enrolledCrewIds));
      for (const s of rawSesForClass) {
        for (const tid of s.traineeIds || []) enrolledIds.add(tid);
      }

      // Compute full vs partial vs zero session attendance per enrolled crew across completed sessions
      let fullAttendanceCrewCount = 0;
      let partialAttendanceCrewCount = 0;
      let zeroAttendanceCrewCount = 0;

      if (completedSes.length > 0) {
        const loggedCompleted = completedSes.filter((s) => Array.isArray(s.attendedCrewIds));
        if (loggedCompleted.length > 0) {
          for (const cid of enrolledIds) {
            const attendedInCount = loggedCompleted.filter((s) =>
              (s.attendedCrewIds || []).includes(cid),
            ).length;
            if (attendedInCount === loggedCompleted.length) fullAttendanceCrewCount += 1;
            else if (attendedInCount > 0) partialAttendanceCrewCount += 1;
            else zeroAttendanceCrewCount += 1;
          }
        }
      }

      const sortedDates = rawSesForClass.map((s) => s.date).filter(Boolean).sort();
      const sessionDateSpan =
        sortedDates.length === 0
          ? '—'
          : sortedDates[0] === sortedDates[sortedDates.length - 1]
            ? sortedDates[0]
            : `${sortedDates[0]} → ${sortedDates[sortedDates.length - 1]}`;

      return {
        classId: cls.id,
        code: cls.code,
        title: cls.title,
        titleAr: cls.titleAr || cls.title,
        courseName: cls.courseName,
        fleet: cls.fleet || 'ALL',
        category: cls.category || 'All',
        location: cls.location || null,
        leadInstructor: cls.leadInstructor || null,
        status: cls.status,
        totalSessions: sesForClass.length,
        completedSessions: completedSes.length,
        scheduledSessions: scheduledSes.length,
        cancelledSessions: cancelledSes.length,
        rescheduledSessions: rescheduledSes.length,
        enrolledCrewCount: enrolledIds.size,
        fullAttendanceCrewCount,
        partialAttendanceCrewCount,
        zeroAttendanceCrewCount,
        sessionDateSpan,
      };
    });

  // Instructor workload (excludes Cancelled sessions and never treats missing instructor as a real human row)
  const instructorAcc = new Map<
    string,
    {
      sessions: number;
      hours: number;
      trainees: number;
      distinctCrew: Set<string>;
      evals: number;
      failedEvals: number;
      courses: Set<string>;
    }
  >();

  for (const s of filteredSessions) {
    const name = String(s.instructor || '').trim();
    if (!name) continue;
    const hrs = parseHmHours(s.start, s.end);
    const cur = instructorAcc.get(name) ?? {
      sessions: 0,
      hours: 0,
      trainees: 0,
      distinctCrew: new Set<string>(),
      evals: 0,
      failedEvals: 0,
      courses: new Set<string>(),
    };
    cur.sessions += 1;
    cur.hours += hrs;
    const seatCount = Array.isArray(s.traineeIds) && s.traineeIds.length > 0
      ? s.traineeIds.length
      : typeof s.trainees === 'number'
        ? s.trainees
        : 0;
    cur.trainees += seatCount;
    for (const cid of s.traineeIds || []) cur.distinctCrew.add(cid);
    if (s.course) cur.courses.add(s.course);
    instructorAcc.set(name, cur);
  }

  for (const a of assessmentRows) {
    const name = String(a.evaluator || '').trim();
    if (!name) continue;
    const cur = instructorAcc.get(name) ?? {
      sessions: 0,
      hours: 0,
      trainees: 0,
      distinctCrew: new Set<string>(),
      evals: 0,
      failedEvals: 0,
      courses: new Set<string>(),
    };
    cur.evals += 1;
    if (a.outcome === 'FAIL' || a.outcome === 'REMEDIAL_REQUIRED') cur.failedEvals += 1;
    instructorAcc.set(name, cur);
  }

  const instructorRows: S8InstructorWorkloadRow[] = [...instructorAcc.entries()]
    .map(([instructorName, st]) => {
      const scheduledHours = Number(st.hours.toFixed(1));
      const workloadLevel: 'Normal' | 'High' | 'Overloaded' =
        scheduledHours >= 20 || st.sessions >= 5
          ? 'Overloaded'
          : scheduledHours >= 10 || st.sessions >= 3
            ? 'High'
            : 'Normal';
      return {
        instructorName,
        sessionsCount: st.sessions,
        scheduledHours,
        totalTrainees: st.trainees,
        distinctCrewCount: st.distinctCrew.size > 0 ? st.distinctCrew.size : null,
        evaluationsCount: st.evals,
        failedEvaluationsCount: st.failedEvals,
        workloadLevel,
        primaryCourses: [...st.courses],
      };
    })
    .sort((a, b) => b.scheduledHours - a.scheduledHours || b.evaluationsCount - a.evaluationsCount);

  const instructorTotalHours = Number(
    instructorRows.reduce((sum, i) => sum + i.scheduledHours, 0).toFixed(1),
  );

  // Resource utilisation: ONLY computes utilisationPct when explicit positive dailyAvailableHours exists
  // and safely excludes cancelled sessions from bookedHours & skips empty missing room names.
  const uniqueSessionDays = Math.max(1, new Set(filteredSessions.map((s) => s.date)).size);
  const resourceMap = new Map<
    string,
    {
      type: 'Classroom' | 'FSS_Simulator' | 'VACBI';
      capacitySeats: number;
      dailyHours: number | null;
      sessions: number;
      cancelled: number;
      bookedHours: number;
      trainees: number;
      sessionsWithRoster: number;
    }
  >();

  for (const rm of dataset.rooms) {
    if (!rm.name || !rm.name.trim()) continue;
    const rType =
      rm.resourceType === 'FSS_Simulator' || rm.resourceType === 'VACBI'
        ? rm.resourceType
        : /vacbi/i.test(rm.name)
          ? 'VACBI'
          : /fss|sim/i.test(rm.name)
            ? 'FSS_Simulator'
            : 'Classroom';
    resourceMap.set(rm.name, {
      type: rType,
      capacitySeats: rm.capacity || 0,
      dailyHours:
        typeof rm.dailyAvailableHours === 'number' && rm.dailyAvailableHours > 0
          ? rm.dailyAvailableHours
          : null,
      sessions: 0,
      cancelled: 0,
      bookedHours: 0,
      trainees: 0,
      sessionsWithRoster: 0,
    });
  }

  for (const s of allMatchingSessions) {
    const rmName = String(s.room || '').trim();
    if (!rmName) continue;
    const existing = resourceMap.get(rmName) ?? {
      type:
        s.resourceType === 'FSS_Simulator' || s.resourceType === 'VACBI'
          ? s.resourceType
          : /vacbi/i.test(rmName)
            ? 'VACBI'
            : /fss|sim/i.test(rmName)
              ? 'FSS_Simulator'
              : 'Classroom',
      capacitySeats: 0,
      dailyHours: null,
      sessions: 0,
      cancelled: 0,
      bookedHours: 0,
      trainees: 0,
      sessionsWithRoster: 0,
    };
    if (s.status === 'Cancelled') {
      existing.cancelled += 1;
    } else {
      existing.sessions += 1;
      existing.bookedHours += parseHmHours(s.start, s.end);
      const seatCount = Array.isArray(s.traineeIds) && s.traineeIds.length > 0
        ? s.traineeIds.length
        : typeof s.trainees === 'number'
          ? s.trainees
          : null;
      if (seatCount !== null) {
        existing.trainees += seatCount;
        existing.sessionsWithRoster += 1;
      }
    }
    resourceMap.set(rmName, existing);
  }

  const resourceRows: S8ResourceUtilisationRow[] = [...resourceMap.entries()]
    .filter(([, v]) => v.sessions > 0 || v.cancelled > 0 || v.capacitySeats > 0)
    .map(([resourceName, v]) => {
      const capacityHours =
        v.dailyHours !== null ? Number((v.dailyHours * uniqueSessionDays).toFixed(1)) : null;
      const bookedHours = Number(v.bookedHours.toFixed(1));
      const utilisationPct =
        capacityHours !== null && capacityHours > 0
          ? Math.min(100, Number(((bookedHours / capacityHours) * 100).toFixed(1)))
          : null;
      const avgSeatFillPct =
        v.sessionsWithRoster > 0 && v.capacitySeats > 0
          ? Math.min(100, Number((((v.trainees / v.sessionsWithRoster) / v.capacitySeats) * 100).toFixed(1)))
          : null;
      const missingReason =
        capacityHours === null ? 'Missing explicit room dailyAvailableHours capacity' : null;
      return {
        resourceName,
        resourceType: v.type,
        sessionsCount: v.sessions,
        cancelledSessionsCount: v.cancelled,
        bookedHours,
        capacityHours,
        utilisationPct,
        avgSeatFillPct,
        traineesHosted: v.sessionsWithRoster > 0 ? v.trainees : null,
        missingReason,
      };
    })
    .sort((a, b) => (b.utilisationPct ?? -1) - (a.utilisationPct ?? -1));

  const utilValues = resourceRows
    .map((r) => r.utilisationPct)
    .filter((v): v is number => v !== null);
  const resourceAvgUtilisationPct =
    utilValues.length > 0 && utilValues.length === resourceRows.length
      ? Number((utilValues.reduce((a, b) => a + b, 0) / utilValues.length).toFixed(1))
      : null;

  const fssPendingRequests = dataset.fssReqs.filter((r) => {
    const crew = crewMap.get(String(r.crewId));
    if (f.fleet !== 'ALL' && crew && crew.fleet !== f.fleet) return false;
    if (f.category !== 'All' && crew && crew.group !== f.category) return false;
    if (!matchesSearch([r.id, r.desc, r.status, crew?.name, crew?.staffId], f.searchQuery)) return false;
    return r.status !== 'Completed';
  });

  // 8. Missing evidence & incomplete records (respects search & course & class & date filters!)
  const hasEvidenceAuditSource =
    dataset.collectionAvailability.trainingRecords === 'available' ||
    dataset.collectionAvailability.evidence === 'available' ||
    dataset.collectionAvailability.qualStates === 'available';

  const evidenceGapRowsRaw: S8EvidenceGapRow[] = [];

  if (hasEvidenceAuditSource) {
    for (const tr of uniqueTrainingRecords) {
      if (f.course !== 'ALL' && tr.name !== f.course) continue;
      const crew = crewMap.get(String(tr.crew_id));
      if (!crew) {
        if (f.fleet === 'ALL' && f.category === 'All' && f.classId === 'ALL') {
          evidenceGapRowsRaw.push({
            gapId: `orphan-tr:${tr.id}`,
            gapType: 'ORPHAN_REFERENCE',
            crewId: String(tr.crew_id),
            staffId: 'MISSING',
            crewName: 'Missing Crew Reference',
            crewNameAr: 'مرجع طاقم مفقود',
            fleet: '—',
            itemName: tr.name,
            referenceId: tr.id,
            recordedDate: tr.completed || '',
            severity: 'HIGH',
          });
        }
        continue;
      }

      if (!attributeFilteredCrewIds.has(String(crew.id))) continue;

      const linked = (tr.evidence_ids || [])
        .map((id) => evidenceMap.get(String(id)))
        .filter((x): x is S8EvidenceRecord => Boolean(x));

      if (linked.length === 0) {
        evidenceGapRowsRaw.push({
          gapId: `miss-ev:${tr.id}`,
          gapType: 'MISSING_EVIDENCE',
          crewId: String(crew.id),
          staffId: crew.staffId,
          crewName: crew.name,
          crewNameAr: crew.nameAr || crew.name,
          fleet: crew.fleet,
          itemName: tr.name,
          referenceId: tr.id,
          recordedDate: tr.completed || '',
          severity: 'HIGH',
        });
      } else {
        for (const ev of linked) {
          if (ev.status === 'REJECTED') {
            evidenceGapRowsRaw.push({
              gapId: `rej-ev:${ev.id}`,
              gapType: 'REJECTED_EVIDENCE',
              crewId: String(crew.id),
              staffId: crew.staffId,
              crewName: crew.name,
              crewNameAr: crew.nameAr || crew.name,
              fleet: crew.fleet,
              itemName: `${tr.name} (${ev.document_ref || ev.id})`,
              referenceId: ev.id,
              recordedDate: ev.completed_date || tr.completed || '',
              severity: 'HIGH',
            });
          } else if (ev.status !== 'VERIFIED') {
            evidenceGapRowsRaw.push({
              gapId: `unver-ev:${ev.id}`,
              gapType: 'UNVERIFIED_EVIDENCE',
              crewId: String(crew.id),
              staffId: crew.staffId,
              crewName: crew.name,
              crewNameAr: crew.nameAr || crew.name,
              fleet: crew.fleet,
              itemName: `${tr.name} (${ev.document_ref || ev.id})`,
              referenceId: ev.id,
              recordedDate: ev.completed_date || tr.completed || '',
              severity: 'MEDIUM',
            });
          }
        }
      }
    }

    for (const q of dataset.qualStates) {
      if (q.approval?.state !== 'PROPOSED') continue;
      if (f.course !== 'ALL' && !q.rule_id.toLowerCase().includes(f.course.toLowerCase())) continue;
      const crewId = String(q.subject_ref?.id || '');
      const crew = crewMap.get(crewId);
      if (crew && !attributeFilteredCrewIds.has(crewId)) continue;
      if (!crew && (f.fleet !== 'ALL' || f.category !== 'All' || f.classId !== 'ALL')) continue;
      evidenceGapRowsRaw.push({
        gapId: `prop-qs:${q.id}`,
        gapType: 'PENDING_APPROVAL',
        crewId,
        staffId: crew?.staffId || 'UNKNOWN',
        crewName: crew?.name || 'Unknown Crew',
        crewNameAr: crew?.nameAr || crew?.name || 'طاقم غير معروف',
        fleet: crew?.fleet || '—',
        itemName: `${q.rule_id} -> ${q.proposed_status}`,
        referenceId: q.id,
        recordedDate: '',
        severity: 'MEDIUM',
      });
    }
  }

  const evidenceGapRows = evidenceGapRowsRaw.filter((g) => {
    if (
      (f.dateScope === 'ALL_RELEVANT' && (f.dateFrom || f.dateTo)) &&
      g.recordedDate &&
      !inDateRange(g.recordedDate, f.dateFrom, f.dateTo)
    ) {
      return false;
    }
    if (
      !matchesSearch(
        [g.gapId, g.gapType, g.staffId, g.crewName, g.crewNameAr, g.itemName, g.referenceId],
        f.searchQuery,
      )
    ) {
      return false;
    }
    return true;
  });

  const hasClassesAvailable =
    dataset.collectionAvailability.classes === 'available' || dataset.sessions.some((s) => Boolean(s.classId));

  const metricDependencies: S8MetricDependencyNotice[] = [
    {
      metricKey: 'qualifications',
      available: hasVerifiedTrainingSource,
      missingDependency: hasVerifiedTrainingSource
        ? null
        : 'Requires S4 trainingRecords + verified evidence (unverified crew.creds excluded)',
      missingDependencyAr: hasVerifiedTrainingSource
        ? null
        : 'يتطلب سجلات التدريب S4 + أدلة معتمدة (تُستبعد السجلات غير الموثقة)',
    },
    {
      metricKey: 'programmes',
      available: hasProgrammesSource && (programmeRows.length > 0 || dataset.programmes.some((p) => p.enrolledCrewIds.length > 0)),
      missingDependency:
        hasProgrammesSource && dataset.programmes.some((p) => p.enrolledCrewIds.length > 0)
          ? null
          : 'Requires S4/S3 programmes collection with enrolledCrewIds',
      missingDependencyAr:
        hasProgrammesSource && dataset.programmes.some((p) => p.enrolledCrewIds.length > 0)
          ? null
          : 'يتطلب مجموعة البرامج التدريبية مع قوائم المنتسبين',
    },
    {
      metricKey: 'resources',
      available: resourceAvgUtilisationPct !== null,
      missingDependency:
        resourceAvgUtilisationPct !== null
          ? null
          : 'Requires explicit room dailyAvailableHours & venue capacity',
      missingDependencyAr:
        resourceAvgUtilisationPct !== null
          ? null
          : 'يتطلب ساعات التوفر اليومية وسعة القاعات والمحاكاة صراحةً',
    },
    {
      metricKey: 'bottlenecks',
      available: hasAttributedTasks && dataset.tasks.some((t) => Boolean(t.department?.trim())),
      missingDependency:
        hasAttributedTasks && dataset.tasks.some((t) => Boolean(t.department?.trim()))
          ? null
          : 'Requires S5 tasks with explicit department & due-date attribution',
      missingDependencyAr:
        hasAttributedTasks && dataset.tasks.some((t) => Boolean(t.department?.trim()))
          ? null
          : 'يتطلب مهام S5 مع تحديد الإدارة وتاريخ الاستحقاق',
    },
    {
      metricKey: 'assessments',
      available: hasAssessmentsSource,
      missingDependency: hasAssessmentsSource
        ? null
        : 'Requires testResults assessment outcome records',
      missingDependencyAr: hasAssessmentsSource
        ? null
        : 'يتطلب سجلات نتائج التقييم والاختبارات',
    },
    {
      metricKey: 'evidence',
      available: hasEvidenceAuditSource,
      missingDependency: hasEvidenceAuditSource
        ? null
        : 'Requires S4 trainingRecords, evidence, and qualStates collections',
      missingDependencyAr: hasEvidenceAuditSource
        ? null
        : 'يتطلب مجموعات السجلات والأدلة وحالات التأهيل S4',
    },
    {
      metricKey: 'classes_attendance',
      available: hasClassesAvailable,
      missingDependency: hasClassesAvailable
        ? null
        : 'Requires explicit classes/batches and per-session attendance logs',
      missingDependencyAr: hasClassesAvailable
        ? null
        : 'يتطلب سجل الصفوف/الدفعات وسجلات الحضور لكل جلسة صراحةً',
    },
  ];

  const availableCollectionsCount = Object.values(dataset.collectionAvailability).filter(
    (s) => s === 'available',
  ).length;
  const unavailableCollections = Object.entries(dataset.collectionAvailability)
    .filter(([, s]) => s === 'unavailable')
    .map(([k]) => k);

  return {
    generatedForDate: asOf,
    dataOrigin: dataset.dataOrigin,
    datasetLabel: dataset.datasetLabel,
    availableCollectionsCount,
    unavailableCollections,
    metricDependencies,
    dataQualityWarnings,
    dataQualityWarningsAr,
    kpis: {
      totalCrewFiltered: crewComplianceRows.length,
      activeCrewCount,
      eligibleCrewCount,
      complianceRatePct,
      expiredItemsCount: hasVerifiedTrainingSource ? expiryBuckets.EXPIRED : null,
      expiring30Count: hasVerifiedTrainingSource ? expiryBuckets.D1_30 : null,
      expiring60Count: hasVerifiedTrainingSource ? expiryBuckets.D31_60 : null,
      expiring90Count: hasVerifiedTrainingSource ? expiryBuckets.D61_90 : null,
      openTasksCount: hasAttributedTasks && dataset.tasks.some((t) => Boolean(t.department?.trim())) ? openTasksCount : null,
      overdueTasksCount: hasAttributedTasks && dataset.tasks.some((t) => Boolean(t.department?.trim())) ? overdueTasksCount : null,
      onHoldTasksCount: hasAttributedTasks && dataset.tasks.some((t) => Boolean(t.department?.trim())) ? onHoldTasksCount : null,
      programmeAvgCompletionPct,
      instructorTotalHours,
      resourceAvgUtilisationPct,
      assessmentPassRatePct,
      remedialRequiredCount: hasAssessmentsSource ? remedialRows.length : null,
      evidenceGapCount: hasEvidenceAuditSource ? evidenceGapRows.length : null,
      activeSessionsCount: filteredSessions.length,
      cancelledSessionsCount,
      rescheduledSessionsCount,
      incompleteSessionsCount,
    },
    crewComplianceRows,
    expiryRows: allExpiryRows,
    expiryBuckets,
    taskRows: filteredTasks,
    taskViewRows: taskViewRowsAll,
    classRows,
    sessionRows,
    departmentBottlenecks,
    programmeRows,
    instructorRows,
    resourceRows,
    fssPendingRequests,
    assessmentRows,
    remedialRows,
    evidenceGapRows,
  };
}

/**
 * Escapes CSV cells against RFC-4180 delimiters and spreadsheet formula injection (=, +, -, @).
 */
export function escapeCsvCell(value: unknown): string {
  const raw = String(value ?? '');
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function buildCsvDocument(
  headers: readonly string[],
  rows: ReadonlyArray<ReadonlyArray<unknown>>,
): string {
  const headerLine = headers.map((h) => escapeCsvCell(h)).join(',');
  const bodyLines = rows.map((r) => r.map((c) => escapeCsvCell(c)).join(','));
  return [headerLine, ...bodyLines].join('\r\n');
}

export function getTaskDueState(task: S8TaskRecord, asOfDate: string): 'DONE' | 'OVERDUE' | 'ON_HOLD' | 'OPEN' {
  if (task.done || task.status === 'Done' || task.status === 'Superseded') return 'DONE';
  if (task.status === 'On Hold') return 'ON_HOLD';
  const due = (task.dueDate || task.due || '').slice(0, 10);
  const delta = diffDaysIso(due, asOfDate);
  if (delta !== null && delta < 0) return 'OVERDUE';
  return 'OPEN';
}

/**
 * Formats the detailed task workspace headline combining the clean actionable
 * task title with its explicit Task Deadline label/date without mutating task.title.
 */
export function formatS8TaskWorkspaceHeadline(
  task: Pick<S8TaskRecord, 'title' | 'titleAr' | 'dueDate' | 'due'>,
  locale: 'en' | 'ar' = 'en',
): string {
  const baseTitle = (locale === 'ar' && task.titleAr ? task.titleAr : task.title).trim();
  const due = (task.dueDate || task.due || '').slice(0, 10);
  return due ? `${baseTitle} — ${due}` : baseTitle;
}

/**
 * Builds domain-accurate CSV export preserving the exact records, class/session identity,
 * distinct deadline vs training dates, and honest missing/unassigned labels shown on screen.
 */
export function exportS8DomainCsv(
  domain: string,
  report: S8ReportSnapshot,
  locale: 'en' | 'ar' = 'en',
): string {
  const isRtl = locale === 'ar';
  const unavailable = isRtl ? 'غير متوفر' : 'Unavailable';
  const unassigned = isRtl ? 'غير مخصص' : 'Unassigned';
  const notApplicable = isRtl ? 'لا ينطبق' : 'Not applicable';

  if (domain === 'expirations') {
    return buildCsvDocument(
      isRtl
        ? ['معرف السجل', 'الرقم الوظيفي', 'اسم الطاقم', 'الرتبة', 'الأسطول', 'المتطلب', 'تاريخ الإتمام', 'تاريخ انتهاء الصلاحية', 'الأيام المتبقية', 'حالة الدليل']
        : ['Record ID', 'Staff ID', 'Crew Name', 'Rank', 'Fleet', 'Requirement', 'Completion Date', 'Qualification Expiry Date', 'Days Remaining', 'Verification State'],
      report.expiryRows.map((r) => [
        r.recordId,
        r.staffId,
        isRtl ? r.crewNameAr : r.crewName,
        r.rank,
        r.fleet,
        r.requirementName,
        r.completedDate || unavailable,
        r.expiryDate || unavailable,
        r.daysRemaining ?? unavailable,
        r.verificationState,
      ]),
    );
  }

  if (domain === 'tasks_bottlenecks' || domain === 'departments') {
    return buildCsvDocument(
      isRtl
        ? ['معرف المهمة', 'النطاق التشغيلي', 'الإدارة', 'عنوان المهمة', 'الدورة', 'رمز الصف/الدفعة', 'اسم الصف/الدفعة', 'معرف الجلسة', 'تاريخ الجلسة الفعلي', 'القاعة والموقع', 'المدرب', 'فرد الطاقم', 'الموعد النهائي للمهمة', 'حالة الجدول', 'حالة سير العمل', 'المصدر المرجعي']
        : ['Task ID', 'Operational Scope', 'Department', 'Task Title', 'Course', 'Class / Batch Code', 'Class / Batch Name', 'Session ID', 'Linked Training Session Date', 'Location & Room', 'Instructor', 'Affected Crew', 'Task Deadline (Due Date)', 'Schedule State', 'Workflow Status', 'Source Origin'],
      report.taskViewRows.map((row) => {
        const ctx = row.context;
        const linkFallback = ctx.classLinkStatus === 'NOT_APPLICABLE' ? notApplicable : unassigned;
        return [
          row.task.id,
          isRtl ? ctx.scopeLabelAr : ctx.scopeLabelEn,
          row.task.department,
          isRtl && row.task.titleAr ? row.task.titleAr : row.task.title,
          ctx.courseName || notApplicable,
          ctx.classCode || linkFallback,
          (isRtl ? ctx.classTitleAr : ctx.classTitle) || linkFallback,
          ctx.sessionId || linkFallback,
          ctx.sessionDate || linkFallback,
          ctx.locationAndRoom || linkFallback,
          ctx.instructor || linkFallback,
          ctx.crewDisplay || (isRtl ? 'مخرج إداري' : 'Departmental'),
          row.dueDate || unavailable,
          row.dueState,
          row.task.status,
          ctx.sourceOrigin,
        ];
      }),
    );
  }

  if (domain === 'sessions_attendance') {
    return buildCsvDocument(
      isRtl
        ? ['معرف الجلسة', 'رمز الصف', 'اسم الصف', 'الدورة', 'تاريخ الجلسة', 'التاريخ الأصلي قبل التأجيل', 'الوقت', 'الحالة', 'سبب الإلغاء/التأجيل', 'الموقع', 'القاعة', 'المدرب', 'المسجلون', 'الحاضرون', 'نسبة الحضور', 'نواقص السجل']
        : ['Session ID', 'Class Code', 'Class Name', 'Course', 'Session Date', 'Original Date (If Rescheduled)', 'Time', 'Session Status', 'Reschedule / Cancellation Reason', 'Location', 'Room', 'Instructor', 'Enrolled Count', 'Attended Count', 'Session Attendance %', 'Missing Data Flags'],
      report.sessionRows.map((s) => [
        s.sessionId,
        s.classCode || unassigned,
        (isRtl ? s.classTitleAr : s.classTitle) || unassigned,
        s.course,
        s.date,
        s.originalDate || notApplicable,
        `${s.start}–${s.end}`,
        s.status,
        s.cancellationReason || s.rescheduleReason || notApplicable,
        s.location || unavailable,
        s.room || unavailable,
        s.instructor || unavailable,
        s.enrolledCount ?? unavailable,
        s.attendedCount ?? unavailable,
        s.attendanceRatePct !== null ? `${s.attendanceRatePct}%` : unavailable,
        s.missingFields.length > 0 ? s.missingFields.join('; ') : 'None',
      ]),
    );
  }

  if (domain === 'programmes') {
    return buildCsvDocument(
      isRtl
        ? ['رمز البرنامج', 'اسم البرنامج', 'الفئة', 'الأسطول', 'المسجلون', 'المكتملون', 'قيد التنفيذ', 'لم يبدأ', 'نسبة الإنجاز', 'التاريخ المستهدف']
        : ['Programme Code', 'Title', 'Category', 'Fleet', 'Enrolled', 'Completed', 'In Progress', 'Not Started', 'Completion %', 'Target Date'],
      report.programmeRows.map((p) => [
        p.code,
        isRtl ? p.titleAr : p.title,
        p.category,
        p.fleet,
        p.enrolled,
        p.completed,
        p.inProgress,
        p.notStarted,
        `${p.completionPct}%`,
        p.targetDate || unavailable,
      ]),
    );
  }

  if (domain === 'instructors') {
    return buildCsvDocument(
      isRtl
        ? ['المدرب / الممتحن', 'الجلسات النشطة', 'الساعات المجدولة', 'إجمالي مقاعد التدريب', 'متدربون فريدون', 'التقييمات', 'الرسوب', 'مستوى العبء', 'الدورات']
        : ['Instructor / Examiner', 'Active Sessions', 'Scheduled Hours', 'Seat Enrollments', 'Distinct Crew Linked', 'Evaluations', 'Failed Evals', 'Workload Level', 'Courses'],
      report.instructorRows.map((i) => [
        i.instructorName,
        i.sessionsCount,
        i.scheduledHours,
        i.totalTrainees,
        i.distinctCrewCount ?? unavailable,
        i.evaluationsCount,
        i.failedEvaluationsCount,
        i.workloadLevel,
        i.primaryCourses.join('; ') || unavailable,
      ]),
    );
  }

  if (domain === 'resources') {
    return buildCsvDocument(
      isRtl
        ? ['المرفق / المحاكي', 'النوع', 'الجلسات النشطة', 'الجلسات الملغاة', 'الساعات المحجوزة', 'ساعات السعة', 'نسبة الاستغلال', 'إشغال المقاعد', 'سبب النقص']
        : ['Resource Name', 'Type', 'Active Sessions', 'Cancelled Sessions', 'Booked Hours', 'Capacity Hours', 'Utilisation %', 'Seat Fill %', 'Missing Dependency'],
      report.resourceRows.map((r) => [
        r.resourceName,
        r.resourceType,
        r.sessionsCount,
        r.cancelledSessionsCount,
        r.bookedHours,
        r.capacityHours ?? unavailable,
        r.utilisationPct !== null ? `${r.utilisationPct}%` : unavailable,
        r.avgSeatFillPct !== null ? `${r.avgSeatFillPct}%` : unavailable,
        r.missingReason || 'None',
      ]),
    );
  }

  if (domain === 'assessments') {
    return buildCsvDocument(
      isRtl
        ? ['معرف التقييم', 'تاريخ التقييم', 'رمز الاختبار', 'الاختبار', 'المجال', 'معرف الطاقم', 'الممتحن', 'الدرجة', 'المحاولة', 'إعادة', 'النتيجة']
        : ['Assessment ID', 'Assessment Date', 'Test Code', 'Test Name', 'Domain', 'Crew ID', 'Evaluator', 'Score %', 'Attempt', 'Retake', 'Outcome'],
      report.assessmentRows.map((a) => [
        a.id,
        a.date,
        a.testCode,
        a.testName,
        a.domain,
        a.crewId,
        a.evaluator,
        a.score,
        a.attempt,
        a.retake ? 'Yes' : 'No',
        a.outcome,
      ]),
    );
  }

  if (domain === 'evidence_gaps') {
    return buildCsvDocument(
      isRtl
        ? ['معرف الفجوة', 'نوع الفجوة', 'الرقم الوظيفي', 'الطاقم', 'الأسطول', 'البند المتأثر', 'المرجع', 'تاريخ السجل', 'الأهمية']
        : ['Gap ID', 'Gap Type', 'Staff ID', 'Crew Name', 'Fleet', 'Affected Item', 'Reference ID', 'Recorded Date', 'Severity'],
      report.evidenceGapRows.map((g) => [
        g.gapId,
        g.gapType,
        g.staffId,
        isRtl ? g.crewNameAr : g.crewName,
        g.fleet,
        g.itemName,
        g.referenceId,
        g.recordedDate || unavailable,
        g.severity,
      ]),
    );
  }

  return buildCsvDocument(
    isRtl
      ? ['الرقم الوظيفي', 'الاسم', 'الرتبة', 'الفئة', 'الأسطول', 'الحالة الوظيفية', 'الجاهزية', 'ساري موثق', 'قريب الانتهاء', 'منتهي', 'مهام مفتوحة']
      : ['Staff ID', 'Name', 'Rank', 'Category', 'Fleet', 'Crew Status', 'Readiness Status', 'Verified Valid', 'Expiring Soon', 'Expired', 'Open Tasks'],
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
      r.openTasksCount,
    ]),
  );
}
