# Stage S5 — Training Task Generator QA Test Plan

| Field | Value |
| --- | --- |
| Document ID | `YFORMS-S5-QA-PLAN-001` |
| Assignment | Formal Stage S5 — Training Task Generator QA Preparation |
| Author Role | Independent QA Developer (non-implementation) |
| Workspace | `Y-FORMS-PARALLEL-DEVELOPMENT` (isolated, non-production) |
| Status | `DRAFT — SPECIFICATION ONLY (BLOCKED FOR EXECUTION)` |
| Compatibility Status | `draft-unverified` (no production Y-FORMS source or interfaces supplied) |
| Execution Summary | **0 of 42 functional S5 test cases executed** (awaiting source & contracts) |

---

## 1. Purpose, Scope & Independence Statement

This document defines an independent QA test specification and traceable test-case matrix for **Stage S5 — Training Task Generator**.

### In Scope
- Defining verifiable behavioral, data-integrity, ownership, deduplication, view-classification, evidence-handling, legacy-interoperability, history-preservation, and human-approval test scenarios across requirement areas `REQ-01` through `REQ-10`.
- Mapping each test case to synthetic placeholder fixtures in `src/fixtures/s5.task-generator.synthetic.json`.
- Recording every missing interface, signature, schema, and business rule required before executable tests can be implemented (`MISSING-01` through `MISSING-20`).

### Out of Scope / Strict Restrictions
- **No implementation**: This document does not implement the task generator or `formatTaskTitle()`.
- **No production modification**: No production Y-FORMS files exist in this workspace and none were created or modified.
- **No invented business rules**: Exact eligibility criteria, recurrence intervals, date/timezone windows, prohibited-word lists, deduplication keys, approval roles, and airline operational policies are **not** fabricated here. Every unspecified rule is flagged `TBD` with a `MISSING-XX` reference.
- **No fabricated pass claims**: All 42 functional test cases (`S5-TC-001` to `S5-TC-042`) are marked `NOT EXECUTED — BLOCKED`. Only workspace boundary and synthetic fixture integrity checks are runnable today.

---

## 2. Requirement Areas (Traceability Anchor)

| Requirement ID | Area | Test Cases |
| --- | --- | --- |
| `REQ-01` | Correct task generation from confirmed training requirements | `S5-TC-001` – `S5-TC-004` |
| `REQ-02` | Department-level tasks vs. individual crew tasks and correct ownership | `S5-TC-005` – `S5-TC-008` |
| `REQ-03` | Deterministic task titles using `formatTaskTitle()` only | `S5-TC-009` – `S5-TC-012` |
| `REQ-04` | Prevention of vague task titles and prohibited wording | `S5-TC-013` – `S5-TC-016` |
| `REQ-05` | Duplicate prevention when generation runs repeatedly | `S5-TC-017` – `S5-TC-020` |
| `REQ-06` | Overdue, Today, Coming Next, and On Hold task views | `S5-TC-021` – `S5-TC-025` |
| `REQ-07` | Missing, expired, conflicting, and unverified evidence | `S5-TC-026` – `S5-TC-030` |
| `REQ-08` | Interaction between new and legacy task generators (including duplicate risks) | `S5-TC-031` – `S5-TC-034` |
| `REQ-09` | Preservation of task history and existing records | `S5-TC-035` – `S5-TC-038` |
| `REQ-10` | Human approval requirements for official qualification or status changes | `S5-TC-039` – `S5-TC-042` |

---

## 3. Test Environment, Entry/Exit Criteria & Definitions

### Execution Status Legend
- `NOT EXECUTED — BLOCKED`: Test specification exists, but executable test code cannot be written or executed because one or more `MISSING-XX` dependencies are unresolved.
- `PASS` / `FAIL`: Reserved strictly for tests actually executed against real implementation code.

### Priority Legend
- `P0 (Critical)`: Safety, authorization, history loss, qualification integrity, or dual-generator corruption risk.
- `P1 (High)`: Core requirement accuracy, ownership, title contract, or idempotency.
- `P2 (Medium)`: Edge cases, empty states, tie-breaking, and formatting consistency.

### Entry Criteria (to move from Specification to Execution)
1. Production source code or isolated module implementation for the S5 task generator is supplied or integrated in this workspace.
2. Authoritative `formatTaskTitle()` implementation and specification are available.
3. All `MISSING-XX` items marked **Blocker** in Section 6 are answered and documented with confirmed stakeholders.
4. Isolated test environment supports deterministic clock injection (no dependency on wall-clock time) and non-production synthetic storage.

### Exit Criteria (for S5 QA Sign-off)
1. 100% of `P0` and `P1` test cases executed with `PASS` status against the target implementation.
2. Zero unresolved defects affecting history preservation (`REQ-09`), human approval gating (`REQ-10`), duplicate creation (`REQ-05`, `REQ-08`), or unauthorized title formatting (`REQ-03`, `REQ-04`).
3. Test evidence (commands, outputs, commit SHA, fixture versions) attached to `docs/INTEGRATION_HANDOFF.md`.

### Confirmed Facts vs. Unverified Assumptions
- **Confirmed from assignment prompt only**:
  - A function named `formatTaskTitle()` is expected to be the sole source of deterministic task titles.
  - Views include `Overdue`, `Today`, `Coming Next`, and `On Hold`.
  - Both a new generator and a legacy generator may coexist or interact during transition.
  - Official qualification or status changes require human approval.
- **Unverified / NOT provided yet**:
  - All file paths, function signatures, input/output schemas, database models, exact wording policies, timezone rules, view boundary windows, evidence validation states, legacy migration strategy, history audit schema, and approval workflow mechanics.

---

## 4. Synthetic Fixture Reference

All test cases reference strictly fictional placeholder scenarios in `src/fixtures/s5.task-generator.synthetic.json`:
- Marked `"_synthetic": true` and `"_compatibility": "unverified-placeholder"`.
- Uses only `.invalid` email domains and placeholder IDs (`SYNTH-*`).
- Date buckets use abstract symbolic markers (`RELATIVE_PAST`, `RELATIVE_TODAY`, `RELATIVE_FUTURE_NEAR`, `RELATIVE_FUTURE_FAR`) rather than fabricated airline deadlines.

---

## 5. Traceable Test-Case Matrix

### Area 1 (`REQ-01`): Correct Task Generation from Confirmed Training Requirements

| ID | Priority | Fixture Ref | Preconditions / Inputs | Test Procedure | Expected Result | Pass / Fail Criteria | Blocking Deps | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `S5-TC-001` | P1 | `req_confirmed_single` | One training requirement marked confirmed; one eligible target record. | Run task generator once against the synthetic input set. | Exactly one task is generated linked to the confirmed requirement ID and target ID, with fields populated per confirmed schema (`TBD`). | **Pass:** 1 task created with exact source linkage and no extra tasks. **Fail:** 0 tasks, >1 tasks, or missing requirement linkage. | `MISSING-01`, `MISSING-02`, `MISSING-03` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-002` | P1 | `req_unconfirmed_draft` | One training requirement in draft/unconfirmed/pending-confirmation state. | Run task generator once. | No task is generated from an unconfirmed requirement. | **Pass:** 0 tasks created for unconfirmed requirement. **Fail:** Any task generated from draft/unconfirmed input. | `MISSING-01`, `MISSING-02`, `MISSING-03` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-003` | P2 | `req_confirmed_empty_set` | Confirmed requirement list is empty (`[]`). | Run task generator once. | Generator completes cleanly without throwing and produces zero tasks and zero side effects on existing records. | **Pass:** Clean completion, 0 created, 0 mutated. **Fail:** Unhandled error or unexpected record creation/mutation. | `MISSING-01`, `MISSING-03` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-004` | P1 | `req_mixed_confirmation` | Mix of confirmed and unconfirmed requirements, including one missing required metadata (`TBD` fields). | Run task generator once. | Only valid confirmed requirements produce tasks; unconfirmed/invalid inputs are excluded and surfaced via the defined error/skip reporting mechanism (`TBD`). | **Pass:** Confirmed valid set generates exact task count; invalid items never silently become malformed tasks. **Fail:** Invalid item generates a task or halts valid processing without defined behavior. | `MISSING-01`, `MISSING-02`, `MISSING-04` | `NOT EXECUTED — BLOCKED` |

### Area 2 (`REQ-02`): Department-Level Tasks vs. Individual Crew Tasks & Ownership

| ID | Priority | Fixture Ref | Preconditions / Inputs | Test Procedure | Expected Result | Pass / Fail Criteria | Blocking Deps | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `S5-TC-005` | P1 | `scope_department_only` | Confirmed requirement scoped to a department (`SYNTH-DEPT-A`), not an individual. | Run task generator. | Generates department-level task(s) owned by the designated department owner/role per confirmed ownership rule (`TBD`); does not fan out into unauthorized individual tasks unless rule requires it. | **Pass:** Task scope and owner match department-level contract. **Fail:** Wrong scope, null owner, or unexpected individual assignment. | `MISSING-01`, `MISSING-05` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-006` | P1 | `scope_individual_crew` | Confirmed requirement scoped to a specific synthetic crew member (`SYNTH-CREW-001`). | Run task generator. | Generates individual task scoped to `SYNTH-CREW-001` with owner assigned per confirmed individual ownership rule (`TBD`). | **Pass:** Scope = individual, target and owner match contract. **Fail:** Assigned to department queue or wrong individual. | `MISSING-01`, `MISSING-05` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-007` | P1 | `scope_ambiguous_missing_owner` | Confirmed requirement with missing/conflicting scope or unresolved owner reference. | Run task generator. | Generator does not assign task to an arbitrary user/department or fall back silently; applies confirmed rejection/quarantine/escalation rule (`TBD`). | **Pass:** Explicit handling with zero silent misassignment. **Fail:** Silent fallback to wrong owner or orphan task. | `MISSING-04`, `MISSING-05` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-008` | P2 | `scope_mixed_dept_and_individual` | Batch containing both department-scoped and individual-scoped confirmed requirements. | Run task generator on mixed batch. | Each generated task preserves its own scope and ownership independently with zero cross-contamination between records. | **Pass:** Every task matches its originating requirement's scope and owner. **Fail:** Any swapped scope, owner bleed, or dropped task. | `MISSING-01`, `MISSING-05` | `NOT EXECUTED — BLOCKED` |

### Area 3 (`REQ-03`): Deterministic Task Titles Using `formatTaskTitle()` Only

| ID | Priority | Fixture Ref | Preconditions / Inputs | Test Procedure | Expected Result | Pass / Fail Criteria | Blocking Deps | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `S5-TC-009` | P1 | `title_deterministic_inputs` | Identical canonical input object passed twice (and/or key-reordered equivalent if object input). | Call `formatTaskTitle()` directly and run task generator on identical input twice. | Both outputs are byte-for-byte identical strings matching the authoritative `formatTaskTitle()` output. | **Pass:** 100% identical title string across repeated calls. **Fail:** Any variance (e.g., timestamp, random suffix, key-order drift). | `MISSING-06` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-010` | P1 | `title_single_source_enforcement` | Spy/instrumented `formatTaskTitle()` or static code inspection of generator module. | Execute full generation path across department and individual cases. | Every generated task title is produced exclusively by `formatTaskTitle()`; no alternate string concatenation or template literals construct titles directly in generator logic. | **Pass:** Call count matches generated tasks and title equals return value of `formatTaskTitle()` exactly. **Fail:** Any title produced without calling `formatTaskTitle()` or modified after return. | `MISSING-06`, `MISSING-07` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-011` | P2 | `title_whitespace_and_case_normalization` | Input fields containing leading/trailing spaces or inconsistent whitespace. | Run `formatTaskTitle()` and generator with whitespace-padded inputs. | Output matches confirmed normalization rule (`TBD`) deterministically without double spaces or leading/trailing whitespace. | **Pass:** Deterministic normalized title matching confirmed spec. **Fail:** Erratic spacing or non-deterministic output. | `MISSING-06` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-012` | P1 | `title_missing_required_component` | Required input argument for `formatTaskTitle()` is empty/null/undefined. | Call `formatTaskTitle()` and generator with incomplete title inputs. | Rejects/throws/returns defined validation error per contract (`TBD`) rather than emitting `"undefined"`, `"null"`, or partial broken titles. | **Pass:** Explicit rejection per contract; no literal `undefined`/`null` in titles. **Fail:** Broken title persisted or returned as valid. | `MISSING-06`, `MISSING-04` | `NOT EXECUTED — BLOCKED` |

### Area 4 (`REQ-04`): Prevention of Vague Task Titles and Prohibited Wording

| ID | Priority | Fixture Ref | Preconditions / Inputs | Test Procedure | Expected Result | Pass / Fail Criteria | Blocking Deps | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `S5-TC-013` | P1 | `title_prohibited_wording_cases` | Candidate inputs containing words/phrases from the **confirmed prohibited-word list (`TBD`)**. | Pass candidate inputs through title validation / `formatTaskTitle()` / generator. | Prohibited wording is rejected or flagged per confirmed policy (`TBD`); no task with prohibited wording is accepted as valid. | **Pass:** 100% of confirmed prohibited terms blocked/flagged. **Fail:** Any prohibited term slips into a persisted task title. | `MISSING-08`, `MISSING-06` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-014` | P1 | `title_vague_generic_inputs` | Generic/vague input values lacking actionable specificity (examples pending confirmed vagueness criteria `TBD`). | Run title validation / generator. | Vague titles are rejected/flagged per confirmed minimum specificity rules (`TBD`). | **Pass:** All vague cases rejected/flagged per rule. **Fail:** Generic/non-actionable title accepted. | `MISSING-08`, `MISSING-06` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-015` | P2 | `title_case_and_punctuation_bypass` | Prohibited wording obscured via casing, punctuation, or extra whitespace (per confirmed matching rules `TBD`). | Run title validation / generator. | Normalization prevents trivial casing/whitespace bypasses of the prohibited-wording check. | **Pass:** Obfuscated prohibited terms still caught. **Fail:** Bypass succeeds due to naive exact-case match. | `MISSING-08` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-016` | P2 | `title_false_positive_regression` | Valid, specific training task titles that legitimately contain substrings resembling prohibited tokens (once list is confirmed `TBD`). | Run title validation / generator. | Valid specific titles are accepted without false-positive rejection. | **Pass:** Valid titles pass unchanged from `formatTaskTitle()`. **Fail:** Legitimate title incorrectly blocked. | `MISSING-08`, `MISSING-06` | `NOT EXECUTED — BLOCKED` |

### Area 5 (`REQ-05`): Duplicate Prevention When Generation Runs Repeatedly

| ID | Priority | Fixture Ref | Preconditions / Inputs | Test Procedure | Expected Result | Pass / Fail Criteria | Blocking Deps | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `S5-TC-017` | P0 | `dup_repeated_identical_run` | Confirmed requirement set; empty task store. | Run generator twice consecutively with identical inputs and clock. | Second run creates 0 duplicate tasks; total task count equals first run count; existing task IDs remain unchanged. | **Pass:** `count_after_run_2 === count_after_run_1` and original task IDs preserved. **Fail:** Duplicate task created or original replaced with new ID. | `MISSING-09`, `MISSING-03` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-018` | P1 | `dup_repeated_after_title_spacing` | Same logical requirement re-submitted with cosmetic whitespace variation (`TBD` canonical key rule). | Run generator once, then re-run with cosmetically altered input. | Deduplication relies on confirmed canonical key/identity (`TBD`), preventing duplicate creation from formatting jitter. | **Pass:** Recognizes existing logical task; 0 duplicates. **Fail:** Cosmetic difference causes duplicate task. | `MISSING-09`, `MISSING-06` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-019` | P1 | `dup_distinct_target_or_cycle` | Same requirement applied to two distinct targets (or two distinct confirmed cycles per `TBD` rule). | Run generator for both. | Distinct legitimate tasks are both created and NOT falsely collapsed as duplicates. | **Pass:** Both distinct tasks exist. **Fail:** Legitimate second task suppressed by overly broad dedup key. | `MISSING-09`, `MISSING-02` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-020` | P0 | `dup_concurrent_or_interrupted_retry` | Simulated concurrent double-invocation or retry after partial failure (`TBD` transaction/idempotency support). | Trigger two overlapping runs or retry after simulated mid-batch interruption. | Final store contains at most one task per confirmed uniqueness key (`TBD`); no orphan duplicates. | **Pass:** Uniqueness invariant holds after retry/concurrency. **Fail:** Race condition creates duplicates. | `MISSING-09`, `MISSING-10` | `NOT EXECUTED — BLOCKED` |

### Area 6 (`REQ-06`): Overdue, Today, Coming Next, and On Hold Task Views

| ID | Priority | Fixture Ref | Preconditions / Inputs | Test Procedure | Expected Result | Pass / Fail Criteria | Blocking Deps | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `S5-TC-021` | P1 | `view_overdue` | Task with due date in `RELATIVE_PAST` (non-terminal, non-held). | Query `Overdue` view with injected reference clock. | Task appears in `Overdue` and does NOT appear in `Today` or `Coming Next` (unless overlap is explicitly permitted by `TBD` spec). | **Pass:** Exact view classification per confirmed rule. **Fail:** Missing from `Overdue` or duplicated in mutually exclusive view. | `MISSING-11`, `MISSING-12` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-022` | P1 | `view_today` | Task with due date equal to `RELATIVE_TODAY` at start/end-of-day boundaries in confirmed timezone (`TBD`). | Query `Today` view at boundary timestamps. | Task appears in `Today` consistently according to confirmed timezone/date boundary rule (`TBD`). | **Pass:** Boundary timestamps classify deterministically in confirmed timezone. **Fail:** Off-by-one day drift or UTC/local mismatch. | `MISSING-11`, `MISSING-12` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-023` | P1 | `view_coming_next` | Tasks with due dates at `RELATIVE_FUTURE_NEAR` (inside confirmed window `TBD`) and `RELATIVE_FUTURE_FAR` (outside window `TBD`). | Query `Coming Next` view. | Near-future task appears in `Coming Next`; far-future inclusion/exclusion follows confirmed window definition (`TBD`). | **Pass:** Matches confirmed lookahead window exactly. **Fail:** Wrong window cutoff or inclusion of past/today tasks. | `MISSING-11`, `MISSING-12` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-024` | P1 | `view_on_hold_precedence` | Task explicitly placed `On Hold` whose due date falls in `RELATIVE_PAST`, `RELATIVE_TODAY`, or `RELATIVE_FUTURE_NEAR`. | Query all four views (`Overdue`, `Today`, `Coming Next`, `On Hold`). | Task appears in `On Hold`; exclusion or badge behavior in date views matches confirmed precedence rule (`TBD`). | **Pass:** Matches confirmed `On Hold` precedence rule. **Fail:** Held task silently treated as active overdue without confirmed rule. | `MISSING-11`, `MISSING-13` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-025` | P2 | `view_missing_due_date` | Task lacking a due date (if permitted by schema `TBD`). | Query all four views. | Does not crash or appear erroneously in `Overdue`/`Today`/`Coming Next`; follows confirmed fallback placement (`TBD`). | **Pass:** Safe deterministic handling. **Fail:** `NaN`/Invalid Date bug or runtime exception. | `MISSING-11`, `MISSING-04` | `NOT EXECUTED — BLOCKED` |

### Area 7 (`REQ-07`): Missing, Expired, Conflicting, and Unverified Evidence

| ID | Priority | Fixture Ref | Preconditions / Inputs | Test Procedure | Expected Result | Pass / Fail Criteria | Blocking Deps | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `S5-TC-026` | P0 | `evidence_missing` | Confirmed requirement with zero attached/linked evidence records. | Run generator and evaluate task/evidence status. | Does **not** treat requirement as satisfied/complete; generates/flags per confirmed missing-evidence rule (`TBD`). | **Pass:** Missing evidence never auto-satisfies or auto-completes. **Fail:** Requirement treated as satisfied without evidence. | `MISSING-14`, `MISSING-15` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-027` | P0 | `evidence_expired` | Evidence record whose validity timestamp is before reference clock (`RELATIVE_PAST`). | Run generator with injected clock. | Expired evidence does **not** satisfy the requirement as current; triggers renewal/follow-up/status behavior per confirmed rule (`TBD`). | **Pass:** Expired evidence rejected as valid current proof. **Fail:** Expired evidence suppresses required task. | `MISSING-14`, `MISSING-15`, `MISSING-12` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-028` | P0 | `evidence_conflicting` | Two evidence records for same requirement/target with contradictory outcomes or dates. | Run generator and evidence evaluator. | Does **not** silently pick an arbitrary winning record; flags conflict / holds automated closure per confirmed conflict-resolution rule (`TBD`). | **Pass:** Conflict detected and surfaced per rule; no silent auto-approval. **Fail:** Silent overwrite or arbitrary pick satisfies requirement. | `MISSING-14`, `MISSING-15` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-029` | P0 | `evidence_unverified` | Evidence record exists but is marked unverified / pending verification. | Run generator and check resulting status. | Unverified evidence does **not** auto-complete requirement or mutate official qualification status; follows confirmed pending-verification behavior (`TBD`). | **Pass:** Remains unverified until authorized verification occurs. **Fail:** Unverified evidence treated as verified proof. | `MISSING-14`, `MISSING-15`, `MISSING-19` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-030` | P1 | `evidence_valid_baseline` | Valid, verified, non-expired, non-conflicting evidence record (control case). | Run generator. | Matches confirmed baseline behavior for already-satisfied requirements (`TBD` — e.g., skip vs. mark no-action). | **Pass:** Behaves consistently with confirmed valid-evidence contract. **Fail:** Erroneously flagged as missing/expired/conflicting. | `MISSING-14`, `MISSING-15` | `NOT EXECUTED — BLOCKED` |

### Area 8 (`REQ-08`): Interaction Between New and Legacy Task Generators

| ID | Priority | Fixture Ref | Preconditions / Inputs | Test Procedure | Expected Result | Pass / Fail Criteria | Blocking Deps | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `S5-TC-031` | P0 | `legacy_existing_task_overlap` | Legacy generator has already created an open task for requirement/target `SYNTH-REQ-001` / `SYNTH-CREW-001`. | Run new S5 task generator on same requirement/target. | Detects or reconciles legacy task per confirmed interoperability strategy (`TBD`); does **not** blindly create a duplicate open task. | **Pass:** Zero unmanaged duplicate between legacy and new task stores. **Fail:** Second parallel open task created without linkage/dedup. | `MISSING-16`, `MISSING-09` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-032` | P0 | `legacy_run_after_new` | New S5 generator creates task first; legacy generator subsequently runs on same dataset. | Run new generator, then legacy generator. | Behavior matches confirmed coexistence guard/cutover rule (`TBD`) with duplicate risk mitigated or explicitly blocked. | **Pass:** No duplicate creation or silent overwrite of new task. **Fail:** Legacy overwrites new task or creates duplicate. | `MISSING-16`, `MISSING-17` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-033` | P1 | `legacy_different_title_format` | Legacy task has legacy title string differing from `formatTaskTitle()` output for the same logical requirement/target. | Run new S5 generator. | Deduplication/matching does not rely solely on brittle title string equality if structured keys are available (`TBD`), preventing duplicate creation; legacy title is preserved or migrated per confirmed rule (`TBD`). | **Pass:** Handled per confirmed migration/reconciliation spec. **Fail:** Title mismatch causes silent duplicate creation. | `MISSING-16`, `MISSING-09`, `MISSING-06` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-034` | P1 | `legacy_feature_flag_or_mode_isolation` | Dual-mode / dry-run / shadow-mode configuration (`TBD` if supported). | Run new generator in non-authoritative/shadow mode (if applicable). | Produces comparison/audit output without mutating legacy production tasks or notifying assignees. | **Pass:** Zero unintended writes/side effects in non-authoritative mode. **Fail:** Writes leak into legacy store. | `MISSING-16`, `MISSING-17` | `NOT EXECUTED — BLOCKED` |

### Area 9 (`REQ-09`): Preservation of Task History and Existing Records

| ID | Priority | Fixture Ref | Preconditions / Inputs | Test Procedure | Expected Result | Pass / Fail Criteria | Blocking Deps | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `S5-TC-035` | P0 | `history_completed_task_intact` | Existing completed/closed task record with prior completion timestamp, notes, and audit trail. | Re-run task generator with same and updated requirement set. | Historical completed task record, ID, timestamps, notes, and audit entries remain completely untouched/immutable. | **Pass:** Deep equality check on historical record before/after run passes. **Fail:** Completed task deleted, reopened silently, overwritten, or truncated. | `MISSING-18`, `MISSING-03` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-036` | P0 | `history_manual_notes_preserved` | Existing open task with manual user notes, attachments, or status annotations. | Re-run task generator. | User-authored notes, attachments, and manual annotations are preserved (no destructive full-record replacement). | **Pass:** All existing manual fields preserved verbatim. **Fail:** Any note, link, or annotation lost/cleared. | `MISSING-18`, `MISSING-09` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-037` | P0 | `history_requirement_removed_or_retired` | Existing task tied to a requirement that is later removed, archived, or inactivated. | Run task generator after requirement retirement. | Existing historical record is never hard-deleted silently; lifecycle transition follows confirmed archive/supersede rule (`TBD`). | **Pass:** Historical record retained with traceable status/audit. **Fail:** Hard delete or orphaned unrecoverable history. | `MISSING-18`, `MISSING-02` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-038` | P1 | `history_audit_event_append` | Task created or updated legitimately by generator. | Inspect history/audit log entries (if implemented per `TBD` schema). | Append-only event metadata records source (`new` vs. `legacy`), actor/system marker, timestamp, and reason without mutating prior audit entries. | **Pass:** Prior audit entries intact; new entry appended accurately. **Fail:** Prior audit entry mutated/overwritten or missing provenance. | `MISSING-18`, `MISSING-16` | `NOT EXECUTED — BLOCKED` |

### Area 10 (`REQ-10`): Human Approval Requirements for Official Qualification or Status Changes

| ID | Priority | Fixture Ref | Preconditions / Inputs | Test Procedure | Expected Result | Pass / Fail Criteria | Blocking Deps | Status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `S5-TC-039` | P0 | `approval_no_auto_qualification_change` | Generator run encounters task completion candidate or valid evidence record. | Run task generator without human approval action. | Generator does **not** directly alter official crew qualification or official compliance status; at most creates/updates a draft/pending-approval request per confirmed workflow (`TBD`). | **Pass:** Official qualification/status unchanged before human approval. **Fail:** Automated run mutates official qualification/status directly. | `MISSING-19`, `MISSING-20` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-040` | P0 | `approval_unauthorized_actor_rejected` | Approval attempt triggered by an unprivileged/non-approver role (`TBD` role matrix). | Attempt to approve official qualification or status change. | Action is rejected per authorization rules (`TBD`); official status remains unchanged; rejection recorded per audit policy (`TBD`). | **Pass:** Unauthorized approval denied with zero status mutation. **Fail:** Non-approver changes official status. | `MISSING-19`, `MISSING-20` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-041` | P0 | `approval_authorized_human_transition` | Pending change request with valid authorized human approver identity (`TBD`). | Execute human approval with required metadata/rationale (`TBD`). | Official qualification/status transitions strictly to the approved target state and records approver identity, timestamp, and link to supporting evidence. | **Pass:** State transitions accurately with complete human-approval audit record. **Fail:** Missing approver metadata or wrong target status. | `MISSING-19`, `MISSING-20`, `MISSING-18` | `NOT EXECUTED — BLOCKED` |
| `S5-TC-042` | P1 | `approval_rejection_preserves_state` | Pending change request rejected by authorized human reviewer. | Execute rejection action with rationale (`TBD`). | Official qualification/status remains unchanged; rejection reason and reviewer metadata are preserved in history; generator does not silently override the rejection on re-run. | **Pass:** Official state unchanged, rejection retained, re-run respects decision. **Fail:** Rejection lost or overwritten on next generator run. | `MISSING-19`, `MISSING-20`, `MISSING-18` | `NOT EXECUTED — BLOCKED` |

---

## 6. Missing Interfaces & Information Register (Execution Blockers)

Executable automated tests for `S5-TC-001` through `S5-TC-042` **cannot** be finalized or executed until the following real Y-FORMS artifacts and rules are provided:

| ID | Blocker Level | Missing Interface / Information | Needed From | Impacted Tests |
| --- | --- | --- | --- | --- |
| `MISSING-01` | Blocker | Task generator entry-point file path, function signature, input schema, and return type | Production repo / Main dev | `REQ-01`, `REQ-02`, `REQ-05`, `REQ-08` |
| `MISSING-02` | Blocker | Confirmed training requirement schema (exact `confirmed` vs `draft`/`retired` enum values & cycle fields) | Product / Domain owner | `S5-TC-001`–`004`, `S5-TC-019`, `S5-TC-037` |
| `MISSING-03` | Blocker | Generated task entity schema (IDs, status enum, timestamps, foreign keys, persistence interface) | Production repo | `REQ-01`, `REQ-05`, `REQ-09` |
| `MISSING-04` | High | Error/skip/warning contract for malformed, incomplete, or ambiguous input records | Main dev / Architect | `S5-TC-004`, `S5-TC-007`, `S5-TC-012`, `S5-TC-025` |
| `MISSING-05` | Blocker | Authoritative rules distinguishing department-level vs. individual tasks and exact owner resolution | Domain owner | `REQ-02` |
| `MISSING-06` | Blocker | Actual `formatTaskTitle()` source code, signature, template specification, and normalization rules | Production repo | `REQ-03`, `REQ-04`, `S5-TC-018`, `S5-TC-033` |
| `MISSING-07` | High | Enforcement convention (runtime guard, lint rule, or unit spy) proving titles come only from `formatTaskTitle()` | Main dev / Architect | `S5-TC-010` |
| `MISSING-08` | Blocker | Official prohibited-wording list, vagueness criteria, and matching/case-folding policy | Domain / QA owner | `REQ-04` |
| `MISSING-09` | Blocker | Authoritative deduplication/idempotency uniqueness key definition across repeated runs | Main dev / Architect | `REQ-05`, `S5-TC-031`, `S5-TC-033`, `S5-TC-036` |
| `MISSING-10` | High | Concurrency, locking, or transaction guarantees in the backing store | Production repo | `S5-TC-020` |
| `MISSING-11` | Blocker | Exact view query interfaces and filter rules for `Overdue`, `Today`, `Coming Next`, and `On Hold` (including lookahead window duration) | Production repo / Product | `REQ-06` |
| `MISSING-12` | Blocker | Reference clock injection mechanism and canonical timezone policy (UTC vs. base/local timezone) | Architect / Domain owner | `S5-TC-021`–`024`, `S5-TC-027` |
| `MISSING-13` | High | `On Hold` state definition, entry/exit triggers, and precedence over date-based views | Domain owner | `S5-TC-024` |
| `MISSING-14` | Blocker | Evidence entity schema (status values, expiry/validity fields, verification metadata, linkage keys) | Production repo | `REQ-07` |
| `MISSING-15` | Blocker | Exact generator behavior for missing, expired, conflicting, unverified, and valid evidence | Domain owner | `REQ-07` |
| `MISSING-16` | Blocker | Legacy task generator interface, task format, and coexistence/cutover strategy | Production repo / Architect | `REQ-08`, `S5-TC-038` |
| `MISSING-17` | High | Feature flag, shadow-mode, or dry-run execution controls (if any) | Main dev | `S5-TC-032`, `S5-TC-034` |
| `MISSING-18` | Blocker | History/audit log schema, immutability guarantees, and soft-archive vs. delete policy | Production repo | `REQ-09`, `S5-TC-041`–`042` |
| `MISSING-19` | Blocker | Official qualification/status transition workflow & separation between task completion and official status | Domain owner / Compliance | `REQ-10`, `S5-TC-029` |
| `MISSING-20` | Blocker | Authorization / RBAC role matrix specifying who is permitted to approve/reject official changes | Security / Domain owner | `REQ-10` |

---

## 7. High-Risk Failure Modes to Prioritize During Review

1. **Silent dual-generator duplicates (`REQ-08` + `REQ-05`)**: Legacy and new generators creating parallel open tasks because titles or IDs differ.
2. **Unauthorized status mutation (`REQ-10`)**: Task completion or evidence upload automatically promoting official crew qualification without human approval.
3. **Destructive upsert (`REQ-09`)**: Re-running generation overwrites manual notes, completion history, or prior audit entries.
4. **False satisfaction on bad evidence (`REQ-07`)**: Expired, conflicting, or unverified evidence suppressing generation of a necessary training task.
5. **Title contract bypass (`REQ-03` + `REQ-04`)**: Direct string interpolation bypassing `formatTaskTitle()` or allowing vague/prohibited wording.

---

## 8. QA Readiness & Handoff Note

- **Current runnable checks**: Only workspace boundary checks (`tests/workspace-boundary.test.mjs`) and S5 synthetic fixture hygiene checks (`tests/s5-fixture-integrity.test.mjs`).
- **Next step once upstream artifacts arrive**: Resolve `MISSING-01` through `MISSING-20`, replace symbolic fixture fields with verified contract shapes (keeping all data strictly synthetic), implement executable test suites under `tests/`, execute against the real S5 module, and record results using `docs/INTEGRATION_HANDOFF.md`.
