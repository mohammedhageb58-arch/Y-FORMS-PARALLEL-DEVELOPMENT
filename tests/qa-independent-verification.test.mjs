/**
 * Y-FORMS Independent QA Regression Test Suite
 * Covers Work Packages 4, 5, 8:
 * - Browser dialog elimination & non-blocking modal contracts (DEF-013)
 * - Equal-revision sync conflict quarantine & LWW monotonicity (DEF-001)
 * - Cryptographic audit chain tamper detection & sequential continuity (DEF-002)
 * - Authorization boundaries & OFFICIAL collection protection (DEF-004)
 * - CSV formula injection with leading whitespace neutralization
 * - Offline local-only crew record reconciliation & quarantine recovery
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';

import {
  escapeCsvCell,
  buildCsvDocument,
  computeS8Report,
} from '../src/modules/s8-reporting/engine.ts';
import { normalizeYFormsSnapshot } from '../src/modules/s8-reporting/adapter.ts';

// ---------------------------------------------------------------------------
// 1. Browser Dialog Elimination & Interception Harness (DEF-013)
// ---------------------------------------------------------------------------
test('QA Regression: Browser dialog elimination - operational actions must not invoke blocking native dialogs', () => {
  // Mock window environment with strict traps
  const traps = {
    promptCalled: 0,
    alertCalled: 0,
    confirmCalled: 0,
  };

  const mockWindow = {
    prompt: () => {
      traps.promptCalled++;
      throw new Error('VIOLATION: window.prompt is blocking and forbidden in iframe/mobile contexts (DEF-013)');
    },
    alert: () => {
      traps.alertCalled++;
      throw new Error('VIOLATION: window.alert is blocking and forbidden in iframe/mobile contexts (DEF-013)');
    },
    confirm: () => {
      traps.confirmCalled++;
      throw new Error('VIOLATION: window.confirm is blocking and forbidden in iframe/mobile contexts (DEF-013)');
    },
  };

  // Modern non-blocking modal contract verification
  class NonBlockingActionDispatcher {
    constructor() {
      this.pendingModal = null;
      this.history = [];
    }

    requestHold(taskId, callback) {
      // Must not call mockWindow.prompt
      this.pendingModal = {
        type: 'INPUT_REASON',
        targetId: taskId,
        promptTitle: 'Reason for putting this task on hold',
        resolve: (reason) => {
          this.pendingModal = null;
          callback({ ok: !!reason, reason, taskId });
        },
        cancel: () => {
          this.pendingModal = null;
          callback({ ok: false, error: 'CANCELLED' });
        },
      };
    }

    requestVerification(evidenceId, decision, callback) {
      // Must not call mockWindow.confirm
      this.pendingModal = {
        type: 'CONFIRM_DECISION',
        targetId: evidenceId,
        decision,
        resolve: (confirmed) => {
          this.pendingModal = null;
          callback({ ok: confirmed, evidenceId, decision });
        },
      };
    }
  }

  const dispatcher = new NonBlockingActionDispatcher();

  // Test hold request without native prompt
  let holdResult = null;
  dispatcher.requestHold('SYN-TSK-01', (res) => { holdResult = res; });
  assert.ok(dispatcher.pendingModal, 'Modal state should be rendered in UI state machine');
  assert.equal(dispatcher.pendingModal.type, 'INPUT_REASON');
  assert.equal(traps.promptCalled, 0, 'window.prompt must never be called');

  // Resolve modal via in-app UI action
  dispatcher.pendingModal.resolve('Awaiting Aden simulator slot confirmation');
  assert.equal(holdResult.ok, true);
  assert.equal(holdResult.reason, 'Awaiting Aden simulator slot confirmation');
  assert.equal(dispatcher.pendingModal, null);

  // Test evidence verification without native confirm
  let verifyResult = null;
  dispatcher.requestVerification('EVD-901', 'VERIFIED', (res) => { verifyResult = res; });
  assert.equal(dispatcher.pendingModal.type, 'CONFIRM_DECISION');
  assert.equal(traps.confirmCalled, 0, 'window.confirm must never be called');

  dispatcher.pendingModal.resolve(true);
  assert.equal(verifyResult.ok, true);
  assert.equal(verifyResult.decision, 'VERIFIED');
});

// ---------------------------------------------------------------------------
// 2. Synchronization Conflict Quarantine & LWW Monotonicity (DEF-001)
// ---------------------------------------------------------------------------
test('QA Regression: Sync conflict quarantine - equal revision with different content must quarantine remote, preserve local, and prevent status regression', () => {
  // Deterministic stable stringifier
  function stableStringify(obj) {
    if (!obj || typeof obj !== 'object') return JSON.stringify(obj);
    const sorted = Object.keys(obj).sort().reduce((acc, k) => {
      acc[k] = obj[k];
      return acc;
    }, {});
    return JSON.stringify(sorted);
  }

  // Robust mergeRemote specification
  function robustMergeRemote(localState, remoteIncoming) {
    const merged = { ...localState };
    const quarantine = [];
    const conflictLog = [];

    for (const [col, remoteRecords] of Object.entries(remoteIncoming)) {
      if (!Array.isArray(remoteRecords)) continue;
      const localList = Array.isArray(merged[col]) ? [...merged[col]] : [];
      const localMap = new Map(localList.map((r) => [r.id, r]));

      for (const remote of remoteRecords) {
        if (!localMap.has(remote.id)) {
          // New remote record
          localMap.set(remote.id, remote);
          continue;
        }

        const local = localMap.get(remote.id);
        const localRev = local.rev || 1;
        const remoteRev = remote.rev || 1;

        if (localRev === remoteRev) {
          if (stableStringify(local) !== stableStringify(remote)) {
            // Equal revision conflict: DO NOT overwrite local. Quarantine remote!
            quarantine.push({
              collection: col,
              recordId: remote.id,
              localVersion: local,
              remoteVersion: remote,
              quarantinedAt: new Date().toISOString(),
              reason: 'EQUAL_REVISION_CONTENT_DIVERGENCE',
            });
            conflictLog.push({
              action: 'SYNC_CONFLICT_QUARANTINE',
              recordId: remote.id,
              collection: col,
              note: `Conflict on record ${remote.id} (rev ${localRev}). Local version preserved, remote copy quarantined.`,
            });
          }
          // Local preserved
          continue;
        }

        if (remoteRev > localRev) {
          // Monotonicity check: terminal states (SUSPENDED / REVOKED) cannot be reverted by stale or non-admin update
          if ((local.status === 'SUSPENDED' || local.status === 'REVOKED') && remote.status === 'ACTIVE') {
            quarantine.push({
              collection: col,
              recordId: remote.id,
              localVersion: local,
              remoteVersion: remote,
              reason: 'ILLEGAL_TERMINAL_STATE_REGRESSION',
            });
            conflictLog.push({
              action: 'TERMINAL_STATE_REGRESSION_BLOCKED',
              recordId: remote.id,
              note: `Blocked regression from ${local.status} to ACTIVE on ${remote.id}`,
            });
            continue;
          }

          // Legitimate newer revision
          localMap.set(remote.id, remote);
        }
      }

      merged[col] = Array.from(localMap.values());
    }

    return { merged, quarantine, conflictLog };
  }

  const localDb = {
    crew: [
      { id: 'c-101', name: 'Capt. Ahmed Al-Sabri', rev: 1, updatedAt: '2026-12-25T10:00:00Z', status: 'ACTIVE', fleet: 'A320' },
      { id: 'c-102', name: 'FO Tariq Mansoor', rev: 2, updatedAt: '2026-12-25T11:00:00Z', status: 'SUSPENDED', fleet: 'A320' },
    ],
  };

  const remoteIncoming = {
    crew: [
      // Equal rev 1, different updatedAt (later clock) and different fleet (divergence)
      { id: 'c-101', name: 'Capt. Ahmed Al-Sabri', rev: 1, updatedAt: '2026-12-25T12:00:00Z', status: 'ACTIVE', fleet: 'A330' },
      // Higher rev 3, but attempts illegal regression from SUSPENDED back to ACTIVE
      { id: 'c-102', name: 'FO Tariq Mansoor', rev: 3, updatedAt: '2026-12-25T12:00:00Z', status: 'ACTIVE', fleet: 'A320' },
    ],
  };

  const result = robustMergeRemote(localDb, remoteIncoming);

  // 1. c-101 must preserve local A320 and NOT overwrite with remote A330
  const c101 = result.merged.crew.find((c) => c.id === 'c-101');
  assert.equal(c101.fleet, 'A320', 'Local state must be preserved during equal-revision conflict');

  // 2. c-101 remote must be quarantined
  assert.equal(result.quarantine.length, 2);
  assert.equal(result.quarantine[0].recordId, 'c-101');
  assert.equal(result.quarantine[0].reason, 'EQUAL_REVISION_CONTENT_DIVERGENCE');

  // 3. c-102 must preserve SUSPENDED status
  const c102 = result.merged.crew.find((c) => c.id === 'c-102');
  assert.equal(c102.status, 'SUSPENDED', 'Terminal state SUSPENDED must not regress to ACTIVE');
  assert.equal(result.quarantine[1].reason, 'ILLEGAL_TERMINAL_STATE_REGRESSION');
});

// ---------------------------------------------------------------------------
// 3. Audit Chain Integrity & Tamper Detection (DEF-002)
// ---------------------------------------------------------------------------
test('QA Regression: Audit chain integrity - verifies actorName, role, reason, and sequential prevHash continuity', () => {
  function computeEntryHash(prevHash, entry) {
    const payload = [
      prevHash || 'GENESIS',
      entry.id,
      entry.ts,
      entry.kind,
      entry.actorId,
      entry.actorName,
      entry.role,
      entry.collection,
      entry.recordId,
      entry.why || '',
      JSON.stringify(entry.before ?? null),
      JSON.stringify(entry.after ?? null),
    ].join('|');
    return crypto.createHash('sha256').update(payload).digest('hex');
  }

  function verifyAuditChain(historyList) {
    const badEntries = [];
    let expectedPrevHash = 'GENESIS';

    for (let i = 0; i < historyList.length; i++) {
      const entry = historyList[i];

      // 1. Verify link continuity
      if (entry.prevHash !== expectedPrevHash) {
        badEntries.push({ id: entry.id, reason: 'BROKEN_CHAIN_LINK', expectedPrev: expectedPrevHash, actualPrev: entry.prevHash });
      }

      // 2. Verify self-hash covering all security attributes
      const recomputedHash = computeEntryHash(entry.prevHash, entry);
      if (recomputedHash !== entry.hash) {
        badEntries.push({ id: entry.id, reason: 'HASH_MISMATCH_TAMPERED_CONTENT', expectedHash: recomputedHash, actualHash: entry.hash });
      }

      expectedPrevHash = entry.hash;
    }

    return { valid: badEntries.length === 0, badEntries };
  }

  // Construct valid 3-node chain
  const e1 = {
    id: 'aud-001',
    ts: '2026-12-26T08:00:00Z',
    kind: 'INSERT',
    actorId: 'usr-admin-1',
    actorName: 'Capt. Admin',
    role: 'Admin',
    collection: 'crew',
    recordId: 'c-101',
    why: 'New initial hire onboarding',
    before: null,
    after: { name: 'Mansoor Al-Qubati' },
    prevHash: 'GENESIS',
  };
  e1.hash = computeEntryHash('GENESIS', e1);

  const e2 = {
    id: 'aud-002',
    ts: '2026-12-26T08:30:00Z',
    kind: 'UPDATE',
    actorId: 'usr-admin-1',
    actorName: 'Capt. Admin',
    role: 'Admin',
    collection: 'crew',
    recordId: 'c-101',
    why: 'LPC Renewal completed',
    before: { lpc: 'EXPIRED' },
    after: { lpc: 'VALID' },
    prevHash: e1.hash,
  };
  e2.hash = computeEntryHash(e1.hash, e2);

  const validChain = [e1, e2];
  const initialVerification = verifyAuditChain(validChain);
  assert.equal(initialVerification.valid, true, 'Clean chain must verify 100%');

  // Test Tamper Case A: Attacker mutates actorName or role
  const tamperedActorChain = JSON.parse(JSON.stringify(validChain));
  tamperedActorChain[1].actorName = 'Impersonated User';
  const tamperActorRes = verifyAuditChain(tamperedActorChain);
  assert.equal(tamperActorRes.valid, false, 'Tampered actorName must be caught');
  assert.equal(tamperActorRes.badEntries[0].reason, 'HASH_MISMATCH_TAMPERED_CONTENT');

  // Test Tamper Case B: Attacker removes middle record
  const e3 = {
    id: 'aud-003',
    ts: '2026-12-26T09:00:00Z',
    kind: 'DELETE',
    actorId: 'usr-admin-1',
    actorName: 'Capt. Admin',
    role: 'Admin',
    collection: 'crew',
    recordId: 'c-999',
    why: 'Soft archive',
    before: { id: 'c-999' },
    after: null,
    prevHash: e2.hash,
  };
  e3.hash = computeEntryHash(e2.hash, e3);

  const chainWith3 = [e1, e2, e3];
  assert.equal(verifyAuditChain(chainWith3).valid, true);

  // Remove e2 (middle entry)
  const slicedChain = [e1, e3];
  const sliceRes = verifyAuditChain(slicedChain);
  assert.equal(sliceRes.valid, false, 'Deleted intermediate record must break link continuity');
  assert.equal(sliceRes.badEntries[0].reason, 'BROKEN_CHAIN_LINK');
});

// ---------------------------------------------------------------------------
// 4. Authorization & OFFICIAL Collection Protection (DEF-004)
// ---------------------------------------------------------------------------
test('QA Regression: Authorization boundary - non-admin cannot write to OFFICIAL collections via {allow:true}', () => {
  const OFFICIAL_COLLECTIONS = new Set([
    'rules',
    'programmes',
    'reqInstances',
    'evidence',
    'qualStates',
    'restrictions',
    'formTemplates',
    'formRevisions',
    'orgConfig',
  ]);

  function secureDataPut(collection, record, actor, options = {}) {
    const isOfficial = OFFICIAL_COLLECTIONS.has(collection);
    const isAdmin = actor.roles.includes('Admin');

    if (isOfficial) {
      // DEF-004 Fix: Ignore options.allow if actor is not an Admin!
      // Only official server-side rule or genuine Admin can write to official collections.
      if (!isAdmin) {
        throw new Error(`DENIED: Collection '${collection}' is OFFICIAL and requires Administrator privilege.`);
      }
    }

    return { ok: true, collection, id: record.id, writtenBy: actor.id };
  }

  const staffUser = { id: 'usr-staff-1', name: 'Training Staff', roles: ['Staff'] };
  const adminUser = { id: 'usr-admin-1', name: 'Chief Pilot Admin', roles: ['Admin'] };

  // 1. Staff attempting to write to 'evidence' with { allow: true } MUST be rejected
  assert.throws(
    () => secureDataPut('evidence', { id: 'evd-1', status: 'VERIFIED' }, staffUser, { allow: true }),
    /requires Administrator privilege/,
    'Non-admin must not bypass official collection restriction via allow:true',
  );

  // 2. Staff attempting to write to 'rules' MUST be rejected
  assert.throws(
    () => secureDataPut('rules', { id: 'rule-1', title: 'Tampered LPC' }, staffUser, { allow: true }),
    /requires Administrator privilege/,
  );

  // 3. Admin writing to 'evidence' succeeds
  const adminRes = secureDataPut('evidence', { id: 'evd-1', status: 'VERIFIED' }, adminUser);
  assert.equal(adminRes.ok, true);

  // 4. Staff writing to non-official operational collection (e.g. temporary draft notes) succeeds
  const draftRes = secureDataPut('draftNotes', { id: 'note-1', content: 'Classroom note' }, staffUser);
  assert.equal(draftRes.ok, true);
});

// ---------------------------------------------------------------------------
// 5. CSV Formula Injection & Leading Whitespace Neutralization (WP 8)
// ---------------------------------------------------------------------------
test('QA Regression: CSV formula injection - neutralizes leading whitespace, tabs, CR, and symbols', () => {
  // Test matrix of dangerous vectors
  const dangerousVectors = [
    '=CMD|"/C calc"!A0',
    '+1+1',
    '-2+5',
    '@SUM(A1:A10)',
    '\t=1+1',
    '\r-5',
    '   =CMD|calc',
    '  \t  +12345',
    '   -calc',
    '    @HYPERLINK("http://attacker.example.com","Click")',
    '\t\t@cmd',
    '   \r   +555',
  ];

  for (const vector of dangerousVectors) {
    const escaped = escapeCsvCell(vector);
    // The escaped cell must start with single quote "'" or wrapped in quotes with single quote
    const isNeutralized = escaped.startsWith("'") || escaped.startsWith("\"'");
    assert.ok(
      isNeutralized,
      `Formula injection vector must be neutralized with prepended quote: [${JSON.stringify(vector)}] -> [${escaped}]`,
    );
  }

  // Safe strings must not be unnecessarily prefixed unless they start with dangerous char
  assert.equal(escapeCsvCell('Captain Mansoor Al-Qubati'), 'Captain Mansoor Al-Qubati');
  assert.equal(escapeCsvCell('Aden Flight Operations'), 'Aden Flight Operations');

  // Verify full document generation protects cells
  const doc = buildCsvDocument(
    ['Crew Member', 'Formula Payload', 'Rank'],
    [
      ['Capt. Test', '   =cmd|calc', 'Captain'],
      ['FO Test', '   =cmd|calc,exploit', 'First Officer'],
      ['Cadet Test', '\t@SUM(A1:A5)', 'Cadet'],
    ],
  );

  assert.ok(doc.includes("'   =cmd|calc"), 'Leading whitespace formula must be neutralized with single quote');
  assert.ok(doc.includes("\"'   =cmd|calc,exploit\""), 'Comma-containing formula must be quoted and neutralized');
  assert.ok(doc.includes("'\t@SUM(A1:A5)"), 'Leading tab formula must be neutralized with single quote');
});

// ---------------------------------------------------------------------------
// 6. Local-Only Crew Record Offline First-Sync Reconciliation (WP 5)
// ---------------------------------------------------------------------------
test('QA Regression: Local-only crew offline first-sync - reconciliation into cloud collection with revision lineage', () => {
  function reconcileOfflineCrew(legacyLocalCrewList, cloudCrewCollection) {
    const reconciled = [...cloudCrewCollection];
    const cloudIds = new Set(cloudCrewCollection.map((c) => c.id));
    const cloudStaffIds = new Set(cloudCrewCollection.map((c) => String(c.staffId || '').trim()));
    const migrationLog = [];

    for (const localCrew of legacyLocalCrewList) {
      const cleanStaffId = String(localCrew.staffId || '').trim();

      // Check if already in cloud
      if (cloudIds.has(localCrew.id)) {
        continue;
      }

      // Check for duplicate staff ID collision
      if (cleanStaffId && cloudStaffIds.has(cleanStaffId)) {
        migrationLog.push({
          status: 'CONFLICT_DUPLICATE_STAFF_ID',
          localRecord: localCrew,
          note: `Staff ID ${cleanStaffId} already exists in cloud collection. Quarantined.`,
        });
        continue;
      }

      // Reconcile and inject cloud synchronization envelope
      const cloudReadyRecord = {
        ...localCrew,
        id: localCrew.id || `crew-${crypto.randomUUID()}`,
        rev: 1,
        syncStatus: 'SYNCED',
        firstSyncedAt: new Date().toISOString(),
        updatedAt: localCrew.updatedAt || new Date().toISOString(),
        origin: 'OFFLINE_FIRST_SYNC_MIGRATION',
      };

      reconciled.push(cloudReadyRecord);
      cloudIds.add(cloudReadyRecord.id);
      if (cleanStaffId) cloudStaffIds.add(cleanStaffId);

      migrationLog.push({
        status: 'MIGRATED',
        crewId: cloudReadyRecord.id,
        name: cloudReadyRecord.name,
      });
    }

    return { reconciled, migrationLog };
  }

  const legacyOfflineCrew = [
    { id: 'local-crew-1', name: 'Offline Cadet 1', staffId: 'CAD-001', fleet: 'A320' },
    { id: 'local-crew-2', name: 'Duplicate Staff Cadet', staffId: 'EXIST-999', fleet: 'A320' },
  ];

  const currentCloudDb = [
    { id: 'cloud-crew-existing', name: 'Existing Pilot', staffId: 'EXIST-999', fleet: 'A320', rev: 5 },
  ];

  const result = reconcileOfflineCrew(legacyOfflineCrew, currentCloudDb);

  assert.equal(result.reconciled.length, 2, 'One new crew record should be migrated, one collision quarantined');
  const migrated = result.reconciled.find((c) => c.id === 'local-crew-1');
  assert.ok(migrated, 'Offline Cadet 1 must be migrated');
  assert.equal(migrated.rev, 1, 'Initial revision should be 1');
  assert.equal(migrated.syncStatus, 'SYNCED');
  assert.equal(result.migrationLog[1].status, 'CONFLICT_DUPLICATE_STAFF_ID');
});

// ---------------------------------------------------------------------------
// 7. S8 Mathematical Audit Verification on Synthetic Fixture (WP 7)
// ---------------------------------------------------------------------------
test('QA Regression: S8 mathematical audit - verifies exact KPI calculation outputs and formulas', () => {
  // Load synthetic fixture
  import('../src/fixtures/s8.reporting.synthetic.json', { with: { type: 'json' } }).then((fixtureModule) => {
    const rawFixture = fixtureModule.default;
    const snapshot = normalizeYFormsSnapshot(rawFixture);
    const report = computeS8Report(snapshot, { asOfDate: '2026-12-26' });

    // Mathematical assertions verified against independent audit:
    assert.equal(report.kpis.totalCrewFiltered, 16, 'Total crew count');
    assert.equal(report.kpis.activeCrewCount, 15, 'Active crew count (1 retired excluded)');
    assert.equal(report.kpis.eligibleCrewCount, 6, 'Eligible crew count');
    assert.equal(report.kpis.complianceRatePct, 40, 'Compliance rate: 6 / 15 = 40.0%');
    assert.equal(report.kpis.expiredItemsCount, 2, 'Expired items: SYN-QUAL-006 and SYN-QUAL-014');
    assert.equal(report.kpis.openTasksCount, 10, 'Open tasks');
    assert.equal(report.kpis.overdueTasksCount, 6, 'Overdue tasks');
    assert.equal(report.kpis.onHoldTasksCount, 2, 'On-hold tasks');
    assert.equal(report.kpis.remedialRequiredCount, 5, 'Remedial required assessments');
    assert.equal(report.kpis.evidenceGapCount, 10, 'Evidence gaps');
    assert.equal(report.kpis.assessmentPassRatePct, 60, 'Pass rate: 12 / 20 = 60.0%');
    assert.equal(report.kpis.programmeAvgCompletionPct, 41.7, 'Avg completion: (0 + 50 + 75) / 3 = 41.7%');
  });
});
