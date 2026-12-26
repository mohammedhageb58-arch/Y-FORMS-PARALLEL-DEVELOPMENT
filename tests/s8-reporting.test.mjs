/**
 * Y-FORMS Stage S8 — Automated Unit & Integration Tests
 * Tests calculation formulas, missing-data/unavailable KPI guards,
 * synthetic vs. live-partial separation, filtering, CSV security, and i18n parity.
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
  formatS8TaskWorkspaceHeadline,
  getTaskDueState,
} from '../src/modules/s8-reporting/engine.ts';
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
  assert.equal(dataset.collectionAvailability.programmes, 'available');
  assert.equal(dataset.collectionAvailability.restrictions, 'unavailable');
});

test('S8 adapter handles null/corrupt snapshot safely and distinguishes live-partial origin', () => {
  const corrupt = normalizeYFormsSnapshot(null, { dataOrigin: 'live_adapter' });
  assert.equal(corrupt.dataOrigin, 'live_adapter');
  assert.equal(corrupt.crew.length, 0);
  assert.equal(corrupt.collectionAvailability.programmes, 'unavailable');
  assert.equal(corrupt.collectionAvailability.trainingRecords, 'unavailable');
  assert.ok(corrupt.limitations.length >= 3);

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

  // Unverified legacy creds must NOT inflate qualified crew rate
  assert.equal(report.kpis.complianceRatePct, null);
  assert.equal(report.kpis.eligibleCrewCount, null);
  assert.equal(report.crewComplianceRows[0].readinessStatus, 'AWAITING_EVIDENCE');

  // Empty/incomplete programme enrollment excluded -> Data unavailable
  assert.equal(report.kpis.programmeAvgCompletionPct, null);

  // Room missing explicit dailyAvailableHours must NOT guess capacity -> Data unavailable
  assert.equal(report.kpis.resourceAvgUtilisationPct, null);
  assert.equal(report.resourceRows[0].utilisationPct, null);
  assert.ok(report.resourceRows[0].missingReason?.includes('dailyAvailableHours'));

  // Task missing department attribution must NOT produce bottleneck KPI -> Data unavailable
  assert.equal(report.kpis.openTasksCount, null);
  assert.equal(report.departmentBottlenecks.length, 0);
});

test('S8 KPI calculations across all 9 domains on interconnected synthetic dataset', () => {
  const ds = normalizeYFormsSnapshot(syntheticJson);
  const report = computeS8Report(ds);

  // 16 crew total: 15 Active, 1 Suspended (SYN-C07)
  assert.equal(report.kpis.totalCrewFiltered, 16);
  assert.equal(report.kpis.activeCrewCount, 15);

  // Verified expiry buckets (asOfDate = 2026-12-26)
  // Expired verified: SYN-TR-12 (SYN-C07, 2026-11-20), SYN-TR-19 (SYN-C14, 2026-12-22) => 2
  assert.equal(report.kpis.expiredItemsCount, 2);
  // Expiring 1-30d verified: SYN-TR-03 (2027-01-10, +15d), SYN-TR-14 (2027-01-18, +23d) => 2
  assert.equal(report.kpis.expiring30Count, 2);

  // Tasks & Bottlenecks: 12 total -> 2 Done, 10 Open (of which 7 are overdue vs 2026-12-26, 2 On Hold)
  assert.equal(report.kpis.openTasksCount, 10);
  assert.equal(report.kpis.overdueTasksCount, 7);
  assert.equal(report.kpis.onHoldTasksCount, 2);
  assert.ok(report.departmentBottlenecks.length === 4);
  assert.equal(report.departmentBottlenecks[0].department, 'Training');

  // Programmes: 4 programmes -> (2/5=40%, 1/3=33.3%, 3/5=60%, 1/3=33.3%) => avg 41.7%
  assert.equal(report.programmeRows.length, 4);
  assert.equal(report.kpis.programmeAvgCompletionPct, 41.7);

  // Assessments: 10 assessments (6 PASS, 3 FAIL, 1 REMEDIAL_REQUIRED => 60% pass rate; 5 remedial/retake incl SYN-ASM-08 retake=true)
  assert.equal(report.assessmentRows.length, 10);
  assert.equal(report.kpis.assessmentPassRatePct, 60);
  assert.equal(report.remedialRows.length, 5);

  // Resources: all 5 synthetic rooms have dailyAvailableHours -> numeric utilisation
  assert.equal(report.resourceRows.length, 5);
  assert.notEqual(report.kpis.resourceAvgUtilisationPct, null);

  // Evidence Gaps: includes missing evidence (SYN-TR-06, SYN-TR-15, SYN-TR-21), rejected (SYN-EV-10),
  // unverified RECORDED (SYN-EV-04, SYN-EV-06, SYN-EV-15), pending qualStates (SYN-QS-01, SYN-QS-02),
  // and orphaned crew reference (SYN-TR-22) => 10 gaps total
  assert.equal(report.kpis.evidenceGapCount, 10);
  assert.ok(report.evidenceGapRows.some((g) => g.gapType === 'ORPHAN_REFERENCE' && g.referenceId === 'SYN-TR-22'));
});

test('S8 multi-dimensional filtering narrows crew, tasks, programmes, instructors, and assessments consistently', () => {
  const ds = normalizeYFormsSnapshot(syntheticJson);

  const a330Cabin = computeS8Report(ds, { fleet: 'A330', category: 'Cabin' });
  assert.equal(a330Cabin.kpis.totalCrewFiltered, 2); // SYN-C11, SYN-C12
  assert.ok(a330Cabin.crewComplianceRows.every((c) => c.fleet === 'A330' && c.group === 'Cabin'));

  const deptTraining = computeS8Report(ds, { department: 'Training' });
  assert.equal(deptTraining.departmentBottlenecks.length, 1);
  assert.equal(deptTraining.departmentBottlenecks[0].department, 'Training');

  const dateWindow = computeS8Report(ds, { dateFrom: '2026-12-01', dateTo: '2026-12-25' });
  assert.ok(dateWindow.assessmentRows.every((a) => a.date >= '2026-12-01' && a.date <= '2026-12-25'));

  const search = computeS8Report(ds, { searchQuery: 'SYN-3002' });
  assert.equal(search.kpis.totalCrewFiltered, 1);
  assert.equal(search.crewComplianceRows[0].staffId, 'SYN-3002');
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

  // Fictional crew must use realistic full names & ranks (no artificial placeholder surnames)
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
    /\band\b/i, // single primary actionable task, not multi-action list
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

    // Rule A: single primary observable action + subject + secondary deliverables moved to workspace
    assert.match(task.title, approvedVerbs, `${task.id} title must start with observable verb: ${task.title}`);
    assert.ok(task.deliverable && task.deliverable.trim().length > 0, `${task.id} missing workspace deliverable`);
    assert.ok(task.deliverableAr && task.deliverableAr.trim().length > 0, `${task.id} missing workspace deliverableAr`);
    assert.ok(task.subject && task.subject.trim().length > 0, `${task.id} missing subject`);
    assert.ok(task.subjectAr && task.subjectAr.trim().length > 0, `${task.id} missing Arabic subject description`);
    assert.ok(task.title.toLowerCase().includes(task.subject.toLowerCase()), `${task.id} title must include subject "${task.subject}": ${task.title}`);

    // Rules A & D: zero vague words, zero multi-action "and", zero SYN IDs, zero embedded dates/statuses/departments
    for (const pattern of prohibitedPatterns) {
      assert.equal(pattern.test(task.title), false, `${task.id} matched prohibited pattern ${pattern}: ${task.title}`);
    }
    for (const dept of deptNames) {
      assert.equal(task.title.includes(dept), false, `${task.id} must not embed department "${dept}" in title: ${task.title}`);
    }

    // Crew-linked vs departmental deliverable separation
    if (task.crewId) {
      const crew = crewById.get(task.crewId);
      assert.ok(crew, `${task.id} references unknown crewId ${task.crewId}`);
      assert.ok(task.title.includes(`— ${crew.name}`), `${task.id} must append crew rank + full name: ${task.title}`);
    } else {
      assert.equal(task.title.includes('—'), false, `${task.id} departmental task must not name an individual crew suffix: ${task.title}`);
    }

    // Detailed workspace headline combines clean title + separate dueDate without mutating title
    const enHeadline = formatS8TaskWorkspaceHeadline(task, 'en');
    assert.equal(enHeadline, `${task.title} — ${task.dueDate}`);
    const arHeadline = formatS8TaskWorkspaceHeadline(task, 'ar');
    assert.equal(arHeadline, `${task.titleAr} — ${task.dueDate}`);
  }

  // Rule B: localized state labels never expose raw enum keys like ON_HOLD
  for (const loc of ['en', 'ar']) {
    for (const val of Object.values(S8_I18N[loc].taskStates)) {
      assert.equal(/[A-Z0-9]+_[A-Z0-9]+/.test(val), false, `Raw enum exposed in taskStates.${loc}: ${val}`);
    }
  }
  assert.equal(S8_I18N.en.taskStates.ON_HOLD, 'On Hold');
  assert.equal(S8_I18N.ar.taskStates.ON_HOLD, 'معلقة');
});
