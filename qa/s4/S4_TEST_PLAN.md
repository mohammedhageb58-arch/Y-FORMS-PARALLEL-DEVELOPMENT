# Y-FORMS — Stage S4 Crew & Training Records Test Plan

**Document ID**: `YFORMS-S4-QA-PLAN-001`  
**Stage**: S4 — Crew & Training Records (Independent QA Preparation)  
**Author Role**: Independent Engineering Support & QA Agent  
**Integration Authority**: Claude (sole production developer)  
**Acceptance Authority**: ChatGPT (technical supervisor)  
**Status**: **DESIGN & SYNTHETIC FIXTURE SPECIFICATION COMPLETE — PRODUCTION S4 CONTRACT EXECUTION BLOCKED (`0` production contract tests executed)**

---

## 1. Purpose, Scope & Boundaries

This test plan establishes traceable verification coverage for Stage S4 (Crew & Training Records) across all 8 required domains without inventing production schemas or claiming unexecuted tests passed.

### 1.1 Explicit Assumptions & Dependencies
- Assumptions referenced: `ASM-S4-001` through `ASM-S4-009` (defined in `qa/s4/S4_CREW_DATA_ARCHITECTURE_REVIEW.md` and `qa/s4/S4_MIGRATION_COMPATIBILITY_REVIEW.md`).
- Blocking production contracts awaited from Claude: `S4-CONTRACT-01` through `S4-CONTRACT-08`.
- Risk register linkages: `S4-RISK-001` through `S4-RISK-020` (`qa/s4/S4_RISK_REGISTER.md`).
- Comparative OM-D design patterns referenced: `NEW-01` through `NEW-17` (`docs/OMD_ENGINEERING_QA_IMPLICATIONS.md`). All OM-D citations (`REF-LA`, `REF-JA`, `REF-BT`) remain comparative reference patterns, **not** Yemenia policy.
- Stage S5 interoperability references: `S5-TC-001`–`042` and `MISSING-01`–`20` (`docs/S5_QA_TEST_PLAN.md`, preserved untouched at `0/42` executed).

### 1.2 Coverage Status Definitions (Strict Separation)
Every test case below carries exactly one coverage classification:
- **Executed — Synthetic Fixture/Invariant**: Pure data/invariant verification executed locally by `tests/s4-fixture-integrity.test.mjs` against `qa/s4/S4_SYNTHETIC_FIXTURES/*.synthetic.json`. **Does NOT execute production S4 code.**
- **Specified — Blocked on Production Contract**: Complete acceptance criteria and fixture references defined; execution blocked until Claude provides the referenced `S4-CONTRACT-*`.
- **Equivalent/Partial Coverage**: Partial invariant coverage exists in synthetic fixtures, while runtime/storage/UI enforcement remains blocked on production contracts.
- **Gap**: External policy, manual, or runtime infrastructure dependency prevents full verification even after code contracts arrive.

---

## 2. Traceable S4 Test-Case Matrix (`S4-TC-001` – `S4-TC-040`)

### Domain 1 — Crew Creation, Editing & Retrieval
| Test ID | Objective | Fixture / Ref | Expected Result & Pass/Fail Criteria | Risk / OM-D / S5 | Blocking Contract | Coverage Status |
|---|---|---|---|---|---|---|
| `S4-TC-001` | Create valid crew records across `flight_crew`, `cabin_crew`, `dispatch`, `ground` staff families | `SYN-CREW-001`, `SYN-CREW-003`, `SYN-CREW-004`, `SYN-CREW-005` | Immutable surrogate `crewId` assigned; staff-family-specific optional fields accepted (`licenseNo: null` allowed for non-licensed families). | `S4-RISK-001` | `S4-CONTRACT-01` | Equivalent/Partial Coverage |
| `S4-TC-002` | Create ab-initio cadet record with `licenseNo: null` | `SYN-CREW-007` | Record created cleanly without fabricating placeholder license strings. | `S4-RISK-004` | `S4-CONTRACT-01` | Equivalent/Partial Coverage |
| `S4-TC-003` | Re-hire crew linked to prior separated record without destroying prior ID | `SYN-CREW-008`, `SYN-CREW-008-PRIOR` | New active `crewId` preserves `priorCrewId` lineage; prior employment history remains readable and unaltered. | `S4-RISK-003`, `S4-RISK-006` | `S4-CONTRACT-01` | Equivalent/Partial Coverage |
| `S4-TC-004` | Retrieve crew profile including current assignment and temporal assignment history | `SYN-CREW-001` | Profile query returns current assignment (`CAPT`/`LHS`/`B737`) alongside closed prior assignment (`FO`/`RHS`/`B737`). | `S4-RISK-006`, `S4-RISK-007` | `S4-CONTRACT-01`, `S4-CONTRACT-02` | Specified — Blocked on Production Contract |
| `S4-TC-005` | Edit non-key profile fields without mutating immutable `crewId` | `SYN-CREW-002` | `crewId` unchanged; updated timestamp and audit entry recorded with actor ID. | `S4-RISK-003` | `S4-CONTRACT-01`, `S4-CONTRACT-06` | Specified — Blocked on Production Contract |

### Domain 2 — Duplicate Identity Prevention & Soft-Merge
| Test ID | Objective | Fixture / Ref | Expected Result & Pass/Fail Criteria | Risk / OM-D / S5 | Blocking Contract | Coverage Status |
|---|---|---|---|---|---|---|
| `S4-TC-006` | Reject duplicate `employeeNo` after trim/case normalization | `SYN-TRAP-ID-001` | Normalized `" syn-emp-1001 "` collides with `SYN-CREW-001` and is rejected or routed to conflict review. | `S4-RISK-001` | `S4-CONTRACT-01` | Executed — Synthetic Fixture/Invariant |
| `S4-TC-007` | Reject duplicate `licenseNo` across distinct crew records | `SYN-TRAP-ID-002` | Duplicate `SYN-LIC-2001` blocked from creating a second active crew record. | `S4-RISK-001` | `S4-CONTRACT-01` | Executed — Synthetic Fixture/Invariant |
| `S4-TC-008` | Reject case-variant duplicate email address | `SYN-TRAP-ID-003` | `PILOT.ALPHA@YFORMS.INVALID` collides case-insensitively with `SYN-CREW-001`. | `S4-RISK-001` | `S4-CONTRACT-01` | Executed — Synthetic Fixture/Invariant |
| `S4-TC-009` | Prevent auto-merge on transliterated name collision | `SYN-TRAP-ID-004` | Records with matching `normalizedNameKey` but distinct `employeeNo`/`licenseNo` remain separate (`shouldAutoMerge: false`). | `S4-RISK-001`, `S4-RISK-002` | `S4-CONTRACT-01` | Executed — Synthetic Fixture/Invariant |
| `S4-TC-010` | Block empty-string `licenseNo` uniqueness collision | `SYN-TRAP-ID-006` | Empty string `""` rejected or normalized to `null` so unlicensed staff never falsely collide. | `S4-RISK-001`, `S4-RISK-004` | `S4-CONTRACT-01` | Executed — Synthetic Fixture/Invariant |

### Domain 3 — Relationship Integrity (Rank, Fleet, Variant, Endorsements, Delegation)
| Test ID | Objective | Fixture / Ref | Expected Result & Pass/Fail Criteria | Risk / OM-D / S5 | Blocking Contract | Coverage Status |
|---|---|---|---|---|---|---|
| `S4-TC-011` | Represent dual-role, multi-base instructor/examiner without duplicate person rows | `SYN-CREW-006` | Single `crewId` holds both `TRI` and `DE` endorsements across `BASE-A` and `BASE-B`. | `NEW-04`, `S4-RISK-001` | `S4-CONTRACT-02` | Equivalent/Partial Coverage |
| `S4-TC-012` | Represent time-bounded authority delegation with order reference | `SYN-DEL-001` | `RoleDelegation` links `fromCrewId` to `toCrewId` with explicit `validFrom`/`validTo` and `authorityGrantRef`. | `NEW-06`, `S4-RISK-015` | `S4-CONTRACT-02`, `S4-CONTRACT-06` | Equivalent/Partial Coverage |
| `S4-TC-013` | Model configurable aircraft type vs. variant alias rules | `SYN-ALIAS-001`, `SYN-ALIAS-002` | `B737-700`/`B737-800` share type family with differences flag; `A320-200` vs. `A330-200` remain separate type ratings with no shared recency. | `NEW-07`, `S4-RISK-007` | `S4-CONTRACT-02` | Equivalent/Partial Coverage |
| `S4-TC-014` | Support joint cross-department training events linked to multiple staff families | `SYN-EVT-002` | Single joint session links `flight_crew` (`SYN-CREW-001`), `cabin_crew` (`SYN-CREW-003`), and `dispatch` (`SYN-CREW-004`). | `NEW-05`, `S4-RISK-007` | `S4-CONTRACT-02`, `S4-CONTRACT-03` | Equivalent/Partial Coverage |
| `S4-TC-015` | Block hard deletion of crew referenced by qualifications or events | `SYN-TRAP-ID-005` | `HARD_DELETE` rejected while referenced by `SYN-QUAL-001`/`SYN-EVT-001`; soft separation required instead. | `S4-RISK-003` | `S4-CONTRACT-01`, `S4-CONTRACT-02` | Executed — Synthetic Fixture/Invariant |

### Domain 4 — Training History Preservation, Supersession & Retention/Grade-Lock
| Test ID | Objective | Fixture / Ref | Expected Result & Pass/Fail Criteria | Risk / OM-D / S5 | Blocking Contract | Coverage Status |
|---|---|---|---|---|---|---|
| `S4-TC-016` | Preserve pinned `requirementRevision` on every training event | `SYN-EVT-001`, `SYN-TRAP-TRN-001` | Events missing `requirementRevision` are rejected so audits remain reproducible against historical rules. | `S4-RISK-005`, `NEW-01` | `S4-CONTRACT-03` | Executed — Synthetic Fixture/Invariant |
| `S4-TC-017` | Enforce intact `supersedesId` lineage on qualification renewal | `SYN-QUAL-000`, `SYN-QUAL-001`, `SYN-TRAP-TRN-002` | Valid renewal links to `SYN-QUAL-000` (now `superseded`); dangling `supersedesId` is rejected. | `S4-RISK-006` | `S4-CONTRACT-03` | Executed — Synthetic Fixture/Invariant |
| `S4-TC-018` | Reject in-place scalar rank mutation without closing prior assignment | `SYN-TRAP-TRN-003` | Rank change must close prior temporal assignment row and insert a new row. | `S4-RISK-006`, `S4-RISK-007` | `S4-CONTRACT-02` | Executed — Synthetic Fixture/Invariant |
| `S4-TC-019` | Support all 5 configurable expiry math modes | `SYN-REQ-001`–`005`, `SYN-QUAL-001`–`005` | All 5 modes (`PREVIOUS_EXPIRY_IF_WITHIN_WINDOW`, `COMPLETION_DATE_PLUS_MONTHS`, `END_OF_MONTH_CALENDAR`, `FIXED_TERM_CALENDAR`, `ROLLING_RECENCY_OPERATION`) represented without hardcoding one airline rule. | `NEW-09`, `S4-RISK-010` | `S4-CONTRACT-03` | Equivalent/Partial Coverage |
| `S4-TC-020` | Reject duplicate concurrent `active` qualifications for same crew + requirement | `SYN-TRAP-TRN-006` | Two active records for `SYN-CREW-001` + `SYN-REQ-001` without supersession are flagged/rejected. | `S4-RISK-006`, `S4-RISK-011` | `S4-CONTRACT-03` | Executed — Synthetic Fixture/Invariant |
| `S4-TC-021` | Enforce partial-credit tracking and remote delivery vs. evaluation policy flags | `SYN-EVT-003`, `SYN-TRAP-TRN-004` | Partial credit items preserved; unproctored remote evaluation blocked where `remoteEvaluationAllowed: false` and no exemption exists. | `NEW-14`, `S4-RISK-008` | `S4-CONTRACT-03` | Executed — Synthetic Fixture/Invariant |
| `S4-TC-022` | Block direct grade mutation while event is locked under active appeal | `SYN-EVT-004`, `SYN-TRAP-TRN-005` | Attempted edit from `UNSAT` to `PASS` on `gradeLocked: true` event without appeal authority override is blocked. | `NEW-16`, `S4-RISK-009` | `S4-CONTRACT-03`, `S4-CONTRACT-06` | Executed — Synthetic Fixture/Invariant |
| `S4-TC-023` | Enforce cooling-off lock preventing premature re-attempt after failed check | `SYN-COOL-001` | Re-attempt scheduling prior to `reattemptAllowedAfter` (`2026-09-01`) blocked or flagged. | `NEW-10`, `NEW-17`, `S4-RISK-010` | `S4-CONTRACT-03` | Gap (requires Yemenia cooling-off policy) |

### Domain 5 — Qualification Evidence, Attestation, SLA, CoI & Human Approval Boundaries
| Test ID | Objective | Fixture / Ref | Expected Result & Pass/Fail Criteria | Risk / OM-D / S5 | Blocking Contract | Coverage Status |
|---|---|---|---|---|---|---|
| `S4-TC-024` | Accept valid attestation types (`wet_signature_scan`, `digital_signature`, `authenticated_digital_id`) | `SYN-EVD-001`, `SYN-EVD-002`, `SYN-EVD-003` | Evidence marked `verified` with external `storageRef` and `qualifiesForSignOff: true`. | `NEW-12`, `S4-RISK-012` | `S4-CONTRACT-04` | Equivalent/Partial Coverage |
| `S4-TC-025` | Block confidential reports from qualifying as sign-off evidence | `SYN-TRAP-EVD-001` | Evidence of type `confidential_report` with `qualifiesForSignOff: true` is rejected. | `S4-RISK-012` | `S4-CONTRACT-04` | Executed — Synthetic Fixture/Invariant |
| `S4-TC-026` | Block auto-promotion of unverified legacy evidence | `SYN-TRAP-EVD-002` | Transition from `unverified` to `verified` without `verifiedBy` human reviewer is rejected. | `S4-RISK-012`, `S4-RISK-013` | `S4-CONTRACT-04` | Executed — Synthetic Fixture/Invariant |
| `S4-TC-027` | Enforce `replacement_statement` referencing preserved lost-record tombstone | `SYN-EVD-000-LOST`, `SYN-EVD-004`, `SYN-TRAP-EVD-007` | Original ID preserved as tombstone; replacement references `replacesEvidenceId` and carries countersignature. | `NEW-13`, `S4-RISK-012` | `S4-CONTRACT-04` | Executed — Synthetic Fixture/Invariant |
| `S4-TC-028` | Enforce `72h` evidence submission SLA and block overdue completion without exception | `SYN-EVD-005`, `SYN-TRAP-EVD-008` | Pending item at `36h` stays `awaiting_evidence`; item at `96h` cannot be marked `complete` without `slaExceptionRef`. | `NEW-11`, `S4-RISK-016` | `S4-CONTRACT-04` | Executed — Synthetic Fixture/Invariant |
| `S4-TC-029` | Block Conflict of Interest (same trainer & examiner, or declared relative) | `SYN-TRAP-EVD-003`, `SYN-TRAP-EVD-004` | Approvals rejected when `trainerId === examinerId` or `relativesConflictDeclared: true`. | `S4-RISK-014` | `S4-CONTRACT-04`, `S4-CONTRACT-06` | Executed — Synthetic Fixture/Invariant |
| `S4-TC-030` | Block self-approval and automated non-human qualification approval | `SYN-APPR-001`, `SYN-TRAP-EVD-005`, `SYN-TRAP-EVD-006` | `approverId === crewId` rejected; `humanApproved: false` / `automatedSystemDecision: true` rejected; two-tier approval accepted when human-approved. | `NEW-17`, `S4-RISK-015` | `S4-CONTRACT-04`, `S4-CONTRACT-06` | Executed — Synthetic Fixture/Invariant |
| `S4-TC-031` | Block inline base64 binary storage inside `localStorage` | `SYN-TRAP-EVD-009` | Payloads targeting `localStorage` with `data:...;base64,` are rejected in favor of object-store references. | `S4-RISK-017` | `S4-CONTRACT-04`, `S4-CONTRACT-05` | Executed — Synthetic Fixture/Invariant |

### Domain 6 — Migration, `localStorage` Quarantine/Quota, Sync Conflict & Recovery
| Test ID | Objective | Fixture / Ref | Expected Result & Pass/Fail Criteria | Risk / OM-D / S5 | Blocking Contract | Coverage Status |
|---|---|---|---|---|---|---|
| `S4-TC-032` | Migrate valid v0/v1 legacy payloads preserving `legacyIdMap`, `legacyRawExtra`, and reconciliation counts | `SYN-MIG-V0-RAW`, `SYN-MIG-V1-RAW`, `SYN-MIG-IDMAP-001`, `SYN-MIG-RECON-001` | Pre/post totals reconcile (`3 -> 3`, `0` dropped), extra fields retained in `legacyRawExtra`, rollback snapshot recorded. | `S4-RISK-004`, `S4-RISK-018` | `S4-CONTRACT-05` | Executed — Synthetic Fixture/Invariant |
| `S4-TC-033` | Quarantine corrupt JSON, invalid dates, ambiguous DMY/MDY dates, and unknown enums | `SYN-TRAP-MIG-001`, `002`, `003`, `007`, `008` | Bad payloads routed to quarantine intact; zero silent rollover, zero silent coercion to `active`, zero dropped unmapped fields. | `S4-RISK-004`, `S4-RISK-018` | `S4-CONTRACT-05` | Executed — Synthetic Fixture/Invariant |
| `S4-TC-034` | Detect orphan FK references, duplicate legacy rows, quota breach, and non-idempotent re-import | `SYN-TRAP-MIG-004`, `005`, `006`, `009` | Orphans quarantined; duplicates flagged; payload `> 5 MiB` fails atomically; second migration run yields identical target IDs. | `S4-RISK-003`, `S4-RISK-011`, `S4-RISK-017` | `S4-CONTRACT-05` | Executed — Synthetic Fixture/Invariant |
| `S4-TC-035` | Prevent LWW silent regression of `suspended` status or `gradeLocked` records | `SYN-SYNC-001`, `SYN-SYNC-002` | Stale client writes with lower `rev` rejected even with newer client timestamp; suspended/locked states preserved. | `S4-RISK-002`, `S4-RISK-009`, `S4-RISK-019` | `S4-CONTRACT-07` | Executed — Synthetic Fixture/Invariant |
| `S4-TC-036` | Mitigate clock skew, split-brain duplicates, partial batch failures, echo loops, and deleted parents | `SYN-SYNC-003`, `004`, `005`, `006`, `008` | Server timestamp enforced; idempotency key deduplicates tabs; batch failure rolls back or queues outbox; echo loop suppressed; remote-deleted parent quarantined. | `S4-RISK-011`, `S4-RISK-019` | `S4-CONTRACT-07` | Executed — Synthetic Fixture/Invariant |
| `S4-TC-037` | Surface dual-source expiry divergence against external rostering system without silent overwrite | `SYN-SYNC-007` | Conflict queue raised comparing internal `2026-07-15` vs. external `2026-06-30`; human reconciliation required. | `NEW-15`, `S4-RISK-019`, `S4-RISK-020` | `S4-CONTRACT-07`, `S4-CONTRACT-08` | Executed — Synthetic Fixture/Invariant |

### Domain 7 — Task Generator Integration (Mapped to Stage S5 Without Repeating Verbatim)
| Test ID | Objective | Fixture / Ref | Expected Result & Pass/Fail Criteria | Risk / OM-D / S5 | Blocking Contract | Coverage Status |
|---|---|---|---|---|---|---|
| `S4-TC-038` | Provide deterministic crew/requirement/bundle keys so S5 Task Generator deduplicates safely | `SYN-EVT-001`, `SYN-EVT-002`, `SYN-QUAL-001` | S4 exposes immutable `crewId`, `requirementId`, `parentBundleId`, and `expiryMode` without forcing S5 to parse free-text names or bundled labels. | `NEW-08`, `NEW-09`, `MISSING-09`, `MISSING-12`, `MISSING-14`–`18` | `S4-CONTRACT-08` | Specified — Blocked on Production Contract |
| `S4-TC-039` | Reflect `awaiting_evidence` / overdue `72h` SLA and `gradeLocked` states in S5 task views | `SYN-EVD-005`, `SYN-EVT-004` | S5 `On Hold` / `Overdue` views consume structured S4 evidence/lock states rather than inferring completion from event existence alone. (See `S5-TC-001`–`042`, currently `0/42` executed.) | `NEW-11`, `NEW-16`, `REQ-05`, `REQ-07`–`09` | `S4-CONTRACT-08` | Gap (S5 runtime contract & `0/42` execution pending) |

### Domain 8 — Permission & Audit-History Protection
| Test ID | Objective | Fixture / Ref | Expected Result & Pass/Fail Criteria | Risk / OM-D / S5 | Blocking Contract | Coverage Status |
|---|---|---|---|---|---|---|
| `S4-TC-040` | Enforce server-side RBAC denying offline-revoked approvers and client role escalation | `SYN-SYNC-009`, `SYN-SYNC-010` | Revoked approver offline approval rejected on server revalidation; client-claimed `approving_authority` role denied against server-assigned `crew_member` role. | `S4-RISK-015`, `S4-RISK-020` | `S4-CONTRACT-06`, `S4-CONTRACT-07` | Executed — Synthetic Fixture/Invariant |

---

## 3. Summary Counts by Coverage Classification

| Classification | Count | Test IDs | Notes |
|---|---:|---|---|
| **Executed — Synthetic Fixture/Invariant** | 26 | `S4-TC-006`–`010`, `S4-TC-015`–`018`, `S4-TC-020`–`022`, `S4-TC-025`–`037`, `S4-TC-040` | Executed read-only by `tests/s4-fixture-integrity.test.mjs`. **Not production S4 tests.** |
| **Equivalent/Partial Coverage** | 9 | `S4-TC-001`–`003`, `S4-TC-011`–`014`, `S4-TC-019`, `S4-TC-024` | Fixture structure present; production runtime/API behavior blocked on `S4-CONTRACT-*`. |
| **Specified — Blocked on Production Contract** | 3 | `S4-TC-004`, `S4-TC-005`, `S4-TC-038` | Acceptance criteria complete; no production schema available yet. |
| **Gap** | 2 | `S4-TC-023`, `S4-TC-039` | Requires Yemenia cooling-off policy (`NEW-10`) and Stage S5 runtime contract (`0/42` executed). |
| **Total Test Cases** | **40** | `S4-TC-001` – `S4-TC-040` | Production S4 contract tests executed: **`0/40`** |

---

## 4. Production Readiness & Adaptation Workflow

Once Claude delivers `S4-CONTRACT-01` through `S4-CONTRACT-08`:
1. Map each `SYN-*` fixture object to the real production DTOs without changing negative trap assertions.
2. Replace fixture-only invariant checks with adapter-backed contract tests against production modules in an isolated test harness.
3. Keep `S4-TC-023` and `S4-RISK-010`/`018` gated until Yemenia-approved policy manuals are supplied.
4. Re-record execution results in a versioned update to `qa/s4/S4_EXECUTED_TEST_REPORT.md`.
