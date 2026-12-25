# Y-FORMS Stage S4 — Migration & Compatibility Review

- **Document ID**: `YFORMS-S4-MIG-001`
- **Stage**: S4 — Crew & Training Records (Independent Engineering Support & QA)
- **Status**: `DRAFT — FRAMEWORK-INDEPENDENT / PENDING PRODUCTION CONTRACTS`
- **Compatibility Status**: `Unverified / Pending Upstream Interfaces from Claude`
- **Authority Boundary**:
  - **Claude** = sole production developer and integration authority.
  - **ChatGPT** = technical supervisor and independent acceptance authority.
  - **This Review** = independent preparatory migration and compatibility analysis; **does not modify production code or assume unverified storage internals**.

---

## 1. Executive Summary

Stage S4 touches records that already exist in user browsers, legacy databases, or exports, and may synchronize across devices via Firebase/YCloud. A faulty migration or careless sync policy can **silently destroy or overwrite official training histories, revocations, or evidence links** without triggering a visible crash.

This review analyzes five compatibility tracks:
1. Existing `localStorage` compatibility and browser-storage hazards.
2. Existing database preservation and non-destructive schema evolution.
3. Migration sequencing, idempotency, dry-run diffing, and rollback safety.
4. Firebase / YCloud synchronization risks (offline-first, LWW overwrites, clock skew, split-brain, RBAC drift, external rostering sync).
5. Backward compatibility across old clients, unknown enums, and legacy/new Task Generator coexistence (`S5` `MISSING-16`–`17`).

---

## 2. Explicit Assumptions (`ASM-S4-*`)

All migration assumptions inherit `ASM-S4-001` through `ASM-S4-006` from `S4_CREW_DATA_ARCHITECTURE_REVIEW.md`, plus:

| ID | Assumption | Rationale | Validation Trigger |
| :--- | :--- | :--- | :--- |
| `ASM-S4-007` | Existing deployments may hold unversioned or earlier-version crew/training JSON payloads in `localStorage` (~5 MB per-origin quota). | Required to design defensive local compatibility checks without seeing live keys. | Verify actual keys/sizes in `S4-CONTRACT-02`. |
| `ASM-S4-008` | Production may adopt Firebase/Firestore and/or YCloud synchronization with offline caching or multi-tab/multi-device usage. | Explicitly named in the S4 assignment prompt. | Confirm actual backend & SDK mode in `S4-CONTRACT-02`. |
| `ASM-S4-009` | External rostering/scheduling feeds (e.g., `AVIENT`-style dual-source pattern in `REF-JA` `NEW-15`) may coexist with Y-FORMS records. | Comparative OM-D finding highlighting duplicate-source expiry divergence. | Confirm external integrations in `S4-CONTRACT-08`. |

---

## 3. Track 1 — Existing `localStorage` Compatibility

### 3.1 Common `localStorage` Failure Modes

| Hazard | Failure Pattern | Impact | Required Safeguard |
| :--- | :--- | :--- | :--- |
| **Unversioned Payloads** | Raw array stored directly under a key with no `schemaVersion` envelope. | New code misparses legacy fields or silently overwrites them with empty defaults. | Wrap payloads in `{ schemaVersion, updatedAt, checksum, data }`; detect legacy unversioned shapes explicitly via structural sniffing **read-only** before migrating. |
| **Corrupt / Truncated JSON** | Partial write on tab close/crash or manual edit causes `JSON.parse` throw. | App catches exception and initializes `[]`, **permanently wiping** user data on next save. | **Quarantine, never overwrite**: move unreadable raw string to an immutable quarantine key (`<key>.corrupt.<ts>`), surface a non-destructive recovery notice, and block auto-save overwrites until resolved. |
| **Storage Quota Exhaustion** | Storing evidence attachments/PDFs (base64) or unbounded audit logs inside `localStorage` exceeds ~5 MB. | `QuotaExceededError` silently dropped if `try/catch` ignores it; client appears saved while newest records are lost. | Never store binary evidence inside `localStorage`. Store metadata + remote/IndexedDB references. Surface hard save-failure error immediately; keep pre-write backup. |
| **Cleared / Private Mode / Origin Change** | Browser clearing, incognito, or domain/port change wipes browser-local state. | Total data loss if `localStorage` is sole source of truth. | Explicit warning if running local-only; periodic verified JSON export with checksum. |
| **Multi-Tab Lost Updates** | Tab A and Tab B load snapshot `v1`; Tab A saves record X, then Tab B saves record Y over `v1`. | Record X silently vanishes. | Listen to `storage` events, use optimistic revision counter (`_rev`), reload-and-merge or warn before writing stale state. |
| **Deterministic Legacy ID Mapping** | Re-running a localStorage migrator generates fresh random UUIDs every run. | Duplicate crew/records appear on every reload or retry. | Maintain a persistent `legacyIdMap` (keyed by `(sourceKey, legacyIdOrContentHash)`) so migrating the same legacy payload twice maps deterministically to the same surrogate IDs. |
| **Preserving Unknown / Extra Fields** | Migrator destructures only known fields and drops unrecognized legacy columns (e.g., manual notes, legacy cert numbers). | Irrecoverable silent data loss during cleanup. | Copy unrecognized fields into an explicit `legacyRawExtra` / `unmappedFields` preservation bag during migration. |

### 3.2 Dual-Schema Read Policy

- **Read Path**: Support reading `vLegacy`, `vCurrent`, and `vNext` (tolerant reader: ignore unknown optional fields, never throw on extra keys).
- **Write Path**: Write **only** after explicit version upgrade succeeds **and** a verified pre-migration snapshot copy exists (`<key>.backup.v<old>.<ts>`). Never opportunistically overwrite a `vLegacy` key during a read-only view render.

---

## 4. Track 2 — Existing Database Preservation

### 4.1 Mandatory Preservation Gates (Before Any Write Migration)

1. **Verified Full Snapshot / Export**: Capture a point-in-time snapshot of all crew, assignment, training event, qualification, evidence, approval, task, and audit collections **before** running any migration script.
2. **Pre-Migration Checksums & Counts**: Record per-collection row counts, SHA-256 canonical export checksums, active-vs-archived counts, and foreign-key orphan baseline count.
3. **Additive-First Schema Evolution**: Add new fields/collections as nullable/optional with safe non-destructive defaults. Do **not** rename, change type, narrow enums, or drop legacy columns/collections in the same release that introduces S4.
4. **Dry-Run Diff Report**: Run migration in read-only dry-run mode producing:
   - Records to create / update / skip / quarantine.
   - Ambiguous duplicate identity candidates (**must route to human review, never auto-merge**).
   - Unparseable dates, ambiguous timezone strings, or missing foreign keys.
   - Legacy records lacking evidence or approval metadata (**must import as `legacy_unverified`, never auto-promoted to `verified`/`official_active`**).
5. **Post-Migration Reconciliation**: Re-run count, checksum, and referential-integrity assertions comparing pre- vs. post-migration state. Any unexplained drop in record count or orphaned evidence link is a **hard stop / rollback trigger**.

### 4.2 Legacy Record Quarantine Rules

- Legacy records with invalid dates (e.g., `31/02/2023`, ambiguous `03/04/2024` DD/MM vs. MM/DD), missing `crewId` match, or conflicting duplicate natural keys must be **preserved verbatim** in a `migration_quarantine` bucket with exact `sourceRef` and `reasonCode`, never discarded silently and never coerced to guessed dates (guessing `now()` or `01/01/1970` corrupts compliance expiry!).

---

## 5. Track 3 — Migration Sequencing & Rollback

### 5.1 Recommended Phased Cutover Sequence

```text
Phase 0: Baseline Snapshot & Dry-Run Audit
   └── Verify backups, checksums, legacy schema inventory, and dry-run diff report.
       Gate: Zero silent drops; human sign-off on duplicate/quarantine counts.

Phase 1: Additive Schema Deployment (Backward-Compatible)
   └── Deploy new optional fields/tables + tolerant reader. Old app versions keep working.
       Gate: Smoke test read/write of old records with zero regressions.

Phase 2: Idempotent Backfill (Read-Verified, Shadow Mode)
   └── Run backfill using deterministic legacyIdMap; re-run a second time to prove 0 new writes.
   └── Keep legacy data untouched and read-only as fallback reference.
       Gate: Reconciliation report passes (counts, FK integrity, history preservation).

Phase 3: Controlled Dual-Read Comparison (Canary Cohort)
   └── Enable read comparison on a pilot cohort; log discrepancies between legacy and S4 views.
   └── Avoid naive dual-writes unless backed by transactional outbox or server-side atomic write.
       Gate: Zero unapproved status changes, zero duplicate task triggers (S5 MISSING-16/17).

Phase 4: Write Cutover (Single Source of Truth)
   └── Flip feature flag so S4 is authoritative writer; legacy store becomes read-only archive.
       Gate: Monitoring window clean (conflicts, quota, error rates, approvals).

Phase 5: Legacy Retirement (Deferred & Separate Release)
   └── Only after full audit sign-off and retention compliance review. Never auto-purge in Phase 4.
```

### 5.2 Dual-Write Hazards

Running dual-writes from the **client** (`writeLegacy()` then `writeS4()`) creates split-brain corruption whenever the first succeeds and the second fails (network drop, tab close, quota limit). Prefer **single-authoritative writes** with a server-side/transactional projector, or explicit idempotent outbox retries with reconciliation checks.

### 5.3 Rollback Plan & Non-Rollbackable Side Effects

| Scenario | Rollback Mechanism | Guard Against Data Loss |
| :--- | :--- | :--- |
| Failure during Phase 1–2 (Additive / Backfill) | Disable feature flag; remove/ignore new shadow fields; legacy data untouched. | Verify zero mutations occurred on legacy records. |
| Failure during Phase 3 (Canary Shadow Read) | Flip cohort flag off; retain logs and discrepancy report for debugging. | No production writes occurred to legacy store from shadow comparisons. |
| Failure **after** Phase 4 (Write Cutover active) | **Do NOT blindly restore pre-cutover snapshot** (would wipe post-cutover real training/approval entries!). Pause writes, export delta written since cutover (`updatedAt >= cutoverAt`), reconcile forward-or-back with human approval. | Capture pre-rollback delta export + SHA-256 before restoring anything. |
| Non-rollbackable side effects | External notifications, emailed certificates, regulatory authority exports, or deleted/overwritten files. | Suppress external side effects in dry-run/shadow mode; use append-only file versioning (never overwrite storage object paths). |

---

## 6. Track 4 — Firebase / YCloud Synchronization Risks

| Risk Area | Failure Scenario | Safety Impact | Required Control |
| :--- | :--- | :--- | :--- |
| **Last-Write-Wins (LWW) Silent Overwrite** | Device A (offline) caches crew status `active`; Admin on Device B sets `suspended` or `revoked` (or locks grade on appeal). When Device A reconnects, naive full-document `.set()` restores `active`. | **CRITICAL**: Grounded/suspended crew appears active; appeal grade lock bypassed. | Use **field-level merge or append-only event/state logs** with monotonic `version`/`updatedAtServer`, server-enforced transition rules (never allow client cache to overwrite `revoked`/`suspended`/`gradeLocked` to `active`). |
| **Offline-First Stale Reads** | Scheduler/Task Generator runs against stale local cache missing recent check failure or licence expiry. | Tasks missed or disqualified crew cleared. | Mark cached reads with `syncFreshness`; block official qualification approval and authoritative task generation while offline or stale (`staleDataGuard`). |
| **Clock Skew** | User tablet clock is set days/months ahead or behind; client timestamp drives expiry check or LWW tie-breaker. | Wrong expiry status, invalid ordering of approvals/events, wrong CoI window check. | Authoritative timestamps must come from **server time** (`serverTimestamp()`); store event business dates as explicit ISO date-only (`YYYY-MM-DD`) + timezone context where needed, separate from audit `recordedAt`. |
| **Split-Brain Duplicate Creation** | Two offline clients simultaneously create a record for the same crew/event (e.g., same check or crew onboarding). | Duplicate crew profiles or double-counted qualifications. | Deterministic idempotency keys (`sourceEventKey`, normalized natural uniqueness checked server-side on commit) + conflict queue requiring human resolution. |
| **Partial Batch / Non-Atomic Failure** | Approval transaction writes `qualification.status = 'active'` and fails before writing `auditLog` or updating `evidence.verified`. | Unaudited official qualification or orphaned evidence link. | Wrap coupled mutations in an **atomic transaction / batch write** with server-side validation rules; verify all invariants together. |
| **Listener Echo / Feedback Loops** | Sync adapter echoes a remote update back as a local dirty write, incrementing version counters or firing duplicate Task Generator runs. | Runaway write costs, quota exhaustion, duplicate tasks (`S5` `REQ-05`). | Track write origin (`local` vs. `remote` snapshot metadata / `fromCache` / `hasPendingWrites`) and suppress re-emitting remote updates. |
| **Security Rules & RBAC Drift** | Frontend hides buttons for non-approvers, but Firestore/YCloud security rules allow authenticated clients to write `officialStatus`, `approvedBy`, `gradeLocked`, or delete audit logs. | **CRITICAL**: Privilege escalation, self-approval, audit tampering. | Enforce all approval, CoI, grade-lock, append-only audit, and hard-delete bans **server-side / in security rules**, verified by emulator negative tests (when contracts arrive). |
| **Quota & Fan-Out Spikes** | Live listeners subscribe to entire crew/history/evidence collections on every dashboard mount, or migration writes trigger thousands of cloud functions. | Throttling, billing spike, partial sync stalls. | Paginate/scope queries by `(departmentId, baseId, activeStatus)`, detach listeners on unmount, gate bulk migrations behind batch rate limits and suppressed triggers. |
| **Dual-Source External Rostering Sync (`NEW-15`)** | External rostering system (comparable to `AVIENT` in `REF-JA`) and Y-FORMS both track expiry dates independently and diverge silently. | Conflicting compliance statuses between scheduling and training records. | Declare explicit **system-of-record ownership per field**; ingest external updates into a staging/reconciliation table flagging deltas (`divergenceAlert`), never silently overwriting verified Y-FORMS records. |

---

## 7. Track 5 — Backward Compatibility & S5 Task Generator Interoperability

### 7.1 Client & Enum Evolution

- **Tolerant Reader**: Existing/older UI views must handle new optional fields without crashing and must display an explicit fallback (`"Unknown Status — Upgrade Required"`) for unrecognized enum values instead of silently mapping them to `active` or `complete`!
- **Deprecated Fields**: Never reinterpret an existing field's meaning (e.g., changing `expiresAt` from inclusive end-of-day to exclusive start-of-day). Introduce a new field (e.g., `expiryBasis`, `expiresAtIsoDate`) and keep legacy semantics documented during transition.
- **No Silent Coercion**: Unknown `staffFamily`, `aircraftType`, or `qualificationCode` from an older client or import must remain flagged rather than falling back to `"General"` or `"PIC"`.

### 7.2 Interaction with Stage S5 (New vs. Legacy Task Generators)

Mapping to existing S5 items (without duplicating `S5-TC-*` or `MISSING-*` verbatim):

| S4 Change Risk | Related S5 / OM-D Ref | Compatibility Requirement |
| :--- | :--- | :--- |
| Changing crew/qualification/evidence IDs or schema breaks Task Generator dedup key | `S5` `MISSING-09`, `MISSING-16`, `NEW-08` | Maintain stable canonical surrogate IDs and expose explicit mapping from legacy task `targetId`/`recordId` to S4 `crewId`/`qualificationId`. |
| Dual-running legacy and new generators during S4 migration spawns duplicate tasks | `S5` `REQ-05`, `REQ-08`, `MISSING-17` | Use explicit `generatorSource` tag and `shadow`/`dry-run` mode during migration cutover; forbid both generators from writing live tasks for the same crew scope simultaneously. |
| Migrated legacy records lacking evidence/approval suddenly trigger mass overdue/invalid tasks or auto-closures | `S5` `REQ-07`, `REQ-09`, `MISSING-14`, `MISSING-15`, `NEW-11` | Tag migrated records without verified docs as `legacy_unverified` (distinct from `missing_sla_overdue` and `verified`) so Task Generator routes them to human review rather than corrupting live queues. |
| Changing expiry calculation mode alters due dates across existing open tasks | `S5` `MISSING-12`, `NEW-09` | Pin open tasks to the `requirementRevisionRef` and `expiryCalcMode` snapshot used at generation time; show explicit diff before recalculating due dates. |
| Re-running S4 migration or archive overwrites task history / completed records | `S5` `REQ-09`, `MISSING-18` | Task history references immutable `crewId` and `eventId`/`qualificationId`; deactivating a crew member archives future open tasks via status transition instead of deleting historical task rows. |

---

## 8. Migration Readiness Checklist (For Claude When S4 Cutover Is Planned)

- [ ] Pre-migration verified snapshot + SHA-256 checksums captured and restore-tested.
- [ ] All legacy `localStorage` keys, schema versions, and average/max payload sizes inventoried (`S4-CONTRACT-02`).
- [ ] Corrupt/unreadable JSON quarantine flow tested without auto-overwrite.
- [ ] Deterministic `legacyIdMap` verified across **2 consecutive dry-run executions** (idempotency proof).
- [ ] Unmapped legacy fields preserved in `legacyRawExtra` (zero silent field drops).
- [ ] Ambiguous duplicate identities routed to human review queue (zero silent auto-merges).
- [ ] Firebase/YCloud security rules & LWW conflict protections verified against stale/offline/revoked overwrite scenarios.
- [ ] Legacy vs. new Task Generator coexistence tested in shadow/dry-run mode (`S5` `MISSING-16`/`17`).
- [ ] Post-cutover delta export procedure documented for safe rollback without losing newly entered records.
- [ ] External side effects (notifications, exports) suppressed during migration dry-runs.
