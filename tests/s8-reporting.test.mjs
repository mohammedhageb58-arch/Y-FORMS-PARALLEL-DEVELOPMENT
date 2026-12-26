/**
 * Y-FORMS Stage S8 — Automated Unit & Operational Scenario Tests
 * Tests calculation formulas, missing-data/unavailable KPI guards,
 * synthetic vs. live-partial separation, 12 operational scenarios,
 * cross-filtering, domain CSV exports, and EN/AR i18n parity.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { normalizeYFormsSnapshot, isValidIsoDate } from '../src/modules/s8-reporting/adapter.ts';
import {
  buildCsvDocument,
  classifyExpiryBucket,
  computeS8Report,
  diffDaysIso,
  escapeCsvCell,
  exportS8DomainCsv,
  formatS8TaskWorkspaceHeadline,
  getTaskDueState,
} from '../src/modules/s8-reporting/engine.ts';
import {
  buildS8ClassRosterDetail,
  buildS8CrewStatusDetail,
  buildS8ProgrammeRosterDetail,
  buildS8TaskWorkspaceDetail,
} from '../src/modules/s8-reporting/detailBuilders.ts';
import { S8_I18N } from '../src/modules/s8-reporting/i18n.ts';

const fixturePath = path.resolve(process.cwd(), 'src/fixtures/s8.reporting.synthetic.json');
const syntheticRawText = fs.readFileSync(fixturePath, 'utf8');
const syntheticJson = JSON.parse(syntheticRawText);

test('S8 fixture provenance and zero-PII email hygiene', () => {
  assert.equal(syntheticJson._synthetic, true);
  assert.equal(syntheticJson._compatibility, 'unverified-placeholder');
  const emails = syntheticRawText.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g) ?? [];
  assert.ok(emails.length >= 16);
  for (const email of emails) {
    assert.ok(email.endsWith('.invalid') || email.endsWith('.example'), `Unexpected email domain: ${email}`);
  }
});

test('S8 adapter normalizes synthetic fixture without mutating input', () => {
  const before = JSON.stringify(syntheticJson);
  const dataset = normalizeYFormsSnapshot(syntheticJson);
  assert.equal(JSON.stringify(syntheticJson), before);
  assert.equal(dataset.contractStatus, 'draft-unverified');
  assert.equal(dataset.dataOrigin, 'synthetic_demo');
  assert.equal(dataset.crew.length, 16);
  assert.equal(dataset.classes.length, 9);
  assert.equal(dataset.collectionAvailability.classes, 'available');
  assert.equal(dataset.collectionAvailability.programmes, 'available');
  assert.equal(dataset.collectionAvailability.restrictions, 'unavailable');
});

test('S8 adapter handles null/corrupt snapshot safely and distinguishes live-partial origin', () => {
  const corrupt = normalizeYFormsSnapshot(null, { dataOrigin: 'live_adapter' });
  assert.equal(corrupt.dataOrigin, 'live_adapter');
  assert.equal(corrupt.crew.length, 0);
  assert.equal(corrupt.collectionAvailability.classes, 'unavailable');
  assert.equal(corrupt.collectionAvailability.programmes, 'unavailable');
  assert.equal(corrupt.collectionAvailability.trainingRecords, 'unavailable');
  assert.ok(corrupt.limitations.length >= 4);

  const report = computeS8Report(corrupt);
  assert.equal(report.kpis.complianceRatePct, null);
  assert.equal(report.kpis.programmeAvgCompletionPct, null);
  assert.equal(report.kpis.resourceAvgUtilisationPct, null);
  assert.equal(report.kpis.openTasksCount, null);
  assert.equal(report.kpis.assessmentPassRatePct, null);
  assert.equal(report.kpis.evidenceGapCount, null);
});

test('S8 Condition 3: refuses to compute qualifications, programmes, bottlenecks, or resource utilisation from incomplete/unverified records', () => {
  const unverifiedLiveSnapshot = normalizeYFormsSnapshot(
    {
      _synthetic: false,
      asOfDate: '2026-12-26',
      crew: [
        {
          id: 'L1',
          staffId: 'SYN-LIVE-1',
          name: 'Live Unverified Sample',
          rank: 'CAPT',
          group: 'Flight',
          fleet: 'A320',
          status: 'Active',
          creds: [{ name: 'Class 1 Medical', expiry: '2027-08-01' }],
        },
      ],
      rooms: [{ id: 'R1', name: 'Classroom A', capacity: 20 }],
      sessions: [
        {
          id: 'S1',
          date: '2026-12-27',
          start: '08:00',
          end: '12:00',
          room: 'Classroom A',
          course: 'CRM',
          instructor: 'Inst 1',
          trainees: 10,
          fleet: 'A320',
        },
      ],
      tasks: [{ id: 'T1', title: 'Unattributed task', department: '', status: 'Open', done: false }],
      programmes: [{ id: 'P1', code: 'P1', title: 'Empty prog', category: 'Flight', enrolledCrewIds: [], completedCrewIds: [], inProgressCrewIds: [] }],
      trainingRecords: [],
      evidence: [],
      testResults: [],
    },
    { dataOrigin: 'partial_adapter' },
  );

  const report = computeS8Report(unverifiedLiveSnapshot);

  assert.equal(report.kpis.complianceRatePct, null);
  assert.equal(report.kpis.eligibleCrewCount, null);
  assert.equal(report.crewComplianceRows[0].readinessStatus, 'AWAITING_EVIDENCE');
  assert.equal(report.kpis.programmeAvgCompletionPct, null);
  assert.equal(report.kpis.resourceAvgUtilisationPct, null);
  assert.equal(report.resourceRows[0].utilisationPct, null);
  assert.ok(report.resourceRows[0].missingReason?.includes('dailyAvailableHours'));
  assert.equal(report.kpis.openTasksCount, null);
  assert.equal(report.departmentBottlenecks.length, 0);
  assert.equal(report.metricDependencies.find((d) => d.metricKey === 'classes_attendance')?.available, false);
});

test('S8 KPI calculations across all operational domains on interconnected synthetic dataset', () => {
  const ds = normalizeYFormsSnapshot(syntheticJson);
  const report = computeS8Report(ds);

  assert.equal(report.kpis.totalCrewFiltered, 16);
  assert.equal(report.kpis.activeCrewCount, 15);
  assert.equal(report.kpis.expiredItemsCount, 2);
  assert.equal(report.kpis.expiring30Count, 2);

  assert.equal(report.kpis.openTasksCount, 10);
  assert.equal(report.kpis.overdueTasksCount, 6);
  assert.equal(report.kpis.onHoldTasksCount, 2);
  assert.equal(
    report.taskViewRows.filter((r) => r.dueState === 'OVERDUE').length,
    report.kpis.overdueTasksCount,
  );
  assert.ok((report.kpis.overdueTasksCount ?? 0) + (report.kpis.onHoldTasksCount ?? 0) <= (report.kpis.openTasksCount ?? 0));
  assert.equal(report.departmentBottlenecks.length, 4);
  assert.equal(report.departmentBottlenecks[0].department, 'Training');

  assert.equal(report.programmeRows.length, 4);
  assert.equal(report.kpis.programmeAvgCompletionPct, 41.7);

  assert.equal(report.assessmentRows.length, 10);
  assert.equal(report.kpis.assessmentPassRatePct, 60);
  assert.equal(report.remedialRows.length, 5);

  assert.equal(report.resourceRows.length, 5);
  assert.notEqual(report.kpis.resourceAvgUtilisationPct, null);

  assert.equal(report.kpis.evidenceGapCount, 10);
  assert.ok(report.evidenceGapRows.some((g) => g.gapType === 'ORPHAN_REFERENCE' && g.referenceId === 'SYN-TR-22'));
  assert.equal(report.dataQualityWarnings.length, 0);
});

test('S8 multi-dimensional cross-filtering narrows crew, tasks, classes, programmes, evidence gaps, and preserves readiness during non-expiry date windows', () => {
  const ds = normalizeYFormsSnapshot(syntheticJson);

  const a330Cabin = computeS8Report(ds, { fleet: 'A330', category: 'Cabin' });
  assert.equal(a330Cabin.kpis.totalCrewFiltered, 2);
  assert.ok(a330Cabin.crewComplianceRows.every((c) => c.fleet === 'A330' && c.group === 'Cabin'));

  // Cross-filter tasks by fleet A330 -> must narrow task KPIs & rows, not leak A320 tasks
  const a330Tasks = computeS8Report(ds, { fleet: 'A330' });
  assert.ok(a330Tasks.taskViewRows.length < 12);
  assert.ok(a330Tasks.taskViewRows.some((r) => r.task.id === 'SYN-TSK-04'));
  assert.ok(a330Tasks.taskViewRows.some((r) => r.task.id === 'SYN-TSK-10'));
  assert.equal(a330Tasks.taskViewRows.some((r) => r.task.id === 'SYN-TSK-12'), false);

  const deptTraining = computeS8Report(ds, { department: 'Training' });
  assert.equal(deptTraining.departmentBottlenecks.length, 1);
  assert.equal(deptTraining.departmentBottlenecks[0].department, 'Training');
  assert.equal(deptTraining.taskRows.length, 5);

  // Critical date-semantics check: filtering Dec 1–25 assessments/sessions MUST NOT drop 2027 crew compliance expiries
  const baseline = computeS8Report(ds);
  const dateWindow = computeS8Report(ds, { dateFrom: '2026-12-01', dateTo: '2026-12-25', dateScope: 'ALL_RELEVANT' });
  assert.ok(dateWindow.assessmentRows.every((a) => a.date >= '2026-12-01' && a.date <= '2026-12-25'));
  assert.equal(dateWindow.kpis.complianceRatePct, baseline.kpis.complianceRatePct);

  // Evidence gaps now also respond to searchQuery
  const rejectedSearch = computeS8Report(ds, { searchQuery: 'REJECTED' });
  assert.equal(rejectedSearch.evidenceGapRows.length, 1);
  assert.equal(rejectedSearch.evidenceGapRows[0].referenceId, 'SYN-EV-10');

  // Search by crew staffId
  const search = computeS8Report(ds, { searchQuery: 'SYN-3002' });
  assert.equal(search.kpis.totalCrewFiltered, 1);
  assert.equal(search.crewComplianceRows[0].staffId, 'SYN-3002');

  // Filter returning zero tasks on attributed source gives 0 (not null)
  const emptyFiltered = computeS8Report(ds, { searchQuery: 'NONEXISTENT-FILTER-TOKEN-999' });
  assert.equal(emptyFiltered.kpis.openTasksCount, 0);
  assert.equal(emptyFiltered.taskViewRows.length, 0);
});

test('S8 Scenarios 1–12: operational hierarchy, multi-class courses, multi-session partial attendance, rescheduled/cancelled sessions, missing fields & duplicates', () => {
  const ds = normalizeYFormsSnapshot(syntheticJson);
  const report = computeS8Report(ds);

  // Scenario 1: Same course delivered in two different classes (crs-101 A320 Recurrent Ground -> SYN-CLS-01 & SYN-CLS-02)
  const a320RecurrentClasses = report.classRows.filter((c) => c.courseName === 'A320 Recurrent Ground');
  assert.equal(a320RecurrentClasses.length, 2);
  assert.deepEqual(
    a320RecurrentClasses.map((c) => c.code).sort(),
    ['A320-RG-26B1', 'A320-RG-27B1'],
  );

  // Scenario 2 & 9: One class containing several sessions on different dates + trainee attending subset of sessions
  const batch1 = report.classRows.find((c) => c.classId === 'SYN-CLS-01');
  assert.ok(batch1);
  assert.equal(batch1.totalSessions, 2);
  assert.equal(batch1.sessionDateSpan, '2026-12-08 → 2026-12-09');
  assert.equal(batch1.enrolledCrewCount, 3); // SYN-C01, SYN-C04, SYN-C08
  assert.equal(batch1.fullAttendanceCrewCount, 2); // SYN-C01 & SYN-C04 attended both sessions
  assert.equal(batch1.partialAttendanceCrewCount, 1); // SYN-C08 attended 2026-12-08 only, absent 2026-12-09

  // Scenario 3 & 12: SYN-TSK-12 departmental task linked to specific class & session + task deadline distinct from session date
  const tsk12 = report.taskViewRows.find((r) => r.task.id === 'SYN-TSK-12');
  assert.ok(tsk12);
  assert.equal(tsk12.context.classLinkStatus, 'LINKED_SESSION');
  assert.equal(tsk12.context.classCode, 'A320-RG-26B1');
  assert.equal(tsk12.context.sessionId, 'SYN-SES-01');
  assert.equal(tsk12.context.sessionDate, '2026-12-08');
  assert.equal(tsk12.dueDate, '2026-12-14');
  assert.equal(tsk12.context.locationAndRoom, 'Aden Training Centre · Aden Classroom 1');
  assert.equal(tsk12.context.instructor, 'Capt. Tariq Al-Mansoori (TRI)');

  // Verify Scenario 3 also for multi-session class-level departmental task SYN-TSK-08
  const tsk08 = report.taskViewRows.find((r) => r.task.id === 'SYN-TSK-08');
  assert.ok(tsk08);
  assert.equal(tsk08.context.classLinkStatus, 'LINKED_CLASS');
  assert.equal(tsk08.context.classCode, 'A320-LPC-26B4');

  // Scenario 4: Departmental task with NO specific class assigned
  const tsk09 = report.taskViewRows.find((r) => r.task.id === 'SYN-TSK-09');
  assert.ok(tsk09);
  assert.equal(tsk09.context.scopeType, 'DEPARTMENTAL');
  assert.equal(tsk09.context.classLinkStatus, 'UNASSIGNED_CLASS');
  assert.equal(tsk09.context.classCode, null);
  assert.ok(tsk09.context.unassignedReasonEn?.includes('no class or session'));

  // Scenario 5: Individual crew task linked to class and trainee
  const tsk05 = report.taskViewRows.find((r) => r.task.id === 'SYN-TSK-05');
  assert.ok(tsk05);
  assert.equal(tsk05.context.classLinkStatus, 'LINKED_SESSION');
  assert.equal(tsk05.context.classCode, 'CAB-SEP-26B4');
  assert.equal(tsk05.context.sessionId, 'SYN-SES-06');
  assert.equal(tsk05.context.crewDisplay, 'F/A Salma Al-Basha');

  // Scenario 6: Course requirement with no scheduled session yet
  const tsk01 = report.taskViewRows.find((r) => r.task.id === 'SYN-TSK-01');
  assert.ok(tsk01);
  assert.equal(tsk01.context.scopeType, 'COURSE_UNSCHEDULED');
  assert.equal(tsk01.context.classLinkStatus, 'UNASSIGNED_CLASS');
  assert.equal(tsk01.context.courseName, 'Dangerous Goods');
  assert.equal(tsk01.context.sessionId, null);

  // Scenario 7: Rescheduled session preserves original date in history AND responds to date search on original date
  const ses10 = report.sessionRows.find((s) => s.sessionId === 'SYN-SES-10');
  assert.ok(ses10);
  assert.equal(ses10.status, 'Rescheduled');
  assert.equal(ses10.date, '2026-12-29');
  assert.equal(ses10.originalDate, '2026-12-24');
  assert.ok(ses10.rescheduleReason);
  const origDateFilter = computeS8Report(ds, { dateFrom: '2026-12-24', dateTo: '2026-12-24', dateScope: 'SESSION_DATE' });
  assert.ok(origDateFilter.sessionRows.some((s) => s.sessionId === 'SYN-SES-10'));

  // Scenario 8: Cancelled session appears in sessionRows with reason, excluded from active bay hours
  const ses12 = report.sessionRows.find((s) => s.sessionId === 'SYN-SES-12');
  assert.ok(ses12);
  assert.equal(ses12.status, 'Cancelled');
  assert.ok(ses12.cancellationReason);
  assert.equal(report.kpis.cancelledSessionsCount, 1);
  const cairoBay = report.resourceRows.find((r) => r.resourceName === 'Cairo FSS Bay A320');
  assert.equal(cairoBay?.cancelledSessionsCount, 1);

  // Contradiction check: Disp. Sami Al-Aghbari (failed Dispatch exam) is NOT listed as instructor on SYN-SES-09
  const ses09 = report.sessionRows.find((s) => s.sessionId === 'SYN-SES-09');
  assert.ok(ses09 && ses09.instructor !== 'Disp. Sami Al-Aghbari (FDO)');

  // Scenario 10: Missing instructor, location, room, or roster flags handled honestly without faking instructor or resource rows
  const incompleteDs = normalizeYFormsSnapshot({
    ...syntheticJson,
    sessions: [
      ...syntheticJson.sessions,
      {
        id: 'SYN-SES-INCOMPLETE',
        date: '2027-01-09',
        start: '09:00',
        end: '12:00',
        room: '',
        location: '',
        course: 'A320 Recurrent Ground',
        instructor: '',
        trainees: null,
        traineeIds: [],
        fleet: 'A320',
        status: 'Scheduled',
      },
    ],
  });
  const incReport = computeS8Report(incompleteDs);
  const incRow = incReport.sessionRows.find((s) => s.sessionId === 'SYN-SES-INCOMPLETE');
  assert.ok(incRow);
  assert.deepEqual(incRow.missingFields, ['instructor', 'location', 'room', 'roster']);
  assert.equal(incRow.rosterStatus, 'MISSING');
  assert.equal(incReport.resourceRows.some((r) => r.resourceName === ''), false);
  assert.equal(incReport.instructorRows.some((i) => i.instructorName === 'Unassigned'), false);

  // Scenario 11: Duplicate source records deduplicated cleanly & reported in dataQualityWarnings
  const dupDs = normalizeYFormsSnapshot({
    ...syntheticJson,
    trainingRecords: [...syntheticJson.trainingRecords, { ...syntheticJson.trainingRecords[0], id: 'SYN-TR-01-DUP' }],
    tasks: [...syntheticJson.tasks, syntheticJson.tasks[0]],
    programmes: [
      {
        ...syntheticJson.programmes[0],
        enrolledCrewIds: ['SYN-C01', 'SYN-C01', 'SYN-C02'],
        completedCrewIds: ['SYN-C01', 'SYN-C01'],
        inProgressCrewIds: ['SYN-C01', 'SYN-C02'], // SYN-C01 already completed -> must not double count!
      },
    ],
  });
  const dupReport = computeS8Report(dupDs);
  assert.equal(dupReport.kpis.openTasksCount, 10); // not 11!
  assert.ok(dupReport.dataQualityWarnings.length >= 2);
  assert.equal(dupReport.programmeRows[0].enrolled, 2);
  assert.equal(dupReport.programmeRows[0].completed, 1);
  assert.equal(dupReport.programmeRows[0].inProgress, 1);
  assert.equal(dupReport.programmeRows[0].notStarted, 0);

  // CSV Exports agreement: Tasks CSV includes Class Code, Session ID, Linked Training Session Date vs Task Deadline
  const taskCsv = exportS8DomainCsv('tasks_bottlenecks', report, 'en');
  assert.match(taskCsv, /Task ID,Operational Scope,Department,Task Title,Course,Class \/ Batch Code,Class \/ Batch Name,Session ID,Linked Training Session Date/);
  assert.match(taskCsv, /SYN-TSK-12,.*A320-RG-26B1,.*SYN-SES-01,2026-12-08,.*2026-12-14/);

  const sesCsv = exportS8DomainCsv('sessions_attendance', report, 'en');
  assert.match(sesCsv, /SYN-SES-10,A320-LPC-26B4,.*2026-12-29,2026-12-24/);
  assert.match(sesCsv, /SYN-SES-12,A320-LPC-26B4,.*Cancelled/);
});

test('S8 date validation, task due state, and CSV formula-injection protection', () => {
  assert.equal(isValidIsoDate('2026-02-30'), false);
  assert.equal(isValidIsoDate('2026-02-28'), true);
  assert.equal(diffDaysIso('2026-02-30', '2026-12-26'), null);
  assert.equal(diffDaysIso('2027-01-10', '2026-12-26'), 15);
  assert.equal(classifyExpiryBucket(-1), 'EXPIRED');
  assert.equal(classifyExpiryBucket(15), 'D1_30');
  assert.equal(classifyExpiryBucket(45), 'D31_60');
  assert.equal(classifyExpiryBucket(75), 'D61_90');
  assert.equal(classifyExpiryBucket(120), 'VALID_90_PLUS');

  assert.equal(
    getTaskDueState({ id: '1', title: 't', department: 'Training', status: 'Open', done: false, dueDate: '2026-12-20' }, '2026-12-26'),
    'OVERDUE',
  );
  assert.equal(
    getTaskDueState({ id: '2', title: 't', department: 'Training', status: 'On Hold', done: false, dueDate: '2026-12-20' }, '2026-12-26'),
    'ON_HOLD',
  );

  assert.equal(escapeCsvCell('=CMD|calc'), "'=CMD|calc");
  assert.equal(escapeCsvCell('+1+1'), "'+1+1");
  const csv = buildCsvDocument(['ID', 'Formula'], [['1', '@SUM(A1)']]);
  assert.match(csv, /^ID,Formula\r\n1,'@SUM\(A1\)$/);
});

test('S8 EN (LTR) and AR (RTL) localization dictionaries have complete structural parity', () => {
  const flattenKeys = (obj, prefix = '') => {
    const keys = [];
    for (const [k, v] of Object.entries(obj)) {
      const p = prefix ? `${prefix}.${k}` : k;
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        keys.push(...flattenKeys(v, p));
      } else {
        assert.equal(typeof v, 'string', `${p} must be a string`);
        assert.ok(v.trim().length > 0, `${p} must not be empty`);
        keys.push(p);
      }
    }
    return keys.sort();
  };

  assert.deepEqual(flattenKeys(S8_I18N.en), flattenKeys(S8_I18N.ar));
});

test('S8 task-title standard: every synthetic task uses single-action short title, realistic crew names/ranks, Arabic subject descriptions, and localized states', () => {
  const crewById = new Map(syntheticJson.crew.map((c) => [c.id, c]));

  const placeholderSurnames = /\bAl-(?:Synthetic|Test|Sample|Fixture|Mock|Demo|Sim|Eval)\b/i;
  for (const member of syntheticJson.crew) {
    assert.ok(!placeholderSurnames.test(member.name), `Crew name sounds artificial: ${member.name}`);
    assert.ok(member.name.split(/\s+/).length >= 3, `Crew name must include rank + full name: ${member.name}`);
  }

  const approvedVerbs = /^(Book|Enrol|Obtain|Publish|Compile|Issue|Record|File)\b/;
  const prohibitedPatterns = [
    /\brenew(?:al)?\b/i,
    /\bverify\b/i,
    /\breview\b/i,
    /\bcheck(?:s)?\b/i,
    /\bfollow\s*up\b/i,
    /\bhandle\b/i,
    /\binvestigate\b/i,
    /\boverdue\b/i,
    /\bexpired\b/i,
    /\bSYN-[A-Z0-9-]+\b/i,
    /\b\d{4}-\d{2}-\d{2}\b/,
    /\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{4}\b/i,
    /\b(?:Open|On Hold|Done|Pending)\b/,
    /\band\b/i,
  ];
  const deptNames = ['Training', 'Flight Operations', 'Cabin Crew', 'Compliance & Quality'];

  assert.equal(syntheticJson.tasks.length, 12);

  for (const task of syntheticJson.tasks) {
    assert.ok(task.title && task.title.trim().length > 0, `${task.id} missing title`);
    assert.ok(task.title.length <= 72, `${task.id} title must stay concise and direct (${task.title.length} chars): ${task.title}`);
    assert.ok(task.titleAr && task.titleAr.trim().length > 0, `${task.id} missing titleAr`);
    assert.ok(task.department && deptNames.includes(task.department), `${task.id} must keep department as separate metadata`);
    assert.ok(isValidIsoDate(task.dueDate), `${task.id} must keep valid ISO dueDate separately`);
    assert.ok(task.status && task.status.length > 0, `${task.id} must keep status separately`);

    assert.match(task.title, approvedVerbs, `${task.id} title must start with observable verb: ${task.title}`);
    assert.ok(task.deliverable && task.deliverable.trim().length > 0, `${task.id} missing workspace deliverable`);
    assert.ok(task.deliverableAr && task.deliverableAr.trim().length > 0, `${task.id} missing workspace deliverableAr`);
    assert.ok(task.subject && task.subject.trim().length > 0, `${task.id} missing subject`);
    assert.ok(task.subjectAr && task.subjectAr.trim().length > 0, `${task.id} missing Arabic subject description`);
    assert.ok(task.title.toLowerCase().includes(task.subject.toLowerCase()), `${task.id} title must include subject "${task.subject}": ${task.title}`);

    for (const pattern of prohibitedPatterns) {
      assert.equal(pattern.test(task.title), false, `${task.id} matched prohibited pattern ${pattern}: ${task.title}`);
    }
    for (const dept of deptNames) {
      assert.equal(task.title.includes(dept), false, `${task.id} must not embed department "${dept}" in title: ${task.title}`);
    }

    if (task.crewId) {
      const crew = crewById.get(task.crewId);
      assert.ok(crew, `${task.id} references unknown crewId ${task.crewId}`);
      assert.ok(task.title.includes(`— ${crew.name}`), `${task.id} must append crew rank + full name: ${task.title}`);
    } else {
      assert.equal(task.title.includes('—'), false, `${task.id} departmental task must not name an individual crew suffix: ${task.title}`);
    }

    const enHeadline = formatS8TaskWorkspaceHeadline(task, 'en');
    assert.equal(enHeadline, `${task.title} — ${task.dueDate}`);
    const arHeadline = formatS8TaskWorkspaceHeadline(task, 'ar');
    assert.equal(arHeadline, `${task.titleAr} — ${task.dueDate}`);
  }

  for (const loc of ['en', 'ar']) {
    for (const val of Object.values(S8_I18N[loc].taskStates)) {
      assert.equal(/[A-Z0-9]+_[A-Z0-9]+/.test(val), false, `Raw enum exposed in taskStates.${loc}: ${val}`);
    }
  }
  assert.equal(S8_I18N.en.taskStates.ON_HOLD, 'On Hold');
  assert.equal(S8_I18N.ar.taskStates.ON_HOLD, 'معلقة');
});

test('S8 Task Workspace usability: Priority A-D structure, 5-entity separation, and zero dev leaks', () => {
  const ds = normalizeYFormsSnapshot(syntheticJson);
  const report = computeS8Report(ds);
  const deptLabel = (id) => id;

  // 1. SYN-TSK-12: Priority A/B/C/D verification
  const tsk12Row = report.taskViewRows.find((r) => r.task.id === 'SYN-TSK-12');
  assert.ok(tsk12Row);
  const detail12En = buildS8TaskWorkspaceDetail(tsk12Row, 'en', {
    departmentLabel: deptLabel(tsk12Row.task.department),
    crewList: ds.crew,
  });
  assert.equal(detail12En.kicker, S8_I18N.en.taskWorkspace.priorityAHeading);
  assert.equal(detail12En.disclosure?.defaultOpen, false);
  const aMap12 = new Map(detail12En.identityGrid?.map((f) => [f.label, f.value]));
  assert.equal(aMap12.get(S8_I18N.en.taskWorkspace.crewLabel), S8_I18N.en.taskWorkspace.departmentalScope);
  assert.equal(aMap12.get(S8_I18N.en.taskWorkspace.dueDateLabel), '2026-12-14');
  assert.equal(aMap12.get(S8_I18N.en.taskWorkspace.scheduleStateLabel), S8_I18N.en.taskStates.DONE);

  const bSec12 = detail12En.sections[0];
  assert.equal(bSec12.heading, S8_I18N.en.taskWorkspace.priorityBHeading);
  const bMap12 = new Map(bSec12.fields.map((f) => [f.label, f.value]));
  assert.equal(bMap12.get(S8_I18N.en.taskWorkspace.courseLabel), 'A320 Recurrent Ground');
  assert.equal(bMap12.get(S8_I18N.en.taskWorkspace.courseIdentityLabel), 'C101');
  assert.equal(
    bMap12.get(S8_I18N.en.taskWorkspace.classBatchLabel),
    'A320-RG-26B1 · A320 Recurrent Ground — Dec Batch 1',
  );
  assert.ok(bMap12.get(S8_I18N.en.taskWorkspace.sessionLabel)?.includes('Session #1 (08:00–13:00)'));
  assert.equal(bMap12.get(S8_I18N.en.taskWorkspace.trainingDateLabel), '2026-12-08');

  // 2. SYN-TSK-03: Evidence Follow-Up (CRM / C103) — honest non-duplicating fields
  const tsk03Row = report.taskViewRows.find((r) => r.task.id === 'SYN-TSK-03');
  assert.ok(tsk03Row);
  const detail03En = buildS8TaskWorkspaceDetail(tsk03Row, 'en', {
    departmentLabel: deptLabel(tsk03Row.task.department),
    crewList: ds.crew,
  });
  const bMap03 = new Map(detail03En.sections[0].fields.map((f) => [f.label, f.value]));
  const cMap03 = new Map(detail03En.sections[1].fields.map((f) => [f.label, f.value]));

  assert.equal(bMap03.get(S8_I18N.en.taskWorkspace.courseLabel), 'CRM');
  assert.equal(bMap03.get(S8_I18N.en.taskWorkspace.courseIdentityLabel), 'C103');
  assert.equal(
    bMap03.get(S8_I18N.en.taskWorkspace.classBatchLabel),
    'Not recorded in historical training data',
  );
  assert.equal(
    bMap03.get(S8_I18N.en.taskWorkspace.sessionLabel),
    'Not recorded in historical training data',
  );
  assert.equal(
    bMap03.get(S8_I18N.en.taskWorkspace.trainingDateLabel),
    '2025-12-01 (Previously completed training)',
  );
  assert.notEqual(
    bMap03.get(S8_I18N.en.taskWorkspace.trainingDateLabel),
    bMap03.get(S8_I18N.en.taskWorkspace.classBatchLabel),
  );
  assert.equal(
    cMap03.get(S8_I18N.en.taskWorkspace.actionTypeLabel),
    S8_I18N.en.taskWorkspace.actionPurposeFollowup,
  );
  assert.ok(cMap03.get(S8_I18N.en.taskWorkspace.evidenceStateLabel)?.includes('SYN-CRM-2025-219'));
  assert.equal(detail03En.disclosure?.defaultOpen, false);
  const auditSec03 = detail03En.disclosure?.sections.find(
    (s) => s.heading === S8_I18N.en.taskWorkspace.auditHistoryLabel,
  );
  assert.ok(auditSec03 && auditSec03.fields.length >= 2);

  // 3. SYN-TSK-02: New Training Assignment (no historical class or training date)
  const tsk02Row = report.taskViewRows.find((r) => r.task.id === 'SYN-TSK-02');
  assert.ok(tsk02Row);
  const detail02En = buildS8TaskWorkspaceDetail(tsk02Row, 'en', { crewList: ds.crew });
  const bMap02 = new Map(detail02En.sections[0].fields.map((f) => [f.label, f.value]));
  const cMap02 = new Map(detail02En.sections[1].fields.map((f) => [f.label, f.value]));
  assert.equal(
    cMap02.get(S8_I18N.en.taskWorkspace.actionTypeLabel),
    S8_I18N.en.taskWorkspace.actionPurposeNew,
  );
  assert.equal(
    bMap02.get(S8_I18N.en.taskWorkspace.trainingDateLabel),
    'Not scheduled (new training booking required)',
  );
  assert.equal(bMap02.get(S8_I18N.en.taskWorkspace.classBatchLabel), 'Not yet scheduled (no class assigned)');

  // 4. SYN-TSK-11: Non-classroom credential
  const tsk11Row = report.taskViewRows.find((r) => r.task.id === 'SYN-TSK-11');
  assert.ok(tsk11Row);
  const detail11En = buildS8TaskWorkspaceDetail(tsk11Row, 'en', { crewList: ds.crew });
  const bMap11 = new Map(detail11En.sections[0].fields.map((f) => [f.label, f.value]));
  assert.equal(
    bMap11.get(S8_I18N.en.taskWorkspace.classBatchLabel),
    'Not applicable (non-classroom credential)',
  );

  // 5. Zero developer/stage leaks across ALL task & crew drawers in EN and AR
  const devLeakRegex = /(?:host callback|single-file|npm test|SHA-256|GitHub|\bS4\b|\bS5\b)/i;
  for (const loc of ['en', 'ar']) {
    for (const row of report.taskViewRows) {
      const detail = buildS8TaskWorkspaceDetail(row, loc, { crewList: ds.crew });
      assert.equal(
        devLeakRegex.test(JSON.stringify(detail)),
        false,
        `Developer text leaked in ${row.task.id} (${loc})`,
      );
    }
    for (const crewRow of report.crewComplianceRows) {
      const crewDetail = buildS8CrewStatusDetail(crewRow, loc, { taskRows: report.taskViewRows });
      assert.equal(
        devLeakRegex.test(JSON.stringify(crewDetail)),
        false,
        `Developer text leaked in ${crewRow.crewId} (${loc})`,
      );
    }
  }
});

test('S8 Crew Status transparency: 100% count reconciliation, Capt. Mansoor Al-Qubati, expiry safety, and 7 lifecycle states', () => {
  const ds = normalizeYFormsSnapshot(syntheticJson);
  const report = computeS8Report(ds);

  // 1. Every crew row reconciles summary counts with underlying items 100%
  for (const crew of report.crewComplianceRows) {
    assert.equal(
      crew.validItems + crew.expiringSoonItems + crew.expiredItems + crew.pendingEvidenceCount,
      crew.totalItems,
      `Sum of buckets must equal totalItems for ${crew.crewId}`,
    );
    assert.equal(
      crew.items.length,
      crew.totalItems,
      `items.length must equal totalItems for ${crew.crewId}`,
    );
    for (const bucket of ['VALID', 'EXPIRING_SOON', 'EXPIRED', 'UNVERIFIED_PENDING']) {
      const matchingCount = crew.items.filter((i) => i.countBucket === bucket).length;
      const expectedCount =
        bucket === 'VALID'
          ? crew.validItems
          : bucket === 'EXPIRING_SOON'
            ? crew.expiringSoonItems
            : bucket === 'EXPIRED'
              ? crew.expiredItems
              : crew.pendingEvidenceCount;
      assert.equal(matchingCount, expectedCount, `${crew.crewId} mismatch on bucket ${bucket}`);
    }
  }

  // 2. SYN-C02: Capt. Mansoor Al-Qubati explicit item identification
  const mansoor = report.crewComplianceRows.find((c) => c.crewId === 'SYN-C02');
  assert.ok(mansoor);
  assert.equal(mansoor.name, 'Capt. Mansoor Al-Qubati');
  assert.equal(mansoor.expiringSoonItems, 1);
  assert.equal(mansoor.pendingEvidenceCount, 1);
  assert.equal(mansoor.expiredItems, 0);
  assert.equal(mansoor.validItems, 0);
  assert.equal(mansoor.totalItems, 2);
  assert.equal(mansoor.nextExpiryDate, '2027-01-10');

  const simItem = mansoor.items.find((i) => i.countBucket === 'EXPIRING_SOON');
  assert.ok(simItem);
  assert.equal(simItem.itemName, 'A320 LPC Simulator');
  assert.equal(simItem.lifecycleState, 'VERIFIED_EXPIRING');
  assert.equal(simItem.expiryDate, '2027-01-10');
  assert.equal(simItem.documentRef, 'SYN-SIM-2026-088');

  const crmItem = mansoor.items.find((i) => i.countBucket === 'UNVERIFIED_PENDING');
  assert.ok(crmItem);
  assert.equal(crmItem.itemName, 'CRM');
  assert.equal(crmItem.courseCode, 'C103');
  assert.equal(crmItem.lifecycleState, 'EVIDENCE_SUBMITTED_PENDING');
  assert.equal(crmItem.documentRef, 'SYN-CRM-2025-219');
  assert.equal(crmItem.linkedTaskId, 'SYN-TSK-03');
  assert.match(crmItem.missingWhatEn, /countersigned|countersignature/i);

  const enrollmentNotice = mansoor.supplementalNotices.find(
    (n) => n.lifecycleState === 'TRAINING_NOT_COMPLETED',
  );
  assert.ok(enrollmentNotice);
  assert.equal(enrollmentNotice.linkedTaskId, 'SYN-TSK-02');

  const mansoorDrawer = buildS8CrewStatusDetail(mansoor, 'en', { taskRows: report.taskViewRows });
  assert.equal(mansoorDrawer.summaryFilters?.find((f) => f.id === 'ALL')?.count, 2);
  assert.equal(mansoorDrawer.summaryFilters?.find((f) => f.id === 'EXPIRING_SOON')?.count, 1);
  assert.equal(mansoorDrawer.summaryFilters?.find((f) => f.id === 'UNVERIFIED_PENDING')?.count, 1);
  assert.equal(mansoorDrawer.detailCards?.length, 2);
  assert.ok((mansoorDrawer.noticeCards?.length ?? 0) >= 1);

  // 3. SYN-C07: Capt. Rami Al-Awlaqi expired item identified explicitly, nextExpiryDate stays null
  const rami = report.crewComplianceRows.find((c) => c.crewId === 'SYN-C07');
  assert.ok(rami);
  assert.equal(rami.expiredItems, 1);
  assert.equal(rami.nextExpiryDate, null);
  assert.ok(rami.items.some((i) => i.lifecycleState === 'VERIFIED_EXPIRED' && i.countBucket === 'EXPIRED'));

  // 4. Crew with zero training/evidence records must NOT fabricate expired items and must emit NOT_ASSESSED_OR_NA
  const zeroRecordDs = normalizeYFormsSnapshot({
    ...syntheticJson,
    crew: [
      {
        id: 'SYN-ZERO-CREW',
        staffId: 'YE-9999',
        name: 'F/O Adel Al-Yafai',
        nameAr: 'ضابط أول عادل اليافعي',
        rank: 'First Officer',
        fleet: 'A320',
        status: 'Active',
        email: 'adel.alyafai@example.invalid',
      },
    ],
    training: [],
    evidence: [],
    assessments: [],
    tasks: [],
  });
  const zeroReport = computeS8Report(zeroRecordDs);
  const zeroCrew = zeroReport.crewComplianceRows[0];
  assert.ok(zeroCrew);
  assert.equal(zeroCrew.expiredItems, 0);
  assert.equal(zeroCrew.totalItems, 0);
  assert.ok(zeroCrew.supplementalNotices.some((n) => n.lifecycleState === 'NOT_ASSESSED_OR_NA'));

  // 5. All 7 lifecycle states exist in EN and AR without raw enums
  const expectedStates = [
    'TRAINING_NOT_COMPLETED',
    'COMPLETED_EVIDENCE_MISSING',
    'EVIDENCE_SUBMITTED_PENDING',
    'VERIFIED_VALID',
    'VERIFIED_EXPIRING',
    'VERIFIED_EXPIRED',
    'NOT_ASSESSED_OR_NA',
  ];
  for (const loc of ['en', 'ar']) {
    for (const state of expectedStates) {
      const label = S8_I18N[loc].crewStatus.lifecycleStates[state];
      assert.ok(label && label.trim().length > 0, `Missing lifecycleState ${state} in ${loc}`);
      assert.equal(/[A-Z0-9]+_[A-Z0-9]+/.test(label), false, `Raw enum in ${loc}: ${label}`);
    }
  }
});

test('S8 Class & Programme rosters reconcile summary counts 100%', () => {
  const ds = normalizeYFormsSnapshot(syntheticJson);
  const report = computeS8Report(ds);

  const cls01 = report.classRows.find((c) => c.classId === 'SYN-CLS-01');
  assert.ok(cls01);
  assert.equal(cls01.enrolledCrewCount, 3);
  assert.equal(cls01.fullAttendanceCrewCount, 2);
  assert.equal(cls01.partialAttendanceCrewCount, 1);
  assert.equal(cls01.crewAttendanceRoster.length, 3);
  const partialMember = cls01.crewAttendanceRoster.find((m) => m.classification === 'PARTIAL');
  assert.equal(partialMember?.crewName, 'F/O Hani Al-Shami');

  const cls01Detail = buildS8ClassRosterDetail(cls01, 'en', 'PARTIAL');
  assert.equal(cls01Detail.initialFilterId, 'PARTIAL');
  assert.equal(cls01Detail.detailCards?.length, 3);

  for (const prog of report.programmeRows) {
    assert.equal(
      prog.completed + prog.inProgress + prog.notStarted,
      prog.enrolled,
      `Programme ${prog.id} counts do not sum to enrolled`,
    );
    assert.equal(
      prog.rosterMembers.length,
      prog.enrolled,
      `Programme ${prog.id} rosterMembers length mismatch`,
    );
    const progDetail = buildS8ProgrammeRosterDetail(prog, 'ar');
    assert.equal(progDetail.detailCards?.length, prog.enrolled);
  }
});

