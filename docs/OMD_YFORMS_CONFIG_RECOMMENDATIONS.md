# Y-FORMS — Candidate Configuration Recommendations (Deliverable D)

**Document ID:** `YFORMS-OMD-CFG-001`  
**Status:** **`CANDIDATE / PENDING YEMENIA POLICY`** — **Zero** items below are approved Yemenia policy or universal aviation requirements. Every parameter, workflow, role, and rule is derived as a *configurable design option* from comparative evidence in `REF-LA`, `REF-JA`, and `REF-BT` (see `/docs/OMD_COMPARATIVE_GOVERNANCE_MATRIX.md`).  
**Constraint Notice:** This document does **not** invent production Y-FORMS schemas or APIs and does **not** implement the task generator.

---

## 1. Configurable Calendar, Validity & Expiry Engine Parameters

| Candidate Parameter | Supported Modes / Options | Comparative Evidence | Status |
| :--- | :--- | :--- | :---: |
| `expiry_calculation_mode` | `exact_date` \| `base_month_end` \| `first_of_nth_month` | `REF-JA` `0.4` (`PDF p. 61`); `REF-LA` `D.01.02` (`PDF pp. 21, 25`), `1.4.2` (`PDF p. 34`), `D.05.02` (`PDF p. 201`) | Candidate / Pending Yemenia Policy |
| `early_renewal_window` | Per-requirement `months_before_expiry` (e.g., `2m` PPC/IR, `3m` Ground/SEP/CRM/DGR, or centered 3-month eligibility period `prev/base/next`) + `preserve_original_expiry: boolean` | `REF-JA` `2.4.1` (`PDF pp. 172, 176`), `7.4` (`PDF p. 449`); `REF-LA` `PDF p. 22` | Candidate / Pending Yemenia Policy |
| `reset_on_event_triggers` | Configurable event types that reset validity clocks (e.g., `medical_grounding`, `ba_test_positive`, `extended_leave`) | `REF-JA` `2.4.2` (`PDF p. 176`) | Candidate / Pending Yemenia Policy |
| `recurrent_intervals` | Per `(staff_family, fleet, requirement_code)`: interval months (`6`, `12`, `24`, `36`, `60`, or tiered by proficiency level e.g. `ELP L4/L5/L6`) — **must resolve AVSEC (`12m` vs `24m`), SMS (`12m` vs `24m`), FOO PBN/De-icing (`3y` vs `12m`), ELP (`2y` vs `3y/6y/none`)** | `REF-LA` `PDF pp. 34, 193–194, 221`; `REF-JA` `PDF pp. 172–176, 320, 448, 462` | Candidate / Pending Yemenia Policy |
| `type_variant_equivalence` | Explicit mapping table: `same_type_variant_shared_credit` vs `separate_type_rating_required` | **Conflict:** `REF-BT` `0.8` (`PDF p. 17`) vs `REF-JA` `3.8.4` (`PDF p. 269`) | Candidate / Pending Yemenia Policy |
| `cyclic_syllabus_terms` | Rolling multi-year term calendar (e.g., 6 half-year Terms `A–F` over 3 yrs); `allow_cross_term_substitution: boolean` | `REF-JA` `5.4.2–5.5.1` (`PDF pp. 412–417`) | Candidate / Pending Yemenia Policy |
| `bundled_and_joint_rules` | Define parent-child bundled checks (e.g., `Door Ops` bundled with `Annual Line Check`), multi-sector completion spans (e.g., `2 sectors PF+PM within 7 days`), and cross-department joint-session cadences (`Joint CRM`, `Joint SEP`) | `REF-JA` `2.7.4.4` (`PDF p. 188`), `5.3.5` (`PDF p. 411`), `4.1.1.4.1` (`PDF p. 310`), `5.2.4.1` (`PDF p. 406`) | Candidate / Pending Yemenia Policy |
| `lapse_requalification_matrix` | Step-function brackets mapping `days_or_months_inactive` -> required ground/sim/SLF/OJT/check package (separate tables for FC vs FOO) | `REF-JA` `5.8.2` (`PDF pp. 421–422`), `Sec 3 1.9.4–1.10.3` (`PDF pp. 511–518`); `REF-LA` `1.4.3` (`PDF p. 34`) | Candidate / Pending Yemenia Policy |
| `authority_extension_cap` | Optional max temporary extension days with mandatory external-authority approval reference (e.g., DE std check max `30d`) | `REF-JA` `1.2.9.2` (`PDF p. 126`) | Candidate / Pending Yemenia Policy |

---

## 2. Configurable Roles, Permissions & Separation-of-Duties (RBAC / CoI)

| Candidate Area | Configurable Design | Comparative Evidence | Status |
| :--- | :--- | :--- | :---: |
| **Personnel & Role Taxonomy** | Extensible families (`Flight Crew`, `Cabin Crew`, `FOO/DSP`, `FOA`, `MCC`, `Ground Personnel`, `Trainers`, `Checkers/Examiners`, `Management Post-Holders`) + **multi-base assignment** + dual-role endorsements (e.g., CC Line Instructor + `*` practical Line Check flag) | `REF-BT` `1.1.6, 1.1.8` (`PDF pp. 25, 27–29`); `REF-JA` `Sec 0 Ch 1` (`PDF pp. 65–89`), `Sec 3 1.13` (`PDF p. 521`); `REF-LA` `D.02.02–07` (`PDF pp. 54–55, 84`) | Candidate / Pending Yemenia Policy |
| **Trainer/Checker Qualification Clocks** | Track *independently*: (a) appointment validity, (b) standardization check due, (c) refresher due, (d) minimum activity count (e.g., checks/yr or 6m recency), (e) base/fleet scope | `REF-JA` `1.2.7, 1.2.9.2, 1.3.5, 1.4.5, 1.7.2.5, 1.8.3–4` (`PDF pp. 123, 126, 138, 147, 156, 160`); `REF-BT` `1.1.8` (`PDF pp. 27–29`) | Candidate / Pending Yemenia Policy |
| **Conflict-of-Interest (`CoI`) Ruleset** | Configurable hard/soft assignment blocks: (1) trainer != checker on culminating check; (2) failed 1st check -> different checker on re-test; (3) no consecutive annual line checks by same checker; (4) kin/blood-relative block; (5) concurrent `DE`/`TRI` role isolation; (6) exception allow-list (e.g., SPOT/recency) | `REF-LA` `1.4.8` (`PDF p. 36`); `REF-JA` `1.2.2, 1.5, 2.7.13, 2.10.13.7, 5.3.1(b)` (`PDF pp. 117, 150, 195, 235, 408`) | Candidate / Pending Yemenia Policy |
| **Exam-Security Role Separation** | Optional separated roles for `question_bank_author` (2-person rule), `verifier`, `invigilator`, `evaluator`, with blind candidate-code detachment | `REF-JA` `2.10.13.5` (`PDF pp. 229–234`) | Candidate / Pending Yemenia Policy |
| **Acting-Role Delegation** | Time-bounded proxy delegation for Post Holder / Manager roles with handover note and audit attribution (`acting_for_role_id`) | `REF-JA` `1.2.2–4, 1.2.9, 1.2.15–16` (`PDF pp. 70, 72, 76, 81–82`); `REF-BT` `1.1.1` (`PDF p. 22`) | Candidate / Pending Yemenia Policy |
| **Single-Point-of-Failure (`SPOF`) Threshold** | Alert when active qualified instructors/checkers per `(base, fleet, subject)` fall at or below configured minimum (e.g., `<= 1`) | `REF-BT` `1.1.8` (`PDF pp. 27–29`, 1 person covering DGR/Security at `RIX`/`VNO`) | Candidate / Pending Yemenia Policy |
| **Trainer Change Control** | Disallow trainee self-selection of trainer; cap trainer swaps per course/phase (e.g., `max_trainer_changes = 3`) with manager override | `REF-LA` `1.4.9` (`PDF p. 36`); `REF-JA` `2.7.13 Note, 2.10.14.8` (`PDF pp. 195, 239`) | Candidate / Pending Yemenia Policy |

---

## 3. Configurable Workflows & Approval Chains

| Workflow | Candidate States & Gates | Comparative Evidence | Status |
| :--- | :--- | :--- | :---: |
| **Instructor / Examiner Appointment** | `Nominated` -> `Internal Review` -> `Management Acceptance` -> `External Authority Approval / Acceptance List` -> `Active` -> `Suspended/Withdrawn` -> `Reinstated` | `REF-BT` `1.1.7` (`PDF p. 26`); `REF-JA` `1.2.3, 1.2.10, 1.3.1, 1.4.1` (`PDF pp. 118–119, 127–131, 143`) | Candidate / Pending Yemenia Policy |
| **Program / Manual Change Trigger** | 5-step flow: `Trigger Logged` (fleet/mod/route/system/policy) -> `TNA/Objectives` -> `Syllabus Draft` -> `OM-D + Authority Approval` -> `Confirmed Training Requirements` -> `Completion & Qual Update` | `REF-JA` `2.7.6` (`PDF p. 189`), `0.2.1` (`PDF p. 50`); `REF-LA` `1.1` (`PDF p. 19`, 30-day petition window) | Candidate / Pending Yemenia Policy |
| **Failure Remediation & Escalation** | Configurable attempt caps -> corrective training (% cap or hours) -> re-check (`different_checker`) -> `TDR / Result Meeting` -> `TRB / CRB` -> `Cooling-Off Lock` or `Termination/Reconsideration` | `REF-LA` `3.16, 4.02, 5.2.8` (`PDF pp. 155–157, 170, 203`); `REF-JA` `2.7.8, 2.9.2.5–6, 2.9.4–6` (`PDF pp. 190, 209, 212, 217–218`) | Candidate / Pending Yemenia Policy |
| **Appeal & Grievance (with Grade Lock)** | Time-boxed filing window (e.g., `7 days`); independent review route; **immutable overall grade** (outcome appended separately; exception requires named senior sign-off + rationale) | `REF-JA` `2.9.8–9, 2.10.14.10` (`PDF pp. 220, 240`) | Candidate / Pending Yemenia Policy |
| **Lost-Record Recovery (`Statement Letter`)** | `Loss Reported (force majeure/cyber/malfunction)` -> `Investigation` -> `Optional Re-check` -> `Senior Ops/DFO Approval` -> `Signed Statement Letter` linked as replacement provenance | `REF-LA` `1.8.7` (`PDF p. 46`) | Candidate / Pending Yemenia Policy |
| **Subcontractor / External ATO Approval** | `Vendor Evaluated` -> `Authority Approval Verified` -> `Audit Scope / Exclusions Logged` -> `Dry/Wet Lease Mode` -> `Active` -> `Periodic Surveillance` | `REF-LA` `1.9` (`PDF p. 47`); `REF-JA` `Sec 0 Ch 2.4.1, 2.9, 2.7.14` (`PDF pp. 96, 106, 195–196`); `REF-BT` `0.2, 1.1.7(e)` (`PDF pp. 6, 26`) | Candidate / Pending Yemenia Policy |

---

## 4. Configurable Scheduling, Delivery & Facility Constraints

| Candidate Parameter | Description | Comparative Evidence | Status |
| :--- | :--- | :--- | :---: |
| `monthly_request_cutoff_day` | Planning cutoff for crew training-date requests (e.g., `6th` of preceding month) | `REF-JA` `2.7.21` (`PDF p. 198`) | Candidate / Pending Yemenia Policy |
| `session_and_duty_caps` | `max_sim_sessions_per_cal_day`, `max_trainer_sim_hours_24h` (+ mutual-consent threshold), `min_rest_hours_incl_travel`, `max_landings_per_fdl`, `max_pic_route_checks_per_day`, `max_ground_hours_day_week`, `max_class_size` (tech vs non-tech), `trainee_instructor_ratio` | `REF-JA` `2.7.4.3, 2.7.5.1, 2.7.9, 2.7.11.1, 2.7.29, 2.10.12.1, 3.7.4, 3.13, Sec 3 1.4, 1.22.5` | Candidate / Pending Yemenia Policy |
| `post_session_doc_sla_hours` | Submission deadline after session end (e.g., `72h`) with escalation flag (e.g., LWOP review trigger — external HR action) | `REF-JA` `2.7.26` (`PDF p. 199`) | Candidate / Pending Yemenia Policy |
| `remote_delivery_and_eval_flags` | Separate booleans per course: `allow_elearning_delivery` and `allow_elearning_evaluation` (avoiding `REF-JA` `2.6.6` vs `5.2.1` conflict) | `REF-JA` `2.6.6, 5.2.1, 5.10–11, 8.2.4.5`; `REF-LA` `1.5.4–5, 5.2.9` | Candidate / Pending Yemenia Policy |
| `device_serviceability_gate` | Track `authority_cert_expiry` (hard stop on expiry), `MMIL`/`ADL`/`SMEL` open defects mapped to affected exercises, daily functional check log, and `trainer_discretion_override` record | `REF-LA` `1.8.2, App 3.A` (`PDF pp. 44, 245`); `REF-JA` `Sec 0 Ch 2.3, 2.7.11.2–3` (`PDF pp. 95, 192–193`) | Candidate / Pending Yemenia Policy |
| `external_rostering_sync` | Interface contract flag for joint validity monitoring & office-duty-hour FDT feed (e.g., `AVIENT`-style integration) | `REF-JA` `0.1.6, 1.2.3, 2.2, 4.1.9.7` (`PDF pp. 48, 71, 170, 346`) | Candidate / Pending Yemenia Policy |

---

## 5. Configurable Assessment, Recordkeeping, Retention & Reporting

| Candidate Area | Configurable Parameters / Controls | Comparative Evidence | Status |
| :--- | :--- | :--- | :---: |
| **Assessment Scoring Rules** | `pass_mark_pct` (`70%` / `80%` / custom), `question_pool_size` vs `attempt_count`, `negative_marking_penalty`, `time_limit_minutes`, `min_item_grade` (e.g., no grade `< 2`), `distinct_retest_paper: boolean` | `REF-JA` `2.9.2.1, 2.10.13.5–6, 5.2.1, 5.8.3, 7.2.4, 8.2.4.5/8.2.5, Sec 3 1.3.1`; `REF-LA` `PDF pp. 154, 203` | Candidate / Pending Yemenia Policy |
| **Partial-Credit vs. All-or-Nothing** | Per assessment type: `allow_partial_task_credit: boolean` + `retest_failed_tasks_only` + optional `duty_removal_cooling_days` (e.g., `2d` for FOO) | `REF-LA` `1.4.13.2–3` (`PDF p. 38`), `5.2.8` (`PDF p. 203`) | Candidate / Pending Yemenia Policy |
| **Evidence Attestation Mode** | Per record/form type: `authenticated_digital_id` (no wet sig required) \| `digital_signature` \| `wet_signature_scan` \| `replacement_statement_letter` | `REF-LA` `D.02.02` (`PDF p. 53`), `1.8.7` (`PDF p. 46`); `REF-JA` `2.10.13.3` (`PDF p. 227`), `2.7.30.5` (`PDF p. 202`) | Candidate / Pending Yemenia Policy |
| **Confidential Report Separation** | Store `Confidential Report` as **supplementary linked artifact** with restricted RBAC — **never counts as satisfaction of primary training/check form** | `REF-JA` `2.8.3` (`PDF pp. 203–204`) | Candidate / Pending Yemenia Policy |
| **Record Retention Policy Engine** | Per `(staff_family, record_category)`: `duration_months`, `duration_anchor` (`latest_activity` \| `employment_end` \| `exam_date`), `min_last_n_records`, `permanent_initial_hire: boolean` | `REF-LA` `1.8.5` (`PDF p. 45`); `REF-JA` `2.3.2, 2.10.13.5, 7.5, Sec 3 1.21` (`PDF pp. 171, 232, 450, 535`) | Candidate / Pending Yemenia Policy |
| **Immutability, Backups & Access Control** | Append-only records; edits/retractions require senior approval (e.g., Post Holder/VP); restricted read roles (Ops Mgmt, QA, Authority Inspectors, trainee copy on formal request); dual storage / scheduled backup verification | `REF-LA` `1.8.5` (`PDF p. 45`, Dossier + `LAIPD`); `REF-JA` `2.3.1, 2.3.3, 2.7.3` (`PDF pp. 171, 184`) | Candidate / Pending Yemenia Policy |
| **Controlled Export Watermarking** | Auto-apply `"UNCONTROLLED COPY"` / `"FOR TRAINING PURPOSES ONLY"` + manual revision metadata on PDF/print exports | `REF-JA` `0.2.5` (`PDF p. 51`); `REF-LA` `1.1` (`PDF pp. 19–20`) | Candidate / Pending Yemenia Policy |
| **QA & Oversight Reporting Pack** | Configurable reports: failure rates, trainee/trend analysis, instructor/checker activity & utilization (incl. `"no checks/tests conducted this month"`), planned/no-notice `TPO` observations, quarterly/semester synthesis, `TRB/CRB` outcomes, manual internal-consistency audit | `REF-LA` `1.8.6` (`PDF p. 46`); `REF-JA` `1.2.9.2, 2.6.1, 2.7.3–4` (`PDF pp. 98–104, 126`) | Candidate / Pending Yemenia Policy |
