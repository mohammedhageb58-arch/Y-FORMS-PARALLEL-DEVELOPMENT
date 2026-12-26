# Y-FORMS Stage S8 — Post-Development Review Package

- **Package ID**: `YFORMS-S8-REVIEW-003` (Task Workspace Usability & Crew Status Transparency Cycle)
- **Module**: `src/modules/s8-reporting/` (`status: 'draft-unverified'`)
- **For**: **Claude** (Sole Production Integrator) & **ChatGPT** (Technical Supervisor / Acceptance Authority)
- **Canonical Protection Confirmed**: Zero edits to `qa/s4/production/yforms_crew_ui_build.html`, `qa/s4/S4_CONTRACTS_FOR_GEMINI.md`, `qa/s4/*`, `src/contracts/module.contract.ts`, `src/modules/_template/index.ts`, database schemas, migrations, or RBAC permissions.

---

## 1. Module Summary & Architecture (10 Operational Domains)

- **Purpose**: Provides a strictly read-only, bilingual (`EN LTR` / `AR RTL`) Operational Intelligence and Reporting workspace for Y-FORMS covering 10 interconnected operational domains:
  1. **Executive Overview**: Cross-domain KPI summary, readiness breakdown, expiry profile, and department bottleneck overview.
  2. **Crew Qualifications**: Verified readiness status (`ELIGIBLE`, `EXPIRING_SOON`, `EXPIRED`, `AWAITING_EVIDENCE`, `INELIGIBLE`) with 100% count-to-item reconciliation, interactive filterable detail cards, all 7 lifecycle states (`EN`/`AR`), and explicit missing-evidence/next-action traceability.
  3. **Expiring & Expired**: Calendar-validated expiry buckets (`<=0d`, `1–30d`, `31–60d`, `61–90d`, `90+d`) with explicit `VERIFIED` vs. `LEGACY_UNVERIFIED` vs. `REJECTED` separation.
  4. **Tasks & Overdue**: Clean single-action tasks enriched with 4-tier Priority A–D Task Workspace (`Task Identity`, `Training Identification`, `Required Action & Evidence`, collapsed `Technical & Audit Details`) separating `Course`, `Class / Batch`, `Session`, `Training Date`, and `Task Deadline`.
  5. **Classes & Attendance (`sessions_attendance`)**: Multi-session class batch roll-ups (`A320-RG-26B1` vs. `A320-RG-27B1`) with clickable enrolled/full/partial/zero roster drill-downs, `Rescheduled` `originalDate` history, `Cancelled` session visibility + reasons, and honest missing-field flags.
  6. **Department Bottlenecks**: Cross-filtered open/overdue/on-hold backlog rankings with clickable deep links into filtered `Tasks & Overdue`.
  7. **Training Programmes**: Deduplicated cohort completion tracking with clickable member roster drill-downs (`COMPLETED` / `IN_PROGRESS` / `NOT_STARTED`).
  8. **Instructor & Examiner Workload**: Scheduled active hours (excluding cancelled sessions) + assessment evaluation counts (`Never emits fake "Unassigned" instructor rows`).
  9. **Resources & Simulators**: Room/simulator bay utilisation (`FSS_Simulator`, `VACBI`, `Classroom`) with explicit `dailyAvailableHours` guard + external `fssReqs` tracker.
  10. **Assessments & Evidence Gaps**: Assessment pass/fail/remedial queue + missing/unverified/rejected/orphan evidence audit with domain searchability (`REJECTED` matches `SYN-EV-10`).

---

## 2. Summary of Usability & Transparency Corrections (`YFORMS-S8-REVIEW-003`)

Full details are documented in **`docs/S8_AUDIT_FINDINGS_REGISTER.md`**. Key fixes implemented:

- **Task Workspace Information Architecture (`USAB-01`–`USAB-03`)**: Re-structured drawer into Priority A (Identity Grid), Priority B (Course, Course Identity, Class/Batch, Session, Training Date, Location, Instructor, Attendance), Priority C (Action Type, What Department Must Do, Expected Deliverable, Completion Evidence), and collapsed Priority D (`<details>` Technical IDs & Audit History); eliminated duplicated `Class`/`Session`/`Date` fallbacks and removed all `S4/S5`/host-callback developer text from operational UI.
- **Crew Status Item-Level Transparency (`USAB-04`, `USAB-05`)**: Reconciled `validItems + expiringSoonItems + expiredItems + pendingEvidenceCount === totalItems === items.length` for every crew member; added clickable count cells (`Crew Qualifications`, `Classes & Attendance`, `Training Programmes`, `Department Bottlenecks`) and interactive `summaryFilters` cards in `S8DrillDownDrawer`; prioritized exact `evidenceId`/`trainingRecordId` task links (`SYN-TSK-03` on `SYN-C02`'s `CRM` record).
- **Retained Audit Fixes (`AUD-01`–`AUD-10`)**: Non-expiry date filter preservation, 10-domain formula-safe CSV exports, `OVERDUE` partition consistency (`6`), multi-session attendance (`SYN-SES-01B`), reschedule/cancellation provenance (`SYN-SES-10`, `SYN-SES-12`), and full EN/AR dictionary parity.

---

## 3. Canonical Model Limitations Discovered

Inspection of canonical `/qa/s4/production/yforms_crew_ui_build.html` confirmed the canonical app currently lacks:
1. A native `db.classes[]` cohort/batch entity linking multi-session courses to distinct batches.
2. Per-session `attendedCrewIds[]` / `absentCrewIds[]` and `rescheduleHistory[]` / `originalDate` fields on `db.sessions[]` (only count `trainees` and separate `db.rosters[]` exist).
3. Native `department`, `classId`, `sessionId`, and `scopeType` foreign keys on `db.tasks[]`.
4. Standalone URL routes to Task Management (requiring a host-supplied `onNavigateToSource` callback).
5. Populated `db.programmes[]` cohorts, `rooms[].dailyAvailableHours`, and non-null `venues[].capacity`.

S8 surfaces `"Data unavailable"` and explicit dependency messages whenever live mode encounters any of these gaps—never guessing or substituting synthetic data.

---

## 4. Complete List of Changed Files & Protected File Confirmation

### Changed / Added Files (S8 Package Only)
- `src/contracts/s8-reporting.contract.ts`
- `src/fixtures/s8.reporting.synthetic.json`
- `src/modules/s8-reporting/index.ts`
- `src/modules/s8-reporting/adapter.ts`
- `src/modules/s8-reporting/engine.ts`
- `src/modules/s8-reporting/detailBuilders.ts` *(New in Cycle 3)*
- `src/modules/s8-reporting/i18n.ts`
- `src/modules/s8-reporting/S8ReportingWorkspace.tsx`
- `src/modules/s8-reporting/components/S8DataTable.tsx`
- `src/modules/s8-reporting/components/S8DrillDownDrawer.tsx`
- `src/modules/s8-reporting/components/S8FilterBar.tsx`
- `src/modules/s8-reporting/components/S8KpiStrip.tsx`
- `src/modules/s8-reporting/components/S8BarChart.tsx`
- `src/modules/s8-reporting/components/S8StateNotice.tsx`
- `src/App.tsx`, `src/index.css`, `index.html` (from initial S8 workspace setup; untouched in Cycles 2–3)
- `tests/s8-reporting.test.mjs`
- `docs/S8_AUDIT_FINDINGS_REGISTER.md`
- `docs/S8_INTEGRATION_GUIDE.md`
- `docs/S8_POST_DEVELOPMENT_REVIEW_PACKAGE.md`
- `docs/S8_TEST_EXECUTION_REPORT.md`

### Protected & Canonical Files Confirmed Untouched
- `qa/s4/production/yforms_crew_ui_build.html` — untouched
- `qa/s4/S4_CONTRACTS_FOR_GEMINI.md` and all `qa/s4/*` files — untouched
- `src/contracts/module.contract.ts` — untouched
- `src/modules/_template/index.ts` — untouched
- `tests/s4-fixture-integrity.test.mjs`, `tests/s5-fixture-integrity.test.mjs`, `tests/workspace-boundary.test.mjs` — untouched
- Database schemas, migrations, and RBAC/permissions — zero changes

---

## 5. Security & Hygiene Checklist & Environment Boundaries

- [x] Synthetic dataset strictly flagged `_synthetic: true`, `_compatibility: "unverified-placeholder"`, zero real crew PII, `.invalid` domains only
- [x] All 12 sample task titles comply with the Y-FORMS TG standard and Priority A–D 5-entity separation
- [x] CSV export protects all 10 domain exports with `escapeCsvCell` formula-injection neutralization
- [x] Zero canonical files, DB schemas, migrations, or RBAC rules modified
- **Environment Limitation 1 (Remote GitHub)**: Container lacks `.git` / GitHub network credentials; owner triggers synchronization via the AI Studio GitHub action.
- **Environment Limitation 2 (Headless Browser)**: Headless `chromium`/`playwright` binaries are absent in this Linux sandbox; `node --test` (`29/29 PASS`), `tsc --noEmit` (`PASS`), `vite build` (`PASS`), and Vite SSR DOM verification (`EN LTR`, `AR RTL`, `<details>` collapsed, `SYN-TSK-03`, `Capt. Mansoor Al-Qubati`, `live_partial`) passed, while physical Chrome/Safari click-through awaits owner inspection in preview.

