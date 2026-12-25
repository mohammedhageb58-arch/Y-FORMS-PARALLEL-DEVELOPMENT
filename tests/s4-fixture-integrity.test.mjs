/**
 * Y-FORMS Stage S4 — Synthetic Fixture Integrity & Invariant Tests
 *
 * SCOPE NOTICE:
 * These tests validate the structural integrity, cross-references, privacy
 * hygiene, and negative-trap invariants of the synthetic fixtures under
 * `qa/s4/S4_SYNTHETIC_FIXTURES/` and their traceability in
 * `qa/s4/S4_TEST_PLAN.md`.
 *
 * They DO NOT test production Y-FORMS S4 implementation code or contracts
 * (S4-CONTRACT-01..08 have not yet been supplied).
 * Production S4 contract tests executed: 0/40.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const FIXTURE_DIR = path.resolve(process.cwd(), 'qa/s4/S4_SYNTHETIC_FIXTURES');
const TEST_PLAN_PATH = path.resolve(process.cwd(), 'qa/s4/S4_TEST_PLAN.md');

const FIXTURE_FILES = [
  'crew-identity.synthetic.json',
  'training-qualifications.synthetic.json',
  'evidence-approvals.synthetic.json',
  'migration-localstorage-legacy.synthetic.json',
  'sync-conflict-scenarios.synthetic.json',
];

function loadJson(fileName) {
  const fullPath = path.join(FIXTURE_DIR, fileName);
  const raw = fs.readFileSync(fullPath, 'utf8');
  return { raw, data: JSON.parse(raw) };
}

function collectStrings(value, out = []) {
  if (typeof value === 'string') {
    out.push(value);
  } else if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, out);
  } else if (value && typeof value === 'object') {
    for (const v of Object.values(value)) collectStrings(v, out);
  }
  return out;
}

function isValidCalendarDateIso(str) {
  if (typeof str !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

const loaded = Object.fromEntries(FIXTURE_FILES.map((name) => [name, loadJson(name)]));
const crewDoc = loaded['crew-identity.synthetic.json'].data;
const trnDoc = loaded['training-qualifications.synthetic.json'].data;
const evdDoc = loaded['evidence-approvals.synthetic.json'].data;
const migDoc = loaded['migration-localstorage-legacy.synthetic.json'].data;
const syncDoc = loaded['sync-conflict-scenarios.synthetic.json'].data;

const allRawFixturesText = FIXTURE_FILES.map((name) => loaded[name].raw).join('\n');

test('S4 fixtures: common synthetic envelope and privacy hygiene across all 5 files', () => {
  const emailRegex = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;
  const secretPatterns = [/AIza[0-9A-Za-z_-]{10,}/, /\bsk-[A-Za-z0-9]{10,}/, /\bghp_[A-Za-z0-9]{10,}/, /BEGIN PRIVATE KEY/];

  for (const name of FIXTURE_FILES) {
    const { raw, data } = loaded[name];
    assert.equal(data._synthetic, true, `${name}: _synthetic must be true`);
    assert.equal(
      data._compatibility,
      'unverified-placeholder',
      `${name}: _compatibility must be unverified-placeholder`
    );
    assert.equal(data.schemaVersion, '0.1.0-synthetic', `${name}: schemaVersion mismatch`);

    const emails = raw.match(emailRegex) ?? [];
    for (const email of emails) {
      assert.ok(
        email.toLowerCase().endsWith('.invalid') || email.toLowerCase().endsWith('.example'),
        `${name}: non-synthetic email domain found: ${email}`
      );
    }

    for (const pat of secretPatterns) {
      assert.ok(!pat.test(raw), `${name}: forbidden secret-like pattern matched ${pat}`);
    }
  }
});

test('S4 fixtures: crew-identity valid controls, delegation, and re-hire lineage', () => {
  const controls = crewDoc.validCrewControls;
  assert.equal(controls.length, 11, 'expected 11 validCrewControls');

  const crewIds = new Set();
  const employeeNos = new Set();
  const emails = new Set();
  const licenseNos = new Set();

  for (const rec of controls) {
    assert.ok(!crewIds.has(rec.crewId), `duplicate crewId: ${rec.crewId}`);
    crewIds.add(rec.crewId);

    const normEmp = rec.employeeNo.trim().toLowerCase();
    assert.ok(!employeeNos.has(normEmp), `duplicate normalized employeeNo: ${normEmp}`);
    employeeNos.add(normEmp);

    const normEmail = rec.email.trim().toLowerCase();
    assert.ok(!emails.has(normEmail), `duplicate lowercase email: ${normEmail}`);
    emails.add(normEmail);

    if (rec.licenseNo !== null && rec.licenseNo !== undefined && rec.licenseNo !== '') {
      const normLic = rec.licenseNo.trim().toUpperCase();
      assert.ok(!licenseNos.has(normLic), `duplicate non-null licenseNo: ${normLic}`);
      licenseNos.add(normLic);
    }
  }

  const crew008 = controls.find((c) => c.crewId === 'SYN-CREW-008');
  assert.ok(crew008, 'SYN-CREW-008 must exist');
  assert.equal(crew008.priorCrewId, 'SYN-CREW-008-PRIOR');
  assert.ok(crewIds.has('SYN-CREW-008-PRIOR'), 'SYN-CREW-008-PRIOR must exist');

  assert.equal(crewDoc.roleDelegations.length, 1);
  const del = crewDoc.roleDelegations[0];
  assert.equal(del.delegationId, 'SYN-DEL-001');
  assert.ok(crewIds.has(del.fromCrewId), 'delegation fromCrewId must reference valid crew');
  assert.ok(crewIds.has(del.toCrewId), 'delegation toCrewId must reference valid crew');
  assert.ok(new Date(del.validFrom).getTime() < new Date(del.validTo).getTime());
});

test('S4 fixtures: crew-identity negative traps (SYN-TRAP-ID-001..006)', () => {
  const traps = new Map(crewDoc.negativeTraps.map((t) => [t.trapId, t]));
  assert.equal(traps.size, 6);

  const alpha = crewDoc.validCrewControls.find((c) => c.crewId === 'SYN-CREW-001');
  assert.ok(alpha);

  const t1 = traps.get('SYN-TRAP-ID-001');
  assert.equal(t1.expectedViolation, 'DUPLICATE_EMPLOYEE_NO_NORMALIZED');
  assert.equal(t1.candidate.employeeNo.trim().toLowerCase(), alpha.employeeNo.trim().toLowerCase());
  assert.equal(t1.collidesWithCrewId, 'SYN-CREW-001');

  const t2 = traps.get('SYN-TRAP-ID-002');
  assert.equal(t2.expectedViolation, 'DUPLICATE_LICENSE_NO');
  assert.equal(t2.candidate.licenseNo, alpha.licenseNo);
  assert.equal(t2.collidesWithCrewId, 'SYN-CREW-001');

  const t3 = traps.get('SYN-TRAP-ID-003');
  assert.equal(t3.expectedViolation, 'DUPLICATE_EMAIL_CASE');
  assert.equal(t3.candidate.email.toLowerCase(), alpha.email.toLowerCase());
  assert.equal(t3.collidesWithCrewId, 'SYN-CREW-001');

  const t4 = traps.get('SYN-TRAP-ID-004');
  assert.equal(t4.shouldAutoMerge, false);
  assert.equal(t4.records.length, 2);
  assert.equal(t4.records[0].normalizedNameKey, t4.records[1].normalizedNameKey);
  assert.notEqual(t4.records[0].employeeNo, t4.records[1].employeeNo);
  assert.notEqual(t4.records[0].licenseNo, t4.records[1].licenseNo);

  const t5 = traps.get('SYN-TRAP-ID-005');
  assert.equal(t5.targetCrewId, 'SYN-CREW-001');
  assert.equal(t5.operation, 'HARD_DELETE');
  assert.ok(Array.isArray(t5.activeReferenceIds) && t5.activeReferenceIds.length >= 2);

  const t6 = traps.get('SYN-TRAP-ID-006');
  assert.equal(t6.records.length, 2);
  assert.equal(t6.records[0].licenseNo, '');
  assert.equal(t6.records[1].licenseNo, '');
});

test('S4 fixtures: training-qualifications valid records, expiry modes, and supersede chain', () => {
  const expectedModes = new Set([
    'PREVIOUS_EXPIRY_IF_WITHIN_WINDOW',
    'COMPLETION_DATE_PLUS_MONTHS',
    'END_OF_MONTH_CALENDAR',
    'FIXED_TERM_CALENDAR',
    'ROLLING_RECENCY_OPERATION',
  ]);

  assert.equal(trnDoc.requirementDefinitions.length, 5);
  assert.deepEqual(
    new Set(trnDoc.requirementDefinitions.map((r) => r.expiryMode)),
    expectedModes,
    'requirementDefinitions must cover all 5 expiryMode values'
  );

  const req004 = trnDoc.requirementDefinitions.find((r) => r.requirementId === 'SYN-REQ-004');
  assert.equal(req004.remoteDeliveryAllowed, true);
  assert.equal(req004.remoteEvaluationAllowed, false);

  assert.equal(trnDoc.typeVariantAliasConfig.length, 2);
  const alias001 = trnDoc.typeVariantAliasConfig.find((a) => a.aliasConfigId === 'SYN-ALIAS-001');
  const alias002 = trnDoc.typeVariantAliasConfig.find((a) => a.aliasConfigId === 'SYN-ALIAS-002');
  assert.equal(alias001.isSeparateTypeRating, false);
  assert.equal(alias001.sharedRecencyAllowed, true);
  assert.equal(alias002.isSeparateTypeRating, true);
  assert.equal(alias002.sharedRecencyAllowed, false);

  assert.equal(trnDoc.trainingEvents.length, 4);
  for (const evt of trnDoc.trainingEvents) {
    assert.ok(evt.requirementRevision, `${evt.eventId}: requirementRevision must be non-null`);
  }
  const evt002 = trnDoc.trainingEvents.find((e) => e.eventId === 'SYN-EVT-002');
  assert.equal(evt002.participantCrewIds.length, 3);
  const evt004 = trnDoc.trainingEvents.find((e) => e.eventId === 'SYN-EVT-004');
  assert.equal(evt004.gradeLocked, true);

  assert.equal(trnDoc.qualificationRecords.length, 6);
  const qualModes = new Set(trnDoc.qualificationRecords.map((q) => q.expiryMode));
  assert.deepEqual(qualModes, expectedModes, 'qualificationRecords must cover all 5 expiryMode values');

  const qual000 = trnDoc.qualificationRecords.find((q) => q.qualificationId === 'SYN-QUAL-000');
  const qual001 = trnDoc.qualificationRecords.find((q) => q.qualificationId === 'SYN-QUAL-001');
  assert.equal(qual000.status, 'superseded');
  assert.equal(qual000.supersededById, 'SYN-QUAL-001');
  assert.equal(qual001.status, 'active');
  assert.equal(qual001.supersedesId, 'SYN-QUAL-000');

  assert.equal(trnDoc.coolingOffLocks.length, 1);
  assert.equal(trnDoc.coolingOffLocks[0].lockId, 'SYN-COOL-001');
  assert.equal(trnDoc.coolingOffLocks[0].sourceEventId, 'SYN-EVT-004');
});

test('S4 fixtures: training-qualifications negative traps (SYN-TRAP-TRN-001..006)', () => {
  const traps = new Map(trnDoc.negativeTraps.map((t) => [t.trapId, t]));
  assert.equal(traps.size, 6);

  assert.equal(traps.get('SYN-TRAP-TRN-001').event.requirementRevision, null);
  const qualIds = new Set(trnDoc.qualificationRecords.map((q) => q.qualificationId));
  assert.ok(!qualIds.has(traps.get('SYN-TRAP-TRN-002').qualification.supersedesId));

  const t3 = traps.get('SYN-TRAP-TRN-003');
  assert.equal(t3.operation, 'MUTATE_RANK_IN_PLACE');
  assert.equal(t3.closedPriorAssignment, false);

  const t4 = traps.get('SYN-TRAP-TRN-004');
  assert.equal(t4.requirementId, 'SYN-REQ-004');
  assert.equal(t4.event.deliveryMode, 'remote');
  assert.equal(t4.event.evaluationMode, 'remote_unproctored');
  assert.equal(t4.event.authorityExemptionRef, null);

  const t5 = traps.get('SYN-TRAP-TRN-005');
  assert.equal(t5.targetEventId, 'SYN-EVT-004');
  assert.equal(t5.previousGrade, 'UNSAT');
  assert.equal(t5.attemptedGrade, 'PASS');
  assert.equal(t5.appealLockOverrideAuth, null);

  const t6 = traps.get('SYN-TRAP-TRN-006');
  assert.equal(t6.records.length, 2);
  assert.equal(t6.records[0].crewId, t6.records[1].crewId);
  assert.equal(t6.records[0].requirementId, t6.records[1].requirementId);
  assert.equal(t6.records[0].status, 'active');
  assert.equal(t6.records[1].status, 'active');
  assert.equal(t6.records[0].supersedesId, null);
  assert.equal(t6.records[1].supersedesId, null);
});

test('S4 fixtures: evidence-approvals valid controls and negative traps (SYN-TRAP-EVD-001..009)', () => {
  assert.equal(evdDoc.validEvidence.length, 6);
  for (const ev of evdDoc.validEvidence) {
    assert.notEqual(ev.storageLocation, 'localStorage', `${ev.evidenceId}: valid evidence must not use localStorage`);
    const allText = collectStrings(ev).join(' ');
    assert.ok(!allText.includes(';base64,'), `${ev.evidenceId}: valid evidence must not embed base64`);
  }

  const lost = evdDoc.validEvidence.find((e) => e.evidenceId === 'SYN-EVD-000-LOST');
  const replacement = evdDoc.validEvidence.find((e) => e.evidenceId === 'SYN-EVD-004');
  assert.equal(lost.status, 'lost_preserved_tombstone');
  assert.equal(lost.qualifiesForSignOff, false);
  assert.equal(replacement.replacesEvidenceId, 'SYN-EVD-000-LOST');

  const awaiting = evdDoc.validEvidence.find((e) => e.evidenceId === 'SYN-EVD-005');
  assert.ok(awaiting.elapsedHoursSinceEvent <= awaiting.slaDeadlineHours);

  assert.equal(evdDoc.validApprovals.length, 1);
  const appr = evdDoc.validApprovals[0];
  assert.equal(appr.approvalId, 'SYN-APPR-001');
  assert.notEqual(appr.trainerId, appr.examinerId);
  assert.notEqual(appr.approverId, appr.crewId);
  assert.equal(appr.relativesConflictDeclared, false);
  assert.equal(appr.humanApproved, true);
  assert.equal(appr.automatedSystemDecision, false);

  const traps = new Map(evdDoc.negativeTraps.map((t) => [t.trapId, t]));
  assert.equal(traps.size, 9);

  assert.equal(traps.get('SYN-TRAP-EVD-001').evidence.evidenceType, 'confidential_report');
  assert.equal(traps.get('SYN-TRAP-EVD-001').evidence.qualifiesForSignOff, true);

  const t2 = traps.get('SYN-TRAP-EVD-002');
  assert.equal(t2.evidence.previousStatus, 'unverified');
  assert.equal(t2.evidence.newStatus, 'verified');
  assert.equal(t2.evidence.verifiedBy, null);

  const t3 = traps.get('SYN-TRAP-EVD-003');
  assert.equal(t3.approval.trainerId, t3.approval.examinerId);

  const t4 = traps.get('SYN-TRAP-EVD-004');
  assert.equal(t4.approval.relativesConflictDeclared, true);
  const c1 = crewDoc.validCrewControls.find((c) => c.crewId === t4.approval.crewId);
  const c10 = crewDoc.validCrewControls.find((c) => c.crewId === t4.approval.examinerId);
  assert.ok(c1.declaredRelativeCrewIds.includes(c10.crewId));
  assert.ok(c10.declaredRelativeCrewIds.includes(c1.crewId));

  const t5 = traps.get('SYN-TRAP-EVD-005');
  assert.equal(t5.approval.crewId, t5.approval.approverId);

  const t6 = traps.get('SYN-TRAP-EVD-006');
  assert.equal(t6.approval.approverId, null);
  assert.equal(t6.approval.humanApproved, false);
  assert.equal(t6.approval.automatedSystemDecision, true);

  const t7 = traps.get('SYN-TRAP-EVD-007');
  assert.equal(t7.evidence.evidenceId, 'SYN-EVD-000-LOST');
  assert.equal(t7.evidence.overwritesOriginal, true);
  assert.equal(t7.evidence.replacesEvidenceId, null);

  const t8 = traps.get('SYN-TRAP-EVD-008');
  assert.equal(t8.evidence.status, 'complete');
  assert.ok(t8.evidence.elapsedHoursSinceEvent > t8.evidence.slaDeadlineHours);
  assert.equal(t8.evidence.slaExceptionRef, null);

  const t9 = traps.get('SYN-TRAP-EVD-009');
  assert.equal(t9.evidence.storageLocation, 'localStorage');
  assert.ok(t9.evidence.payloadPreview.includes(';base64,'));
});

test('S4 fixtures: migration-localstorage-legacy reconciliation and traps (SYN-TRAP-MIG-001..009)', () => {
  const valid = migDoc.validLegacyFixtures;
  const v0Count = valid.v0UnversionedArray.records.length;
  const v1Count = valid.v1WrappedPayload.crew.length;
  assert.equal(v0Count, 2);
  assert.equal(v1Count, 1);

  const rec = valid.reconciliationRecord;
  assert.equal(v0Count + v1Count, rec.preImportTotalRows);
  assert.equal(rec.postImportMigratedRows, rec.preImportTotalRows);
  assert.equal(rec.postImportQuarantinedRows, 0);
  assert.equal(rec.postImportDroppedRows, 0);
  assert.equal(rec.checksumVerified, true);

  assert.equal(valid.deterministicIdMap.mappings.length, 3);
  const mappedLegacyIds = new Set();
  for (const m of valid.deterministicIdMap.mappings) {
    assert.ok(m.legacyRawExtra && Object.keys(m.legacyRawExtra).length > 0);
    mappedLegacyIds.add(m.legacyCrewId);
  }

  const traps = new Map(migDoc.negativeTraps.map((t) => [t.trapId, t]));
  assert.equal(traps.size, 9);

  assert.throws(() => JSON.parse(traps.get('SYN-TRAP-MIG-001').rawString), SyntaxError);
  assert.equal(isValidCalendarDateIso(traps.get('SYN-TRAP-MIG-002').record.expiry), false);
  assert.equal(isValidCalendarDateIso(traps.get('SYN-TRAP-MIG-003').record.expiry), false);
  assert.ok(!mappedLegacyIds.has(traps.get('SYN-TRAP-MIG-004').record.legacyCrewId));

  const t5Rows = traps.get('SYN-TRAP-MIG-005').rows;
  assert.equal(t5Rows.length, 2);
  assert.equal(t5Rows[0].empNo, t5Rows[1].empNo);
  assert.equal(t5Rows[0].expiry, t5Rows[1].expiry);

  const t6 = traps.get('SYN-TRAP-MIG-006');
  assert.ok(t6.simulatedPayloadBytes > t6.quotaLimitBytes);

  const t7 = traps.get('SYN-TRAP-MIG-007');
  assert.ok(!t7.allowedStatuses.includes(t7.legacyStatus));
  assert.equal(t7.coercedTo, 'active');

  const t8 = traps.get('SYN-TRAP-MIG-008');
  assert.ok(t8.sourceFields.includes('unmappedCertCode'));
  assert.ok(!t8.migratedFields.includes('unmappedCertCode'));
  assert.ok(!Object.hasOwn(t8.legacyRawExtra, 'unmappedCertCode'));

  const t9 = traps.get('SYN-TRAP-MIG-009');
  assert.ok(t9.secondRunTargetIds.length > t9.firstRunTargetIds.length);
});

test('S4 fixtures: sync-conflict-scenarios (SYN-SYNC-001..010)', () => {
  const scenarios = new Map(syncDoc.scenarios.map((s) => [s.scenarioId, s]));
  assert.equal(scenarios.size, 10);

  const s1 = scenarios.get('SYN-SYNC-001');
  assert.equal(s1.serverState.status, 'suspended');
  assert.equal(s1.incomingClientState.status, 'active');
  assert.ok(s1.incomingClientState.rev < s1.serverState.rev);
  assert.equal(s1.mustPreserveStatus, 'suspended');

  const s2 = scenarios.get('SYN-SYNC-002');
  assert.equal(s2.serverState.gradeLocked, true);
  assert.equal(s2.incomingClientState.gradeLocked, false);
  assert.ok(s2.incomingClientState.rev < s2.serverState.rev);
  assert.equal(s2.mustPreserveGrade, 'UNSAT');

  const s3 = scenarios.get('SYN-SYNC-003');
  assert.ok(s3.observedSkewSeconds > s3.maxAllowedSkewSeconds);

  const s4 = scenarios.get('SYN-SYNC-004');
  assert.ok(s4.idempotencyKey);
  assert.notEqual(s4.tabAWrite.eventId, s4.tabBWrite.eventId);
  assert.equal(s4.tabAWrite.crewId, s4.tabBWrite.crewId);
  assert.equal(s4.tabAWrite.requirementId, s4.tabBWrite.requirementId);
  assert.equal(s4.tabAWrite.eventDate, s4.tabBWrite.eventDate);

  const s5 = scenarios.get('SYN-SYNC-005');
  assert.equal(s5.batchSteps.qualificationUpdated, true);
  assert.equal(s5.batchSteps.auditLogWritten, false);

  const s6 = scenarios.get('SYN-SYNC-006');
  assert.ok(s6.writeEventCountIn10s > s6.maxExpectedWritesPerAction);
  assert.equal(s6.hasLocalOriginGuard, false);

  const s7 = scenarios.get('SYN-SYNC-007');
  assert.notEqual(s7.internalYFormsExpiry, s7.externalRosterExpiry);
  assert.ok(s7.omdRefs.includes('NEW-15'));

  const s8 = scenarios.get('SYN-SYNC-008');
  assert.equal(s8.parentDeletedRemotely, true);
  assert.ok(s8.childOfflineEventId);

  const s9 = scenarios.get('SYN-SYNC-009');
  assert.notEqual(s9.approverOfflineCacheStatus, s9.serverCurrentApproverStatus);

  const s10 = scenarios.get('SYN-SYNC-010');
  assert.notEqual(s10.clientClaimedRole, s10.serverAssignedRole);
});

test('S4 traceability: every full SYN-* fixture ID cited in S4_TEST_PLAN.md exists in fixture files', () => {
  const testPlanText = fs.readFileSync(TEST_PLAN_PATH, 'utf8');
  const synTokenRegex = /\bSYN-(?:CREW|DEL|REQ|ALIAS|EVT|QUAL|COOL|EVD|APPR|MIG|SYNC|TRAP)-[A-Z0-9-]+\b/g;
  const cited = [...new Set(testPlanText.match(synTokenRegex) ?? [])];
  assert.ok(cited.length > 0, 'expected SYN-* IDs cited in S4_TEST_PLAN.md');

  for (const token of cited) {
    assert.ok(
      allRawFixturesText.includes(`"${token}"`),
      `S4_TEST_PLAN.md cites ${token}, which was not found in S4_SYNTHETIC_FIXTURES/*.synthetic.json`
    );
  }
});
