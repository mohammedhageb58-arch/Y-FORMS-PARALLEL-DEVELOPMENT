# Y-FORMS Stage S4 — Crew Data Architecture Review

- **Document ID**: `YFORMS-S4-ARCH-001`
- **Stage**: S4 — Crew & Training Records (Independent Engineering Support & QA)
- **Status**: `DRAFT — FRAMEWORK-INDEPENDENT / PENDING PRODUCTION CONTRACTS`
- **Compatibility Status**: `Unverified / Pending Upstream Interfaces from Claude`
- **Authority Boundary**:
  - **Claude** = sole production developer and integration authority.
  - **ChatGPT** = technical supervisor and independent acceptance authority.
  - **This Review** = independent preparatory architecture analysis only; **does not define, invent, or claim to match production schemas**.
- **OM-D Reference Boundary**: Patterns referenced via `REF-LA` (Lion Air), `REF-JA` (Jet Airways), and `REF-BT` (airBaltic) are **comparative airline training-management references only**, not universal aviation rules or Yemenia policy. Yemenia's approved manuals and regulatory directives take precedence when provided.

---

## 1. Executive Summary

This review evaluates the framework-independent data architecture requirements and common failure modes for **Y-FORMS Stage S4 (Crew & Training Records)** before production schemas are delivered. It targets five architectural pillars:

1. Crew identity and immutable unique identifiers.
2. Rank, seat, department, base, fleet, aircraft-type, and variant relationships (including dual-role and multi-base instructors).
3. Training event vs. qualification vs. validity-window modeling with immutable supersession history.
4. Evidence artifacts, attestation modes, conflict-of-interest (CoI) separation, and human approval boundaries.
5. Referential integrity, duplicate prevention, retention enforcement, and appeal grade locks.

All assumptions are explicitly tagged `ASM-S4-*`. All required upstream schemas or contracts requested from Claude are tagged `S4-CONTRACT-*`.

---

## 2. Explicit Assumptions (`ASM-S4-*`)

| ID | Assumption | Rationale | Validation Trigger |
| :--- | :--- | :--- | :--- |
| `ASM-S4-001` | Production crew records may originate from existing `localStorage` data, legacy spreadsheets/imports, and/or cloud persistence (Firebase/YCloud). | Required to analyze Track B migration and sync risks without assuming a single store. | Verify in `S4-CONTRACT-01` & `S4-CONTRACT-02`. |
| `ASM-S4-002` | Y-FORMS is intended to support multiple staff families (flight crew, cabin crew, flight ops/dispatch, ground personnel, instructors, examiners, checkers). | Aligns with multi-family OM-D scope; prevents pilot-only schema lock-in. | Confirm supported families in `S4-CONTRACT-01`. |
| `ASM-S4-003` | Official qualification status changes require explicit human approval and verifiable evidence; automated processes must not self-promote official status. | Core safety/governance invariant carried forward from S5 (`REQ-10`, `MISSING-19`). | Confirm approval state machine in `S4-CONTRACT-05`. |
| `ASM-S4-004` | Training records, assessments, and failed attempts are regulatory/audit artifacts requiring immutable history rather than destructive in-place overwrites. | Comparative OM-D practice (`REF-JA` report immutability & retention; `NEW-16`) and S5 `REQ-09`. | Confirm retention & supersession model in `S4-CONTRACT-04` & `S4-CONTRACT-06`. |
| `ASM-S4-005` | Policy parameters (validity months, lapse brackets, expiry anchors, retention years, CoI exceptions, cooling-off periods) must be configurable per operator/authority rather than hardcoded. | Prevents treating comparative OM-D examples as Yemenia policy. | Confirm config schema in `S4-CONTRACT-03`. |
| `ASM-S4-006` | All identifiers and examples in this review and `qa/s4/S4_SYNTHETIC_FIXTURES/` are strictly fictional (`SYN-*`, `.invalid`/`.example` domains). | Zero real crew PII or credentials permitted in parallel workspace. | Verified via automated hygiene check. |

---

## 3. Pillar 1 — Crew Identity & Unique Identifiers

### 3.1 Surrogate Key vs. Natural Keys

A frequent defect in aviation training trackers is using a mutable business attribute (`employeeNumber`, `licenseNumber`, `email`, or full name) as the primary foreign key across training, qualification, and evidence tables.

| Key Type | Examples | Mutation / Collision Risk | Recommended Role (Framework-Independent) |
| :--- | :--- | :--- | :--- |
| **Immutable Surrogate ID** | System-generated UUID/ULID (`crewId`) | None if generated once and never recycled. | **Primary Key & Foreign Key target** for all historical records, evidence links, approvals, and task assignments. |
| **Employee / Staff Number** | `EMP-001042` | Medium–High: can change on transfer, re-hire, contractor-to-FTE conversion, or subsidiary merge; leading-zero loss in Excel imports (`00142` → `142`). | Scoped unique constraint `(operatorId, normalizedEmployeeNo)` on active assignment; keep historical identifiers in an alias/history list. |
| **License / Regulatory ID** | National ATPL/CPL/CC/FD number | Medium: re-issued on licence upgrade, state change, or foreign validation; may be temporarily missing for ab-initio/ground trainees. | Optional scoped identifier `(issuingAuthority, licenseType, normalizedLicenseNo)`; **never** assume 1:1 permanent existence for all staff families. |
| **Email Address** | Corporate email | High: changes on name change, department move, re-hire, or contractor status; case/plus-tag variants; shared mailboxes in legacy records. | Normalized lowercase login/contact attribute only. Flag shared/duplicate emails instead of silently merging persons. |
| **Full Name / Callsign** | Display name | Very High: transliteration variants (especially Arabic↔Latin), diacritics, ordering, legal name changes, homonyms. | Display metadata + fuzzy duplicate **warning** only. **Never** used for automatic record linking or deduplication. |

### 3.2 Identity Edge Cases to Model Explicitly

- **Re-hires & Returned Crew**: A former employee returning after departure must either reactivate their prior `crewId` (preserving regulatory/safety cooling-off locks and prior training history) or link explicitly via `priorCrewId` with human verification — never silently drop old records or create an unlinked twin.
- **Ab-initio / Pre-license Trainees & Ground Staff**: Must exist cleanly with `licenseNo = null` and nullable `fleetId`/`aircraftTypeId` without failing uniqueness constraints (avoid treating `""` or `"N/A"` as duplicate unique keys).
- **Name/Email/Employee-Number Normalization**: Trim leading/trailing whitespace, collapse internal runs of whitespace, standardize Unicode normalization (`NFC`), case-fold emails/codes, and preserve exact original string for audit display when imported from legacy data.
- **Soft-Merge Workflow**: If duplicate profiles are discovered (e.g., `SYN-CREW-009A` and `SYN-CREW-009B`), require an audited, reversible merge operation recording `mergedIntoCrewId`, `mergedBy`, `mergedAt`, `mergeReason`, and re-pointing child records atomically — never hard-delete the losing profile.
- **Hard-Delete Prohibition**: Crew identities referenced by *any* historical training record, approval, task, or audit log must be **archived/deactivated** (`status: inactive | separated | archived`), never physically deleted.

---

## 4. Pillar 2 — Rank, Seat, Department, Base, Fleet, Aircraft-Type & Variant Relationships

### 4.1 Avoiding Flat Single-Value Overwrites

Flattening a crew member into scalar fields (`rank`, `fleet`, `base`, `role`) loses temporal history and breaks multi-role / multi-base / mixed-fleet operations documented in comparative OM-D references (`NEW-04`, `NEW-05`, `NEW-06`, `NEW-07`).

**Key Conceptual Entities & Relationships**:

```text
CrewIdentity (1) ──< CrewAssignmentHistory (many, effectiveFrom..effectiveTo)
                         ├── staffFamily (flight_crew | cabin_crew | dispatch | ground | ...)
                         ├── departmentId
                         ├── baseId (home base; secondary bases allowed via join)
                         ├── rankCode (PIC/Capt, FO/CP, SCCM, CC, FOO, etc.)
                         └── seatQualification (LHS | RHS | OBS | N/A)

CrewIdentity (1) ──< CrewFleetQualification (many, temporal)
                         ├── aircraftTypeId (canonical ID, separate from label/alias)
                         ├── variantId (nullable; governed by variant policy table)
                         └── fleetScope (single_type | mixed_fleet | multi_variant)

CrewIdentity (1) ──< InstructorExaminerEndorsement (many, temporal — NEW-04)
                         ├── endorsementRole (TRI-S | TRI-A | SFI | LTC | TRE/DE | GI | CRM_FAC | ...)
                         ├── baseScopeId[] (multi-base coverage, e.g., RIX/VNO pattern in REF-BT)
                         ├── fleetOrTypeId[]
                         ├── staffFamilyScope[] (dual-role flight+cabin instructors in REF-BT)
                         └── issuingAuthorityRef (internal vs. external authority approval)

RoleDelegation (temporal — NEW-06)
                         ├── principalRoleId
                         ├── delegateCrewId (acting_for)
                         ├── validFrom / validTo
                         └── handoverBriefingRef (required for extended absence)
```

### 4.2 Critical Relationship Risks

1. **Type vs. Variant Terminology Conflict (`NEW-07`)**: Comparative manuals conflict on whether a "Variant" shares a type rating (`REF-JA`: e.g., A330-200/300, ATR 72-500/600, B737-700/800/900) versus requires a separate type rating (`REF-BT` glossary). S4 must store **both** `canonicalTypeId` and `variantId` plus an explicit operator-configurable `differencesPolicy` (`shared_type_credit` | `differences_required` | `separate_type_rating`) and a canonical terminology/alias table so legacy renames (e.g., `MNPS` → `NAT-HLA`, `Command Upgrade` → `PIC Upgrade`) do not break joins.
2. **Seat-Specific Scope**: A Captain holding RHS qualification (e.g., instructor/trainer or PIC performing RHS duties) requires **independent** validity tracking per `(crewId, aircraftTypeId, seatPosition)` rather than a single type-level boolean (`REF-JA` `RHS` pattern, `NEW-08`).
3. **Dual-Role / Multi-Base Instructors (`NEW-04`)**: Modeling `instructorRole` as a single field breaks instructors qualified across multiple bases or teaching both flight and cabin crew. Using scoped endorsement records also enables **Single-Point-of-Failure (SPOF)** detection (e.g., only one qualified instructor at a base for a subject).
4. **Temporal Integrity on Transfers**: When a crew member transfers from Fleet A to Fleet B or upgrades from FO (RHS) to Captain (LHS), closing the old assignment (`effectiveTo`) and opening a new assignment preserves the exact rank/fleet/seat context of past training events. Historical checks must **never** be re-interpreted under the crew member's *current* rank or fleet.
5. **Cross-Department Joint Training (`NEW-05`)**: Joint CRM / Joint SEP sessions link a single session record to attendees from multiple `departmentId`/`staffFamily` values without duplicating session metadata or misassigning ownership.
6. **Temporary Delegation (`NEW-06`)**: Acting post-holders or deputies signing approvals require an explicit `actingForRoleId` and `delegationRef` validated against `validFrom <= approvedAt <= validTo` to maintain audit clarity without permanently mutating the org chart.

---

## 5. Pillar 3 — Training & Qualification Record Modeling

### 5.1 Separating Four Distinct Concepts

Conflating these four concepts into one table is the leading cause of silent data loss, broken expiry tracking, and invalid task generation:

| Concept | Purpose | Mutability | Key Attributes (Conceptual) |
| :--- | :--- | :--- | :--- |
| **1. Training Requirement Definition** | Versioned policy rule defining *what* is required, for whom, and how validity/renewal is calculated. | Immutable per `(requirementId, revisionRef)` | `requirementSourceType` (`regulatory` \| `operator_policy` \| `oem_recommendation` \| `advisory` — `NEW-01`), `policyValidationState` (`draft` \| `conflict_flagged` \| `approved_active` — `NEW-03`), `effectiveFrom`/`effectiveTo`, `expiryCalcMode`, `lapseBracketConfig` (`NEW-02`). |
| **2. Training / Check Event (Attempt)** | Fact record that a session or attempt occurred (including `Satisfactory`, `Unsatisfactory`, `Incomplete`, `Absent`, `Withdrawn`). | **Append-only / immutable** once submitted (`NEW-16`); corrections create a superseding record or VP-approved addendum. | `eventId`, `crewId`, `attemptSeq` (`NEW-08`), `termId` (`A–F` cyclic matrix — `NEW-02`), `seatPosition`, `fleetOrTypeScope`, `deliveryMode` (`classroom` \| `ffs` \| `aircraft` \| `e_learning` — `NEW-14`), `isEvaluative`, `parentBundleId` (`NEW-08`), `trainerId`, `examinerId`, `occurredAt`, `outcome`, `partialCreditItems` (`NEW-14`). |
| **3. Qualification / Validity Window** | Derived or approved entitlement state stating whether a crew member currently holds a qualification and for what window. | Versioned lifecycle (`pending_approval` → `active` → `expiring` → `expired` / `suspended` / `revoked` / `superseded`). | `qualificationId`, `crewId`, `requirementId`, `requirementRevisionRef`, `scope` (`type`/`variant`/`seat`/`base`), `issuedFrom`, `expiresAt`, `expiryAnchorDate`, `expiryCalcMode` (`NEW-09`), `approvalState`, `approvedBy`, `approvedAt`, `supersedesId`. |
| **4. Remediation / Cooling-Off Lock** | Disciplinary, failure-count, or TRB constraint preventing re-test/re-nomination until a date or condition is met (`NEW-10`, `NEW-17`). | Immutable lock record; lifted only via authorized board action with audit trail. | `lockId`, `crewId`, `scope`, `sourceEventId`, `lockedFrom`, `lockedUntil`, `overrideAllowed`, `liftedBy`, `liftedReason`. |

### 5.2 Expiry Calculation Modes (`NEW-09`)

Comparative OM-D manuals prove there is **no single universal expiry formula**. S4 must store the exact `expiryCalcMode`, `sourceEventDate`, and `priorExpiryDate` alongside the computed `expiresAt` so recalculations and audits are reproducible:

1. `exact_date`: Anniversary of completion date (e.g., +6/+12/+24 months exact calendar day).
2. `base_month_end`: End of calendar month of baseline/expiry month.
3. `first_of_nth_month`: First day of the Nth following month.
4. `early_renewal_preserve_anchor`: If completed within a configured early-renewal window before `priorExpiryDate` (e.g., 2 or 3 months in `REF-JA`), new expiry extends from `priorExpiryDate`, not completion date.
5. `event_driven_reset`: Medical grounding, BA failure, or extended absence resets validity upon post-return proficiency/line check.

Storing only a bare `expiresAt` string without its calculation basis makes it impossible to detect stale dates when rules change or when retroactive corrections occur.

### 5.3 Partial Credit, Bundled Sessions & Remote Delivery (`NEW-08`, `NEW-14`)

- **Composite / Bundled Events**: A single recurrent simulator block may satisfy IR, PPC, LVTO, and RHS check, or a ground refresher may cover SEP, CRM, and SMS. Model via `parentBundleId` with per-item outcome rows so failing or missing one item (e.g., missing Transit Check form) does not corrupt valid completion of sibling items, and repeating one item does not duplicate the entire bundle.
- **Delivery vs. Evaluation Flag**: Distinguish `remote_delivery_allowed` from `remote_evaluation_allowed` (`NEW-14`) so e-learning completion alone cannot mistakenly satisfy a qualification requiring an approved in-person or supervised assessment.
- **Lapse Brackets (`NEW-02`)**: Store raw `lastValidDate` / `lastActivityDate` and exact `gapDays` rather than only a pre-computed bracket label, allowing Task Generation to match configured operator lapse tiers dynamically.

---

## 6. Pillar 4 — Evidence, Verification, CoI & Human Approval Boundaries

### 6.1 Evidence Artifact Entity

Every training or check record requiring proof should link to one or more **Evidence** records via a many-to-many join (`EventEvidenceLink` or `QualificationEvidenceLink`):

- **Identity & Integrity**: `evidenceId`, `contentHash` (e.g., SHA-256 to detect duplicate uploads or silent file replacement), `mimeType`, `byteSize`, `storageRef`, `capturedAt`, `submittedAt`.
- **Verification State** (aligned with S5 `REQ-07` / `MISSING-14`–`15`): `pending_review` | `verified` | `rejected` | `expired` | `conflicting` | `unverified_legacy` | `missing_sla_overdue`.
- **Submission SLA (`NEW-11`)**: Track `sessionCompletedAt` vs. `submittedAt` and `evidenceSlaDueAt` (e.g., configurable post-session submission window such as 72h in `REF-JA`) to surface `awaiting_evidence` / `evidence_sla_overdue` without prematurely marking the trainee qualified.
- **Attestation Mode (`NEW-12`)**: Explicitly classify `authenticated_digital_id` | `digital_signature` | `wet_signature_scan` | `external_certificate` | `manual_legacy_entry`, plus `signerId`, `signedAt`, and verification reference.
- **Non-Qualifying Document Guard (`NEW-12`)**: Documents such as **Confidential Reports** or internal feedback surveys must carry `isQualifyingEvidence: false` and `confidentialityLevel: restricted` so they can never substitute for a required check form or leak into general crew views.
- **Lost-Record Replacement Provenance (`NEW-13`)**: Replacement documents (e.g., a signed `Statement Letter` replacing a lost certificate) must store `documentClass: replacement_statement`, `replacesEvidenceId`, `lossReason`, and `replacementApprovedBy` — **never** overwrite the missing/original evidence slot silently.

### 6.2 Conflict-of-Interest (CoI) & Separation of Duties (`NEW-17`)

Before an evaluation event or official qualification approval can transition to `verified` / `official_active`, S4 (and upstream scheduling) must enforce configurable hard blocks:

| Control | Invariant | Failure Mode Prevented |
| :--- | :--- | :--- |
| **Trainer ≠ Examiner** | For designated skill tests / proficiency checks, `examinerId !== lastTrainerId` (and optionally no consecutive route checks by same checker). | Examiner grading their own training delivery. |
| **Self-Approval Block** | `approverId !== crewId`, `approverId !== submitterId`, and (where required) `approverId !== examinerId`. | Single actor creating and approving their own qualification. |
| **Kinship / Declared CoI** | Check `declaredCoIRelation` flag / relationship registry between `(crewId, trainerId)` and `(crewId, examinerId)`. | Undisclosed relative/personal conflict assessing a check. |
| **Two-Tier Authority Approval** | Support `internalApproval` (`approvedBy`, `approvedAt`) **separately** from `authorityApproval` (`authorityRef`, `authorityApprovedAt`, `authorityStatus`) for regulated roles (`DE`, `TRI`, `TRE`, etc.). | Treating internal nomination as active regulatory authorization. |
| **Human Approval Gate** | Official qualification transitions (`draft`/`pending_approval` → `active`/`revoked`/`suspended`) require an authenticated human `approverId` + `approvedAt` + rationale. Automated jobs (including Task Generator and legacy imports) may only create `draft` or `review_required` proposals. | Silent automated promotion or grounding bypass. |

---

## 7. Pillar 5 — Referential Integrity, Duplicate Prevention, Retention & Locks

### 7.1 Deduplication Key Granularity (`NEW-08`)

A coarse unique key such as `(crewId, courseCode, date)` causes **false duplicates** (blocking legitimate same-day retake, split PF/PM sectors, or dual-seat checks) and **missed duplicates** (double-counting the same event synced twice with different timestamps or source IDs).

Recommended conceptual idempotency keys:
- **Training Event Ingestion**: `(sourceSystem, sourceRecordId)` when imported/synced; plus composite natural guard `(crewId, requirementId, termId, attemptSeq, seatPosition, fleetOrTypeScope, sessionStartBucket)`.
- **Qualification Record**: Allow at most **one** `current/active` record per `(crewId, requirementId, scopeKey)` unless explicitly configured as multi-instance (e.g., per-aerodrome Cat C qualifications). Historical/superseded records remain queryable with `supersedesId` links.
- **Evidence Artifact**: Deduplicate identical binary uploads per event using `(eventId, contentHash)` while allowing the same verified certificate file (e.g., a multi-item ground refresher certificate) to link to multiple event/qualification records via join links.

### 7.2 Immutability, Retention Engine & Appeal Grade Lock (`NEW-16`)

1. **Append-Only Audit Trail**: Every create, state transition, approval, rejection, correction, merge, or export on crew, event, qualification, or evidence records must write an immutable audit entry (`auditId`, `entityType`, `entityId`, `action`, `actorId`, `actingForRoleId`, `timestamp`, `beforeSnapshotRef`, `afterSnapshotRef`, `reason`).
2. **Per-Record-Type Retention Engine**: Comparative manuals show divergent retention horizons (e.g., 3 years recurrent vs. employment duration for initial/DG, 5 years exams/dispatch, 24 months post-termination in `REF-JA`). Avoid a single global TTL purge job; drive retention via configurable `(recordClass, triggerEvent, durationMonths, legalHoldOverride)`.
3. **Retraction / Correction Protocol**: Submitted training/check reports must be locked against in-place editing. Corrections require an explicit addendum or retraction record authorized by the designated senior post-holder role (e.g., `VP Training` pattern in `REF-JA` `NEW-16`), keeping the original record intact and linked.
4. **Appeal Grade Lock (`NEW-16`)**: When a trainee files a grievance/appeal, set `gradeLocked: true` on the target event/assessment so the recorded overall grade cannot be altered during or after the review process; record the appeal outcome as a separate linked artifact.
5. **Dual-Backup Integrity Metadata**: Track export/snapshot timestamps, checksums, and recovery verification status outside the primary mutable store.

---

## 8. Architectural Weaknesses to Check Immediately Once Production Schemas Arrive

| # | Weakness Pattern | Why Dangerous in S4 | Verification Question for Claude |
| :--- | :--- | :--- | :--- |
| 1 | Natural-key FKs (name / employeeNo / email) | Re-hires, typos, or changes orphan entire training histories. | What is the exact PK of `crew` and FK across records/evidence/tasks? |
| 2 | Scalar `rank`/`fleet`/`base` overwriting history | Past checks lose seat/fleet context after promotion or transfer. | Are assignments effective-dated or overwritten in place? |
| 3 | Single mutable `TrainingRecord` object | Re-running checks or syncing overwrites prior attempts and dates. | Are attempts append-only with supersession links? |
| 4 | Unstructured free-text status/role/course codes | Breaks dedup, expiry rules, and Task Generator matching (`NEW-07`). | Are canonical IDs/enums enforced, and is there an alias table? |
| 5 | Embedded base64 PDFs/images inside crew JSON docs | Blows `localStorage` (~5 MB) and Firestore doc size (1 MB) limits, risking silent write failures. | Where are evidence binaries stored vs. metadata? |
| 6 | Hard delete on crew or record removal | Destroys regulatory audit trail and breaks orphan references. | Is soft-archive enforced at the storage/rules layer? |
| 7 | Missing `requirementRevisionRef` on qualifications | Editing a rule silently rewrites historical compliance outcomes. | Are completed records pinned to the policy revision active at completion? |
| 8 | Missing `isQualifyingEvidence` / CoI checks | Confidential reports or same-trainer checks pass as valid qualifications. | Are evidence classes and CoI invariants validated before approval? |
| 9 | Client-computed expiry dates with local timezone | DST/timezone drift shifts expiry by ±1 day; stale devices compute wrong dates. | Is UTC/date-only canonical storage enforced with explicit `expiryCalcMode`? |
| 10 | Automated promotion without human approval gate | Task/import jobs can mark crew officially qualified prematurely. | Which actors/roles can mutate `officialStatus`? |

---

## 9. Upstream Production Contracts Requested from Claude (`S4-CONTRACT-*`)

To transition S4 from framework-independent QA specification to executable production contract testing, QA requests the following actual artifacts (aligning with existing S5 `MISSING-*` IDs where applicable):

1. **`S4-CONTRACT-01` — Crew Identity & Assignment Schema**: Exact TS types/JSON schema for crew records, PK/natural keys, status enum, normalization rules, soft-merge/archive behavior, and supported staff families.
2. **`S4-CONTRACT-02` — Storage & Persistence Topology**: Actual `localStorage` keys/shapes, Firestore/YCloud collections/paths, backup/export format, and offline/sync client libraries.
3. **`S4-CONTRACT-03` — Fleet/Type/Variant/Requirement Catalog & Config Schema**: Canonical taxonomy, alias mappings (`NEW-07`), policy revision fields (`NEW-01`, `NEW-03`), `expiryCalcMode` config (`NEW-09`), lapse brackets (`NEW-02`), and retention rules (`NEW-16`).
4. **`S4-CONTRACT-04` — Training Event, Qualification & History Schema**: Exact shapes for attempts, qualifications, validity windows, supersession pointers, `parentBundleId` (`NEW-08`), and Task Generator linkage (aligns with S5 `MISSING-02`, `MISSING-03`, `MISSING-09`, `MISSING-18`).
5. **`S4-CONTRACT-05` — Evidence, Attestation, CoI & Approval Workflow Contract**: Evidence schema, verification states, `isQualifyingEvidence`, attestation modes (`NEW-12`), SLA fields (`NEW-11`), CoI validator (`NEW-17`), and human approval transitions (aligns with S5 `MISSING-14`, `MISSING-15`, `MISSING-19`).
6. **`S4-CONTRACT-06` — RBAC, Audit Log, Grade Lock & Retention Contract**: Exact permission matrix, server/security-rule enforcement points, audit record schema, appeal grade-lock behavior (`NEW-16`), and soft-archive enforcement (aligns with S5 `MISSING-18`, `MISSING-20`).
7. **`S4-CONTRACT-07` — Time / Clock & ID Generator Contract**: Timezone handling, date-only vs. instant timestamp representation, clock injection for tests, and ID generation format (aligns with S5 `MISSING-12`).
8. **`S4-CONTRACT-08` — Legacy Import, Migration & Task Generator Integration Contract**: Migration entry points, cutover/shadow flags, rollback steps, and S4↔S5 interface boundary (aligns with S5 `MISSING-01`, `MISSING-04`, `MISSING-16`, `MISSING-17`).
