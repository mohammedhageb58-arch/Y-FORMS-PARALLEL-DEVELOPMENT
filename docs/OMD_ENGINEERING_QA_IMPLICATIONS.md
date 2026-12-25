# Y-FORMS — Engineering & QA Implications Mapped to Stage S5 (Deliverable F)

**Document ID:** `YFORMS-OMD-QA-001`  
**Status:** `COMPLETE — INDEPENDENT ENGINEERING & QA GUIDANCE (0/42 S5 FUNCTIONAL TESTS EXECUTED)`  
**Scope Notice:** This document **maps** comparative OM-D findings (`REF-LA`, `REF-JA`, `REF-BT`) onto existing Stage S5 anchors in `/docs/S5_QA_TEST_PLAN.md` (`REQ-01`–`REQ-10`, `S5-TC-001`–`S5-TC-042`, `MISSING-01`–`MISSING-20`) **without repeating those test cases or missing items verbatim**. Only **genuinely new requirements, gaps, risks, or corrections** are surfaced below for Claude's review.  
**Boundary Notice:** Does **not** modify production Y-FORMS, does **not** invent production interfaces, and does **not** implement the task generator.

---

## 1. Mapping Summary to Existing S5 Anchors (No Duplication)

| Existing S5 Anchor (`S5_QA_TEST_PLAN.md`) | Related `MISSING-*` Refs | New OM-D-Derived Implications Surfaced |
| :--- | :--- | :--- |
| `REQ-01` (`S5-TC-001`–`004`: Confirmed requirements -> tasks) | `MISSING-01`–`04` | **NEW-01** (5-step change trigger -> confirmed reqs), **NEW-02** (cyclic Terms `A–F` lock & lapse step-function brackets), **NEW-03** (policy/manual contradiction gating before activating rules). |
| `REQ-02` (`S5-TC-005`–`008`: Dept vs. individual ownership) | `MISSING-05` | **NEW-04** (multi-base & dual-role/endorsement matrix + `SPOF` risk), **NEW-05** (joint cross-dept sessions & bundled sub-checks), **NEW-06** (`acting_for` extended-absence delegation). |
| `REQ-03` / `REQ-04` (`S5-TC-009`–`016`: Deterministic titles & prohibited wording) | `MISSING-06`–`08` | **NEW-07** (canonical terminology dictionary resolving `Variant` vs. type & legacy renames like `Command Upgrade` -> `PIC Upgrade`). |
| `REQ-05` (`S5-TC-017`–`020`: Duplicate prevention) | `MISSING-09`–`10` | **NEW-08** (dedup key must distinguish **bundled checks**, **multi-sector checks**, **base/fleet/variant scope**, and **re-test attempts with `different_checker`** — avoiding false dedup of legitimate second attempts or distinct fleet checks!). |
| `REQ-06` (`S5-TC-021`–`025`: `Overdue` / `Today` / `Coming Next` / `On Hold` views) | `MISSING-11`–`13` | **NEW-09** (expiry-math modes: `exact_date`, `base_month_end`, `first_of_nth_month`, early-renewal preservation, event-based reset), **NEW-10** (scheduling cutoff `6th`, daily/rest/landing caps & device `MMIL`/`ADL`/`SMEL` `On Hold` triggers), **NEW-11** (post-session `72h` doc-submission SLA). |
| `REQ-07` (`S5-TC-026`–`030`: Evidence states) | `MISSING-14`–`15` | **NEW-12** (digital-ID vs. wet-signature evidence validation + `Confidential Report` non-substitution), **NEW-13** (`Statement Letter` lost-record replacement provenance), **NEW-14** (task-level partial credit vs. all-or-nothing evaluation & e-learning eval flag). |
| `REQ-08` (`S5-TC-031`–`034`: Legacy vs. new generator) | `MISSING-16`–`17` | **NEW-15** (external rostering/`AVIENT`-style dual-source sync boundary & duplicate-reminder risk during cutover). |
| `REQ-09` (`S5-TC-035`–`038`: History & audit preservation) | `MISSING-18` | **NEW-16** (per-record retention policy engine, immutable reports w/ senior-approved retraction, dual storage/backups & appeal **grade lock**). |
| `REQ-10` (`S5-TC-039`–`042`: Human approval gating) | `MISSING-19`–`20` | **NEW-17** (`CoI` hard blocks, exam-role separation, multi-stage authority approval & `TRB`/cooling-off locks). |

---

## 2. Genuinely New Requirements, Gaps & Corrections for Claude

### Category A — Task Generation, Rule Engine & Data-Model Gaps
1. **`NEW-01` — Upstream Change-to-Requirement Pipeline (`REQ-01`, `MISSING-02`):** Manuals reveal that confirmed training requirements originate not only from periodic expiries, but from structured fleet/mod/route/system/policy triggers (`REF-JA` `2.7.6`, `PDF p. 189`) and monthly supplements (`0.1.4`, `PDF p. 46`). *Gap:* Data model needs a `requirement_source_type` (`periodic_currency`, `lapse_requal`, `remediation`, `change_trigger`, `initial_upgrade`, `external_audit`) plus rule-level `effective_from` / `revision_ref` (mirroring mixed page revisions across all three manuals).
2. **`NEW-02` — Cyclic Syllabus Terms & Lapse Step-Functions (`REQ-01`, `REQ-06`):** `REF-JA` uses 3-year rolling Terms `A–F` (prohibiting Term `D` check during Term `C`, `PDF p. 417`) and multi-tier lapse matrices (Pilots `30–90d` to `>36m`; FD `3–6m` to `>60m`). *Gap:* Task Generator cannot treat every requirement as a flat `interval_months` integer; it needs optional `term_calendar_ref` and `lapse_bracket_table`.
3. **`NEW-03` — Contradictory-Rule / Draft-Policy Ingestion Gate (`REQ-01`, `REQ-10`):** Every inspected manual had internal contradictions or incomplete data (`REF-JA` e-learning eval, DGR retention, CRM Fac validity; `REF-LA` missing day on `I5 R6` effective date & blank FOO matrix cells; `REF-BT` `Variant` conflict). *Correction/New Control:* Rule ingestion should enforce a **policy validation state** (`draft` / `conflict_flagged` / `approved_active`). Task generation must refuse to run against `conflict_flagged` or `blank_interval` rules.
4. **`NEW-07` — Canonical Terminology & Alias Table (`REQ-03`, `REQ-04`, `MISSING-06`):** Because `formatTaskTitle()` enforces deterministic titles, cross-manual conflicts like `Variant` (`REF-BT` `0.8` vs. `REF-JA` `3.8.4`) and legacy-to-new renames (`Command Upgrade` -> `PIC Upgrade` in `REF-JA` `T30/T31`) risk silently generating ambiguous or wrong titles. *Gap:* Add an approved glossary/alias registry fed into `formatTaskTitle()` so titles never pull raw deprecated labels.
5. **`NEW-08` — Dedup Key Granularity Correction (`REQ-05`, `MISSING-09`):** Comparative evidence reveals **four cases where a naive `(person_id, course_code, due_month)` dedup key breaks**:
   - **Re-tests / repeat attempts** (e.g., failed 1st check -> mandatory 2nd attempt w/ different checker, `REF-LA` `1.4.8` / `5.2.8`).
   - **Multi-sector checks** (e.g., Line Route Check = `2` sectors PF+PM within `7d`, `REF-JA` `5.3.5`; `10` PIC Route Checks by `>=2` DEs, `3.7.4`).
   - **Bundled child checks** (e.g., `Door Ops T20` completed alongside Annual Line Check, `REF-JA` `2.7.4.4`).
   - **Fleet/variant/seat-specific checks** (`LHS` vs `RHS` seat-specific PPC/RHS check, `REF-JA` `4.1.2`, `5.3.1`).
   *Recommendation:* Ensure `MISSING-09` includes `attempt_seq`, `seat_position`, `fleet_or_type_scope`, `term_id`, and `parent_bundle_id` where applicable.

### Category B — Ownership, Scheduling & Operational Gating
6. **`NEW-04` — Multi-Base & Dual-Role Instructor Pool (`REQ-02`, `MISSING-05`):** `REF-BT` `1.1.8` (`PDF pp. 27–29`) shows instructors scoped by **base (`RIX`/`VNO`)**, **role (`FC`/`CC`)**, **fleet (`F-50`/`B737`)**, and **special endorsement (`*` practical Line Check)**. Some subjects have **1 person per base (`SPOF`)**. *Gap:* Department-level task ownership & assignment validation must check `(base, fleet, staff_family, endorsement)` — and surface `SPOF`/zero-coverage warnings (e.g., `VNO` has zero `TRI`/`F-50` Line Captains).
7. **`NEW-05` — Joint Sessions & Cross-Department Ownership (`REQ-02`):** `Joint CRM` (`q2y`) and `Joint SEP` (`q3y`) (`REF-JA` `PDF pp. 310, 406`) require coordinating multiple departments (`Flight Crew` + `Cabin Crew` + `FOO`/Maintenance) into one event without duplicating or dropping individual credit.
8. **`NEW-06` — Acting-Role Delegation (`REQ-02`, `REQ-10`, `MISSING-20`):** Extended-absence delegation (`REF-JA` `1.2.x` Notes; `REF-BT` `1.1.1`) means approval & ownership queues need time-bounded `delegate_user_id` + `handover_ref` without mutating permanent role ownership.
9. **`NEW-09` — Plug-In Expiry Date Math (`REQ-06`, `MISSING-11`–`12`):** `S5-TC-021`–`025` assume a known due-date cutoff, but comparative manuals prove **at least four distinct expiry algorithms** exist: exact Gregorian date (`REF-JA`), base-month end (`REF-LA`), **1st day of 13th month** (`REF-LA` FA/FOO), and early-renewal original-expiry preservation (`2m`/`3m`), plus event-driven resets (`medical`/`BA` grounding). *Gap:* Future executable tests must parameterize the expiry calculator across leap years, month-end dates (`Jan 31`, `Feb 28/29`), and 1st-of-13th-month boundaries.
10. **`NEW-10` — Scheduling Constraints & `On Hold` Domain Causes (`REQ-06`, `MISSING-13`):** Beyond generic holds, manuals define concrete operational hold/block triggers: **device/sim cert expired** (immediate halt, `REF-JA` `Sec 0 Ch 2.3`), **blocking `MMIL`/`ADL`/`SMEL` defect**, **monthly request cutoff (`6th`)**, **1 sim/day**, **13h rest incl. travel**, **max 8h/24h sim**, **4 landings/FDL**, **2d dispatch removal after fail (`REF-LA` `5.2.8`)**, and **trainer cooling-off (`3m/12m/3y`)**. *Correction/Extension:* Extend `MISSING-13` hold-reason taxonomy with structured reason codes & expiry-impact flags (does hold pause regulatory expiry? usually **no**!).
11. **`NEW-11` — Post-Session Documentation SLA (`REQ-06`, `REQ-07`):** `REF-JA` `2.7.26` (`PDF p. 199`) enforces a **72-hour post-training submission SLA**. Completed sessions without submitted forms should transition to a distinct `awaiting_evidence` / `evidence_sla_overdue` state rather than silently staying `Coming Next` or falsely `Complete`.

### Category C — Evidence, Assessment, Integrity & Security
12. **`NEW-12` — Evidence Attestation Modes & Non-Substituting Reports (`REQ-07`, `MISSING-14`):** Support distinct flags for `authenticated_digital_id` (no wet signature needed in system per `REF-LA` `D.02.02`), `digital_signature`, and `wet_signature_scan`. Explicitly mark **`Confidential Report`** (`REF-JA` `2.8.3`) as **`is_qualifying_evidence: false`** so it can *never* satisfy completion rules.
13. **`NEW-13` — Lost-Record `Statement Letter` Provenance (`REQ-07`, `REQ-09`, `MISSING-14`–`15`, `MISSING-18`):** `REF-LA` `1.8.7` (`PDF p. 46`) introduces a formal replacement artifact for legitimately lost records (flood/fire/cybercrime/malfunction). *Gap:* Evidence schema must distinguish **primary records** from **approved replacement Statement Letters** (carrying loss-cause, investigation ref, re-check ref, approver role, and signed doc link).
14. **`NEW-14` — Task-Level Partial Credit & E-Learning Eval Flag (`REQ-07`, `REQ-01`):** `REF-LA` `1.4.13.2` (FA partial credit on failed check) vs `1.4.13.3` (FOO all-or-nothing) requires **item/task-level evidence** inside a parent check — not solely a single pass/fail boolean. Similarly, separate `remote_delivery_allowed` from `remote_evaluation_allowed` to guard against `REF-JA` `2.6.6` vs. `5.2.1` contradictions.
15. **`NEW-15` — External Rostering Dual-Source Risk (`REQ-08`, `MISSING-16`–`17`):** Beyond new-vs-legacy Y-FORMS task generators, `REF-JA` (`2.2`, `AVIENT`) highlights that **external crew-rostering systems also track expiries and emit reminders**. Integration cutover must establish a single authoritative owner for due-date calculation and task/reminder emission to prevent conflicting alerts.
16. **`NEW-16` — Retention Engine, Report Immutability & Appeal Grade Lock (`REQ-09`, `MISSING-18`):**
    - Records require **policy-driven retention metadata** (covering `emp+duration`, `latest_activity+3y`, `last N records`, `permanent_initial_hire`), plus archival/backup audit hooks.
    - Submitted assessments must be **immutable**; retraction/amendment requires elevated Post Holder/VP approval + reason code.
    - Appeal/grievance resolution (`REF-JA` `2.9.9(c)`, `2.10.14.10`) must enforce an **immutable overall-grade lock** — recording outcome separately rather than overwriting historical grades.
17. **`NEW-17` — Assignment-Time `CoI` & Multi-Stage Approval Gates (`REQ-10`, `MISSING-19`–`20`):**
    - Enforce `CoI` rules at **task-assignment time** (not just post-hoc audit): trainer != checker on culminating check; different checker on re-test; no consecutive annual line checks; kin/blood-relative conflict; concurrent `DE`/`TRI` isolation; exam author/invigilator/evaluator separation.
    - Support **two-tier approval** (internal management + external authority acceptance/approval) for examiners/instructors and **immutable cooling-off locks** (`TRB` termination -> `1y/2y/3y/4y/barred`).

---

## 3. Recommended Additional Future Test Categories (Post-`MISSING-01`–`20`, When Unblocked)

*(Do NOT add to `S5_QA_TEST_PLAN.md` yet — propose to Claude & ChatGPT for Stage S5 v2 or Stage S6+ scope.)*
- **`EXT-COI`:** Assignment-engine rejection tests for trainer-as-checker, same-checker re-test, consecutive annual line checks, kin conflict, concurrent `DE`/`TRI`, and exam-role collision.
- **`EXT-DATE`:** Boundary tests across `exact_date`, `base_month_end`, `first_of_13th_month`, leap-day (`Feb 29`), early-renewal preservation (`2m`/`3m`), and grounding/BA reset.
- **`EXT-SIM`:** Task hold/blocking tests for expired sim/device cert, blocking `MMIL`/`ADL`/`SMEL` item, and trainer override audit trail.
- **`EXT-EVD`:** `Confidential Report` non-substitution, digital-ID vs. wet-sig enforcement, `Statement Letter` replacement provenance, `72h` doc-SLA breach transition, and FA-style partial-credit task carryover.
- **`EXT-GOV`:** Rule-table contradiction rejection (`conflict_flagged` / blank interval), acting-role delegation expiry, appeal **grade-lock** enforcement, `SPOF` instructor-pool warning, and legacy/rostering single-writer cutover.

---

## 4. Prioritized Action Items for Claude (Integration Owner)
1. **Resolve Policy Inputs Before Coding Rules:** Hold off hardcoding any interval, pass mark, expiry anchor, or `Variant` meaning until Yemenia's approved OM-D / directives are provided (especially `AVSEC`, `SMS`, `FOO` intervals, `e-learning evaluation`, and `DGR` retention).
2. **Expand `MISSING-09`, `MISSING-13`, `MISSING-14`, `MISSING-18`, `MISSING-20` Designs:** Incorporate `NEW-08` (dedup key granularity), `NEW-10` (hold taxonomy), `NEW-12`/`NEW-13` (evidence attestation & Statement Letter), `NEW-16` (retention + grade lock), and `NEW-17` (`CoI` + authority approval) when defining actual Y-FORMS interfaces.
3. **Keep This Workspace Isolated:** Do **not** merge or implement any task-generator logic from these research notes directly into production without ChatGPT acceptance review and confirmed production interface contracts.
4. **Update Synthetic Fixtures Later:** Once `MISSING-01`–`20` are supplied, add synthetic fixtures covering `NEW-01`–`NEW-17` (strictly synthetic IDs — zero real airline personnel data).
