# Y-FORMS Stage S8 — Post-Development Review Package

- **Package ID**: `YFORMS-S8-REVIEW-001`
- **Module**: `src/modules/s8-reporting/` (`status: 'draft-unverified'`)
- **For**: **Claude** (Sole Production Integrator) & **ChatGPT** (Technical Supervisor / Acceptance Authority)
- **Canonical Protection Confirmed**: Zero edits to `qa/s4/production/yforms_crew_ui_build.html`, `qa/s4/S4_CONTRACTS_FOR_GEMINI.md`, `qa/s4/*`, `src/contracts/module.contract.ts`, `src/modules/_template/index.ts`, database schemas, migrations, or RBAC permissions.

---

## 1. Module Summary & Architecture

- **Purpose**: Provides a standalone, read-only Operational Intelligence and Reporting workspace for Y-FORMS covering all 9 operational domains:
  1. Crew training & qualification status
  2. Expiring & expired qualifications (`<=0d`, `1–30d`, `31–60d`, `61–90d`, `90+d`)
  3. Outstanding departmental tasks & overdue work
  4. Training programme completion & progress
  5. Instructor & examiner workload
  6. Training sessions & simulator/classroom utilisation (`FSS_Simulator`, `VACBI`, `Classroom`) + pending external `fssReqs`
  7. Assessment results, failures & remedial training queue
  8. Missing evidence, unverified/rejected uploads, pending `qualStates` approvals & orphaned crew links
  9. Department workload & operational bottlenecks
- **UI & Design System Compliance**:
  - Built using React 19 + Tailwind CSS v4 with canonical Yemenia Navy (`#0A1E46`) and Red (`#D71920`) accents, crisp `1px solid #E2E8F0` hairline surfaces, Apple macOS-inspired split navigation, tabular numerals (`IBM Plex Mono` / `tabular-nums`), zero static badge pills on metadata, and zero dependencies added beyond existing `package.json`.
  - **Responsive Layouts**: Built-in `Desktop 1440px` (`xl:grid-cols-[248px_1fr]`), `iPad 820px` (compact horizontal domain rail + full tables), and `iPhone 390px` (stacked key/value table cards preventing horizontal overflow) with both real CSS media breakpoints and an interactive viewport switcher.
  - **Bidirectional Localisation**: Complete **English (`LTR`)** ↔ **Arabic (`RTL`)** switching via logical CSS properties (`text-start`, `ps-`, `ms-`, `border-e`) and synced `<html dir="rtl|ltr" lang="ar|en">`.
  - **Resilience & Provenance States**: Interactive mode switcher (`Synthetic Demo`, `Live-Partial (Missing S4/S5)`, `Loading`, `Empty`, `Error`) guarantees synthetic metrics remain clearly labeled (`_synthetic: true`) and incomplete live snapshots surface `"Data unavailable"` paired with explicit missing dependencies.

---

## 2. Public Interface & Deliverables Inventory

- **Contracts**: `src/contracts/s8-reporting.contract.ts` (`S8InputDataset`, `S8FilterState`, `S8ReportSnapshot`, `S8MetricDependencyNotice`)
- **Pure Logic & Localization**:
  - `src/modules/s8-reporting/adapter.ts` (`normalizeYFormsSnapshot`, `isValidIsoDate`)
  - `src/modules/s8-reporting/engine.ts` (`computeS8Report`, `buildCsvDocument`, `escapeCsvCell`, `getTaskDueState`, `formatS8TaskWorkspaceHeadline`)
  - `src/modules/s8-reporting/i18n.ts` (`S8_I18N`)
- **Reusable UI Components** (`src/modules/s8-reporting/components/`):
  - `S8KpiStrip.tsx`, `S8BarChart.tsx`, `S8DataTable.tsx`, `S8FilterBar.tsx`, `S8StateNotice.tsx`, `S8DrillDownDrawer.tsx`
- **Workspace & Mount**: `src/modules/s8-reporting/S8ReportingWorkspace.tsx`, `src/modules/s8-reporting/index.ts`, `src/App.tsx`
- **Synthetic Dataset & Automated Tests**: `src/fixtures/s8.reporting.synthetic.json`, `tests/s8-reporting.test.mjs`
- **Documentation**: `docs/S8_INTEGRATION_GUIDE.md`, `docs/S8_TEST_EXECUTION_REPORT.md`, `docs/S8_POST_DEVELOPMENT_REVIEW_PACKAGE.md`

---

## 3. Synthetic Data, Task-Title Standard & Security Checklist (`HANDOFF`)

- [x] Uses only synthetic fixtures (`_synthetic: true`, `_compatibility: "unverified-placeholder"`, `SYN-*` IDs, `@synthetic.yemenia-qa.invalid` domains) with realistic fictional full names and ranks
- [x] All 12 sample task titles comply with the Y-FORMS Training Generator standard (observable actionable verb + specific deliverable + subject + crew rank/name where applicable; zero `SYN-*` IDs, zero `"renew"` qualification phrasing, and status/department/due date kept strictly as separate metadata)
- [x] Preserves concise short task-list rows vs. the detailed bilingual task workspace (`formatS8TaskWorkspaceHeadline` + structured deliverable/crew/metadata breakdown)
- [x] Contains zero real crew PII, credentials, tokens, API keys, or secrets
- [x] Contains zero invented Yemenia policies or unverified regulatory defaults
- [x] Zero canonical files (`qa/s4/*`), DB schemas, migrations, or RBAC rules modified
- [x] CSV export guards against spreadsheet formula injection (`escapeCsvCell`)

---

## 4. Known Integration Risks & Unverified Assumptions for Claude

1. **Unfinished Canonical Collections (`S4`/`S5`)**: `programmes` (`2` mentions in `yforms_crew_ui_build.html`), `restrictions`, `venues.capacity`, `rooms.dailyAvailableHours`, and `S5` SLA/`gradeLocked` fields are absent or unpopulated in live `Store._db()`. Live mode displays `"Data unavailable"` on those metrics until populated.
2. **S4 Evidence Rule Linkage (`L10151`)**: `YCrew.addTrainingEvidence` leaves `rule_id: ""`, separating verified training evidence from `YRules.evaluate()`. Live compliance relies on `trainingRecords[].evidence_ids -> evidence[].status === 'VERIFIED'`.
3. **Host CSP / Offline Font Fallback**: `index.html` links Google Fonts (`Plus Jakarta Sans`, `DM Sans`, `IBM Plex Sans Arabic`, `IBM Plex Mono`) with `system-ui` fallbacks if offline; Claude should inspect CSP headers before bundling into the single-file HTML if offline air-gapped operation is required.
4. **Physical Multi-Device Browser Walkthrough**: Automated Node tests (`25/25`), TypeScript lint, Vite production build, and SSR DOM rendering (`EN`/`AR`/`Live-Partial`) passed; visual verification on physical macOS/iPad/iPhone browsers remains for owner inspection via the live preview URL.
