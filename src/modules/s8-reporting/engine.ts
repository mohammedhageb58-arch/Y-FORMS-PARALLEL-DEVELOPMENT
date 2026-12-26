import type {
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
  S8TaskRecord,
} from '../../contracts/s8-reporting.contract.ts';
import { isValidIsoDate } from './adapter.ts';

export const DEFAULT_S8_FILTERS: S8FilterState = {
  dateFrom: '',
  dateTo: '',
  fleet: 'ALL',
  department: 'ALL',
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
  const d = String(dateStr || '').slice(0, 10);
  if (!isValidIsoDate(d)) return !from && !to;
  if (from && isValidIsoDate(from) && d < from) return false;
  if (to && isValidIsoDate(to) && d > to) return false;
  return true;
}

function matchesSearch(haystack: ReadonlyArray<string | undefined>, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return haystack.some((v) => String(v || '').toLowerCase().includes(q));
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

  const crewMap = new Map<string, S8CrewRecord>();
  for (const c of dataset.crew) crewMap.set(String(c.id), c);

  const evidenceMap = new Map<string, S8EvidenceRecord>();
  for (const ev of dataset.evidence) evidenceMap.set(String(ev.id), ev);

  const courseNameMap = new Map<string, string>();
  for (const co of dataset.courses) {
    if (co.id) courseNameMap.set(String(co.id), co.name);
    if (co.code) courseNameMap.set(String(co.code), co.name);
  }

  // 1. Filter crew matching top-level Fleet, Category, Status, and Search criteria
  const filteredCrew = dataset.crew.filter((c) => {
    if (f.fleet !== 'ALL' && c.fleet !== f.fleet) return false;
    if (f.category !== 'All' && c.group !== f.category) return false;
    if (
      f.status !== 'ALL' &&
      ['Active', 'Inactive', 'Suspended'].includes(f.status) &&
      c.status !== f.status
    ) {
      return false;
    }
    if (!matchesSearch([c.staffId, c.name, c.nameAr, c.rank, c.fleet, c.base], f.searchQuery)) {
      return false;
    }
    return true;
  });
  const filteredCrewIds = new Set(filteredCrew.map((c) => String(c.id)));

  // 2. Gather expiry items: ONLY verified trainingRecords contribute to valid qualification status.
  //    Unverified legacy creds/courseRecs are tracked separately for visibility but NEVER counted as verified qualifications.
  const allExpiryRows: S8ExpiryRow[] = [];
  const seenCrewItemKey = new Set<string>();

  for (const tr of dataset.trainingRecords) {
    const crew = crewMap.get(String(tr.crew_id));
    if (!crew) continue;
    if (!filteredCrewIds.has(String(crew.id))) continue;
    if (tr.expiry && !inDateRange(tr.expiry, f.dateFrom, f.dateTo)) continue;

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
    allExpiryRows.push({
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

  for (const crew of filteredCrew) {
    for (const cred of crew.creds || []) {
      const key = `${crew.id}|${String(cred.name || '').toLowerCase()}`;
      if (!cred.name || seenCrewItemKey.has(key)) continue;
      if (cred.expiry && !inDateRange(cred.expiry, f.dateFrom, f.dateTo)) continue;
      const daysRemaining = diffDaysIso(cred.expiry || '', asOf);
      allExpiryRows.push({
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
      if (rec.expiry && !inDateRange(rec.expiry, f.dateFrom, f.dateTo)) continue;
      const daysRemaining = diffDaysIso(rec.expiry || '', asOf);
      allExpiryRows.push({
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

  allExpiryRows.sort((a, b) => {
    if (a.daysRemaining === null && b.daysRemaining === null) return 0;
    if (a.daysRemaining === null) return 1;
    if (b.daysRemaining === null) return -1;
    return a.daysRemaining - b.daysRemaining;
  });

  // Expiry window KPIs only aggregate verified S4 trainingRecords or explicitly checked items (not unverified legacy strings when S4 is missing)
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

  // 3. Filter tasks & compute department bottlenecks (only when S5 tasks collection is available & attributed)
  const filteredTasks = hasTasksSource
    ? dataset.tasks.filter((t) => {
        if (f.department !== 'ALL' && t.department !== f.department) return false;
        const refDate = (t.dueDate || t.due || t.createdAt || '').slice(0, 10);
        if ((f.dateFrom || f.dateTo) && refDate && !inDateRange(refDate, f.dateFrom, f.dateTo)) {
          return false;
        }
        if (!matchesSearch([t.title, t.titleAr, t.department, t.status, t.origin], f.searchQuery)) {
          return false;
        }
        return true;
      })
    : [];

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

  for (const t of filteredTasks) {
    // Only aggregate bottleneck stats for tasks with explicit department attribution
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
    const isDone = Boolean(t.done || t.status === 'Done' || t.status === 'Superseded');
    const dueStr = (t.dueDate || t.due || '').slice(0, 10);
    const dueDelta = isValidIsoDate(dueStr) ? diffDaysIso(dueStr, asOf) : null;
    const isOverdue = !isDone && dueDelta !== null && dueDelta < 0;

    if (isDone) {
      cur.completed += 1;
    } else {
      cur.open += 1;
      openTasksCount += 1;
      if (t.status === 'On Hold') {
        cur.onHold += 1;
        onHoldTasksCount += 1;
      }
      if (isOverdue) {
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

  const hasAttributedTasks = hasTasksSource && deptAcc.size > 0;
  const departmentBottlenecks: S8DepartmentBottleneckRow[] = hasAttributedTasks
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

  // 4. Crew qualification compliance (strictly refuses unverified legacy items as proof of qualification)
  const crewComplianceRowsAll: S8CrewComplianceRow[] = filteredCrew.map((c) => {
    const crewItems = allExpiryRows.filter((e) => e.crewId === String(c.id));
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
    const openTasksCountForCrew = filteredTasks.filter(
      (t) =>
        !t.done &&
        t.status !== 'Done' &&
        t.status !== 'Superseded' &&
        ((t.crewId && t.crewId === String(c.id)) ||
          t.title.includes(c.name) ||
          t.title.includes(c.staffId)),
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

  const crewComplianceRows = crewComplianceRowsAll.filter((r) => {
    if (
      f.status !== 'ALL' &&
      ['ELIGIBLE', 'EXPIRING_SOON', 'EXPIRED', 'AWAITING_EVIDENCE', 'INELIGIBLE'].includes(f.status)
    ) {
      return r.readinessStatus === f.status;
    }
    return true;
  });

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

  // 5. Training programmes completion & progress (strictly requires available & complete programme records)
  const programmeRows: S8ProgrammeProgressRow[] = hasProgrammesSource
    ? dataset.programmes
        .filter((p) => {
          if (!Array.isArray(p.enrolledCrewIds) || p.enrolledCrewIds.length === 0) return false;
          if (f.fleet !== 'ALL' && p.fleet && p.fleet !== 'ALL' && p.fleet !== f.fleet) return false;
          if (f.category !== 'All' && p.category !== f.category) return false;
          if (!matchesSearch([p.code, p.title, p.titleAr, p.category, p.fleet], f.searchQuery)) {
            return false;
          }
          return true;
        })
        .map((p) => {
          const enrolled = p.enrolledCrewIds.length;
          const completed = p.completedCrewIds.length;
          const inProgress = p.inProgressCrewIds.length;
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
  const assessmentRows = hasAssessmentsSource
    ? dataset.testResults.filter((a) => {
        const crew = crewMap.get(String(a.crewId));
        if (f.fleet !== 'ALL' && (a.fleet || crew?.fleet) !== f.fleet) return false;
        if (f.category !== 'All' && crew && crew.group !== f.category) return false;
        if (!inDateRange(a.date, f.dateFrom, f.dateTo)) return false;
        if (
          !matchesSearch(
            [a.testCode, a.testName, a.domain, a.evaluator, a.outcome, crew?.name, crew?.staffId],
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

  // 7. Sessions, instructor workload & simulator/resource utilisation (never guesses missing capacity hours)
  const filteredSessions = dataset.sessions.filter((s) => {
    if (s.status === 'Cancelled') return false;
    if (f.fleet !== 'ALL' && s.fleet && s.fleet !== f.fleet) return false;
    if (!inDateRange(s.date, f.dateFrom, f.dateTo)) return false;
    if (!matchesSearch([s.course, s.instructor, s.room, s.fleet], f.searchQuery)) return false;
    return true;
  });

  const instructorAcc = new Map<
    string,
    {
      sessions: number;
      hours: number;
      trainees: number;
      evals: number;
      failedEvals: number;
      courses: Set<string>;
    }
  >();

  for (const s of filteredSessions) {
    const name = s.instructor || 'Unassigned';
    const hrs = parseHmHours(s.start, s.end);
    const cur = instructorAcc.get(name) ?? {
      sessions: 0,
      hours: 0,
      trainees: 0,
      evals: 0,
      failedEvals: 0,
      courses: new Set<string>(),
    };
    cur.sessions += 1;
    cur.hours += hrs;
    cur.trainees += Number(s.trainees) || 0;
    if (s.course) cur.courses.add(s.course);
    instructorAcc.set(name, cur);
  }

  for (const a of assessmentRows) {
    const name = a.evaluator || 'Unassigned';
    const cur = instructorAcc.get(name) ?? {
      sessions: 0,
      hours: 0,
      trainees: 0,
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

  // Resource utilisation: ONLY compute utilisationPct when explicit positive dailyAvailableHours exists
  const uniqueSessionDays = Math.max(1, new Set(filteredSessions.map((s) => s.date)).size);
  const resourceMap = new Map<
    string,
    {
      type: 'Classroom' | 'FSS_Simulator' | 'VACBI';
      capacitySeats: number;
      dailyHours: number | null;
      sessions: number;
      bookedHours: number;
      trainees: number;
    }
  >();

  for (const rm of dataset.rooms) {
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
      bookedHours: 0,
      trainees: 0,
    });
  }

  for (const s of filteredSessions) {
    const existing = resourceMap.get(s.room) ?? {
      type:
        s.resourceType === 'FSS_Simulator' || s.resourceType === 'VACBI'
          ? s.resourceType
          : /vacbi/i.test(s.room)
            ? 'VACBI'
            : /fss|sim/i.test(s.room)
              ? 'FSS_Simulator'
              : 'Classroom',
      capacitySeats: 0,
      dailyHours: null,
      sessions: 0,
      bookedHours: 0,
      trainees: 0,
    };
    existing.sessions += 1;
    existing.bookedHours += parseHmHours(s.start, s.end);
    existing.trainees += Number(s.trainees) || 0;
    resourceMap.set(s.room, existing);
  }

  const resourceRows: S8ResourceUtilisationRow[] = [...resourceMap.entries()]
    .filter(([, v]) => v.sessions > 0 || v.capacitySeats > 0)
    .map(([resourceName, v]) => {
      const capacityHours =
        v.dailyHours !== null ? Number((v.dailyHours * uniqueSessionDays).toFixed(1)) : null;
      const bookedHours = Number(v.bookedHours.toFixed(1));
      const utilisationPct =
        capacityHours !== null && capacityHours > 0
          ? Math.min(100, Number(((bookedHours / capacityHours) * 100).toFixed(1)))
          : null;
      const avgSeatFillPct =
        v.sessions > 0 && v.capacitySeats > 0
          ? Math.min(100, Number((((v.trainees / v.sessions) / v.capacitySeats) * 100).toFixed(1)))
          : null;
      const missingReason =
        capacityHours === null ? 'Missing explicit room dailyAvailableHours capacity' : null;
      return {
        resourceName,
        resourceType: v.type,
        sessionsCount: v.sessions,
        bookedHours,
        capacityHours,
        utilisationPct,
        avgSeatFillPct,
        traineesHosted: v.trainees,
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
    if (!matchesSearch([r.desc, r.status, crew?.name, crew?.staffId], f.searchQuery)) return false;
    return r.status !== 'Completed';
  });

  // 8. Missing evidence & incomplete records (requires S4 trainingRecords or evidence or qualStates)
  const hasEvidenceAuditSource =
    dataset.collectionAvailability.trainingRecords === 'available' ||
    dataset.collectionAvailability.evidence === 'available' ||
    dataset.collectionAvailability.qualStates === 'available';

  const evidenceGapRows: S8EvidenceGapRow[] = [];

  if (hasEvidenceAuditSource) {
    for (const tr of dataset.trainingRecords) {
      const crew = crewMap.get(String(tr.crew_id));
      if (!crew) {
        if (f.fleet === 'ALL' && f.category === 'All') {
          evidenceGapRows.push({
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

      if (!filteredCrewIds.has(String(crew.id))) continue;

      const linked = (tr.evidence_ids || [])
        .map((id) => evidenceMap.get(String(id)))
        .filter((x): x is S8EvidenceRecord => Boolean(x));

      if (linked.length === 0) {
        evidenceGapRows.push({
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
            evidenceGapRows.push({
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
            evidenceGapRows.push({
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
      const crewId = String(q.subject_ref?.id || '');
      const crew = crewMap.get(crewId);
      if (crew && !filteredCrewIds.has(crewId)) continue;
      if (!crew && (f.fleet !== 'ALL' || f.category !== 'All')) continue;
      evidenceGapRows.push({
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
      available: hasProgrammesSource && programmeRows.length > 0,
      missingDependency:
        hasProgrammesSource && programmeRows.length > 0
          ? null
          : 'Requires S4/S3 programmes collection with enrolledCrewIds',
      missingDependencyAr:
        hasProgrammesSource && programmeRows.length > 0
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
      available: hasAttributedTasks,
      missingDependency: hasAttributedTasks
        ? null
        : 'Requires S5 tasks with explicit department & due-date attribution',
      missingDependencyAr: hasAttributedTasks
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
    kpis: {
      totalCrewFiltered: crewComplianceRows.length,
      activeCrewCount,
      eligibleCrewCount,
      complianceRatePct,
      expiredItemsCount: hasVerifiedTrainingSource ? expiryBuckets.EXPIRED : null,
      expiring30Count: hasVerifiedTrainingSource ? expiryBuckets.D1_30 : null,
      expiring60Count: hasVerifiedTrainingSource ? expiryBuckets.D31_60 : null,
      expiring90Count: hasVerifiedTrainingSource ? expiryBuckets.D61_90 : null,
      openTasksCount: hasAttributedTasks ? openTasksCount : null,
      overdueTasksCount: hasAttributedTasks ? overdueTasksCount : null,
      onHoldTasksCount: hasAttributedTasks ? onHoldTasksCount : null,
      programmeAvgCompletionPct,
      instructorTotalHours,
      resourceAvgUtilisationPct,
      assessmentPassRatePct,
      remedialRequiredCount: hasAssessmentsSource ? remedialRows.length : null,
      evidenceGapCount: hasEvidenceAuditSource ? evidenceGapRows.length : null,
    },
    crewComplianceRows,
    expiryRows: allExpiryRows,
    expiryBuckets,
    taskRows: filteredTasks,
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
 * task title with its separate due date metadata without mutating task.title.
 */
export function formatS8TaskWorkspaceHeadline(
  task: Pick<S8TaskRecord, 'title' | 'titleAr' | 'dueDate' | 'due'>,
  locale: 'en' | 'ar' = 'en',
): string {
  const baseTitle = (locale === 'ar' && task.titleAr ? task.titleAr : task.title).trim();
  const due = (task.dueDate || task.due || '').slice(0, 10);
  return due ? `${baseTitle} — ${due}` : baseTitle;
}
