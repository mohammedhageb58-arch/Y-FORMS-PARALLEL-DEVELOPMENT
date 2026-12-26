# Y-FORMS Stage S8 — Test Execution Report & File Hash Manifest

- **Document ID**: `YFORMS-S8-TEST-003` (Task Workspace Usability & Crew Status Transparency Cycle)
- **Test Date**: `2026-12-26`
- **Workspace Status**: Isolated `draft-unverified` module (Canonical Y-FORMS HTML & QA files untouched)

---

## 1. Execution Summary (`Verified vs. Environment-Limited`)

| Verification Check | Method / Environment | Result | Scope & Explicit Distinction |
| :--- | :--- | :---: | :--- |
| **`npm test`** (`node --test tests/*.test.mjs`) | Automated Node.js `v22.24.0` test runner | **`29 / 29 PASS`** | `16` preserved baseline tests (`s4-fixture-integrity`, `s5-fixture-integrity`, `workspace-boundary`) + `13` S8 suites in `tests/s8-reporting.test.mjs` covering Task Workspace Priority A–D usability, 5-entity separation, zero dev-text leaks, Crew Status item-level reconciliation + 7 lifecycle states, Class/Programme roster reconciliation, Scenarios 1–12, cross-filtering, domain CSV exports, Condition 3 guards, and EN/AR parity. |
| **`npm run lint`** (`tsc --noEmit`) | TypeScript `~5.8.0` strict check | **`PASS`** | Zero TypeScript diagnostics with `strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`. |
| **`npm run build`** (`compile_applet` / `vite build`) | Vite `^6.2.0` production bundler | **`PASS`** | Clean production bundle generated; zero missing imports or bundler errors. |
| **React SSR DOM Verification (`vite.ssrLoadModule`)** | Vite SSR + `react-dom/server` (`renderToStaticMarkup`) | **`PASS`** | Verified rendered HTML for `EN` (`dir="ltr"`), `AR` (`dir="rtl"`), `live_partial` (`"Data unavailable"`), `SYN-TSK-03` Task Drawer (`<details>` collapsed by default, `C103`, `2025-12-01`, `SYN-CRM-2025-219`, `min-h-[44px]`, `sm:text-end`, zero dev text), and `SYN-C02 Capt. Mansoor Al-Qubati` Crew Drawer (`A320 LPC Simulator`, `CRM (C103)`, `SYN-CRM-2025-219`, `aria-pressed="true"` filter buttons). Responsive viewport classes (`max-w-[1440px]`, `max-w-[820px]`, `max-w-[390px]`) confirmed in component source. |
| **Physical Browser / Device Emulation** | Headless Chromium / Safari iOS | **`NOT RUN IN CONTAINER`** | `chromium`/`google-chrome`/`playwright` binaries are absent in this Linux sandbox; interactive browser inspection on Desktop (`1440px`), iPad (`820px`), and iPhone (`390px`) awaits owner preview check. |

---

## 2. Automated Scenario & Verification Coverage (`tests/s8-reporting.test.mjs`)

1. **Fixture Provenance & Zero-PII Hygiene**: `_synthetic: true`, `_compatibility: "unverified-placeholder"`, `.invalid` domains only.
2. **Read-Only Immutability & Adapter Availability**: Non-mutating normalization; explicit collection availability flags.
3. **Null / Corrupt & Live-Partial Separation**: `live_adapter` returns `null` (`"Data unavailable"`) across unmet dependencies without synthetic fallback.
4. **Condition 3 Metric Integrity**: Unverified `crew.creds[]`, empty `enrolledCrewIds[]`, missing `dailyAvailableHours`, and unattributed tasks return `null` / empty bottlenecks cleanly.
5. **KPI & Partition Consistency**: Verified crew (`16` total, `15` active), mutually consistent task partition (`6` active `OVERDUE` + `2` `ON_HOLD` + `2` `OPEN` = `10` open tasks), programme completion average (`41.7%`), assessments (`60%` pass, `5` remedial), facilities (`5`), and evidence gaps (`10`, including `SYN-TR-22`).
6. **Multi-Dimensional Cross-Filtering & Non-Expiry Date Preservation**: `A330` fleet task filtering, non-expiry Dec 1–25 window preserving 2027 crew readiness, `REJECTED` search matching `SYN-EV-10`, and `0` vs `null` empty-filter behavior.
7. **Operational Scenarios 1–12**: Multi-class courses (`A320-RG-26B1`, `A320-RG-27B1`), multi-session partial attendance (`SYN-CLS-01`), `SYN-TSK-12` linked class/session vs separate filing deadline (`2026-12-08` vs `2026-12-14`), unassigned/not-applicable task distinction, `SYN-SES-10` reschedule history, `SYN-SES-12` cancellation exclusion, `SYN-SES-09` instructor fix, duplicate deduplication + `dataQualityWarnings`, and domain CSV headers.
8. **Calendar Validation & CSV Injection Defense**: Rejects `2026-02-30` and neutralizes `=CMD`, `+1+1`, `@SUM`.
9. **Bilingual EN/AR Dictionary Parity**: 100% key parity across all UI, enum, filter, Crew Status lifecycle state, and Task Workspace dictionaries.
10. **Task-Title Standard Compliance**: All 12 synthetic task titles verified against TG rules + `formatS8TaskWorkspaceHeadline`.
11. **Task Workspace Priority A–D & 5-Entity Separation (`buildS8TaskWorkspaceDetail`)**: Verifies `SYN-TSK-12`, `SYN-TSK-03` (`EVIDENCE_FOLLOWUP`, `C103`, `2025-12-01` preserved vs `Not recorded in historical training data`, collapsed `<details>` with audit history), `SYN-TSK-02` (`New Training Assignment`), `SYN-TSK-11` (`Not applicable`), and zero developer/stage leaks across all tasks and crew drawers in EN & AR.
12. **Crew Status Item-Level Transparency (`buildS8CrewStatusDetail`)**: Asserts 100% count reconciliation (`validItems + expiringSoonItems + expiredItems + pendingEvidenceCount === totalItems === items.length`) across all crew rows, exact `SYN-C02 Capt. Mansoor Al-Qubati` breakdown (`A320 LPC Simulator` `VERIFIED_EXPIRING` + `CRM` `C103` `EVIDENCE_SUBMITTED_PENDING` linked to `SYN-TSK-03` + `SYN-TSK-02` `TRAINING_NOT_COMPLETED` notice), `SYN-C07` expired handling (`nextExpiryDate: null`), zero-record crew safety (`NOT_ASSESSED_OR_NA`, `expiredItems === 0`), and all 7 localized lifecycle states (`EN`/`AR`).
13. **Class & Programme Roster Reconciliation (`buildS8ClassRosterDetail`, `buildS8ProgrammeRosterDetail`)**: Reconciles `SYN-CLS-01` (`enrolled: 3`, `full: 2`, `partial: 1` `F/O Hani Al-Shami`) and every programme cohort (`completed + inProgress + notStarted === enrolled === rosterMembers.length`).

---

## 3. Verified File SHA-256 Hashes (S8 Code, Fixtures, Tests, Docs & Untouched Protected Files)

| File Path | Role | Verified SHA-256 |
| :--- | :--- | :--- |
| `src/contracts/s8-reporting.contract.ts` | S8 Contracts (Updated) | `3c653d69743d8e529c4039a68d87d8e823ee104e0b05dd1c5ada8d2a46fe1692` |
| `src/fixtures/s8.reporting.synthetic.json` | S8 Synthetic Dataset (Updated) | `343f190f04674a8c87fb19eaea15001495566ea638e4d08e91956e0f862a7ce3` |
| `src/modules/s8-reporting/index.ts` | S8 Module Barrel (Updated) | `bb2ad6a60e7e1d5725e40b996605630c57d57f610df74322567b86670d950ffa` |
| `src/modules/s8-reporting/adapter.ts` | S8 Read-Only Adapter | `5a073348f4ac2a20c11304c755d177ecc80bf39eb2c1a8cb92d9db8e441b87b5` |
| `src/modules/s8-reporting/engine.ts` | S8 Calculation & CSV Engine (Updated) | `2c8a171c25e5692b08422b6355dc63d19f8ef2311fbd0a467645026788561578` |
| `src/modules/s8-reporting/detailBuilders.ts` | S8 Pure Task/Crew/Roster Detail Builders (New) | `5c048db0b7c323bba244d73922836b8161ac3115c16e743191ab54223ec7ae95` |
| `src/modules/s8-reporting/i18n.ts` | S8 EN/AR Localization (Updated) | `115cec97e65a3ecf705afe945ad16e52b0e59c1a37b7662736ae72886e44e507` |
| `src/modules/s8-reporting/S8ReportingWorkspace.tsx` | S8 Workspace UI (Updated) | `7e0f5f6831d1aaa133f536a419139b242a0ce8d4b6441e90f28222b970771492` |
| `src/modules/s8-reporting/components/S8BarChart.tsx` | S8 Bar Chart | `ae6800e95b6d8ae5542f40be80c81e134fbd16d26b0744b944b51412ef10f781` |
| `src/modules/s8-reporting/components/S8DataTable.tsx` | S8 Responsive Table | `6ece1180717ac2a5b0d84483a9664ddc10e79599b732494f2a6f53d0c90470b5` |
| `src/modules/s8-reporting/components/S8DrillDownDrawer.tsx` | S8 Priority A–D & Filterable Card Drawer (Updated) | `ab0124d5fc5c3204983ef4d75bb27bfa6286e204b31b5d4665447f0f67a094d9` |
| `src/modules/s8-reporting/components/S8FilterBar.tsx` | S8 Cross-Filter Bar | `700939c633850c97871c63e259ecbd01597ef043c695cd4366c22c541577a8dd` |
| `src/modules/s8-reporting/components/S8KpiStrip.tsx` | S8 KPI Strip | `673f4691ea79e67b73b0767c7fcf840fc5f0623d8708d5bfb34f7bb5b363799c` |
| `src/modules/s8-reporting/components/S8StateNotice.tsx` | S8 State & Dependency Banner | `8cddca224fcbe0ad3e1f3c6e5e5e17591bfa21b8e751ebce9b44d102c7d0a0be` |
| `src/App.tsx` | Standalone S8 Host Shell | `fa581fcc6979f72c7e2d998c2cdf7257afe4767eb64013f5c945d398c7cf5558` |
| `src/index.css` | Tailwind Global Styles | `c1da1677f370c6161e9e17f7c96d38f89cbcbd0aba846a94f2b56356cbe649b6` |
| `index.html` | App Shell Entry | `264650710591898bc581bd791bb1727400f5f7a8c59d5b44ad2ec9ba6b56527a` |
| `tests/s8-reporting.test.mjs` | S8 Unit & Scenario Suite (Updated) | `5c445f7adb71ef5bf5c1b8913dd036b972193af7ddd414d3c32b430fcb650997` |
| `docs/S8_AUDIT_FINDINGS_REGISTER.md` | Findings Register & Before/After Examples (Updated) | `2a2f06a00f534a1f96416b5782e77af87e682347f4093a41f07a6208b44787e5` |
| `docs/S8_INTEGRATION_GUIDE.md` | S8 Integration & Contracts Guide (Updated) | `467600d911879651e317fed2f64f70004a71cac57574399c8fe426763aa6d577` |
| `docs/S8_POST_DEVELOPMENT_REVIEW_PACKAGE.md` | Post-Dev Review Package (Updated) | `6318f3893b8f666a283be2e777bd912c7de9366052a7ff74bc04456b0f3b7b7b` |
| `qa/s4/production/yforms_crew_ui_build.html` | Canonical Protected HTML (Untouched) | `5182342935a97b30e80c3f4a7b5c61bed0f9fc8b61cdd39a40cfbf3410e90e9c` |
| `qa/s4/S4_CONTRACTS_FOR_GEMINI.md` | Protected S4 Contracts (Untouched) | `16742d579224eae55d86c90b8c4252489e10c5fccfc2d8578200d5cebf5ebb1f` |
| `src/contracts/module.contract.ts` | Protected Template Contract (Untouched) | `8599c718b54127459bad3eba3022e0503c00a60c805cef03be4087bf5b20b548` |
| `src/modules/_template/index.ts` | Protected Module Template (Untouched) | `7c1b5bebd7559af349d7692def6715704fc6a6125b898992786ba9a7c84dd1e6` |
| `tests/s4-fixture-integrity.test.mjs` | Protected S4 QA Tests (Untouched) | `e46ee743855065370de51c4ac26e9ec89a37c70e23221f4819e861477897b7aa` |
| `tests/s5-fixture-integrity.test.mjs` | Protected S5 QA Tests (Untouched) | `25a3d6a3736f68b341929b3eb9e32f1903a5a6dc7d806e0b7a8d5848b167c0e9` |
| `tests/workspace-boundary.test.mjs` | Protected Boundary Tests (Untouched) | `425c7eb28d58b202d681a7f93ba3a3ea1102c5464336f592a4434358eebf2d74` |

> Own hash of `docs/S8_TEST_EXECUTION_REPORT.md` is computed immediately after writing and reported directly in final handoff.
