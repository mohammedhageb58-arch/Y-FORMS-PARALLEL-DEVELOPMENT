# Y-FORMS Stage S8 — Test Execution Report & File Hash Manifest

- **Document ID**: `YFORMS-S8-TEST-002` (Whole-Module Operational Logic Audit & Correction)
- **Test Date**: `2026-12-26`
- **Workspace Status**: Isolated `draft-unverified` module (Canonical Y-FORMS HTML & QA files untouched)

---

## 1. Execution Summary (`Verified vs. Environment-Limited`)

| Verification Check | Method / Environment | Result | Scope & Explicit Distinction |
| :--- | :--- | :---: | :--- |
| **`npm test`** (`node --test tests/*.test.mjs`) | Automated Node.js `v22.24.0` test runner | **`26 / 26 PASS`** | `16` preserved baseline tests (`s4-fixture-integrity`, `s5-fixture-integrity`, `workspace-boundary`) + `10` S8 suites in `tests/s8-reporting.test.mjs` covering Scenarios 1–12, cross-filtering, domain CSV exports, Condition 3 integrity guards, and EN/AR parity. |
| **`npm run lint`** (`tsc --noEmit`) | TypeScript `~5.8.0` strict check | **`PASS`** | Zero TypeScript diagnostics with `strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`. |
| **`npm run build`** (`compile_applet` / `vite build`) | Vite `^6.2.0` production bundler | **`PASS`** | Clean production bundle generated; zero missing imports or bundler errors. |
| **React SSR DOM Verification (`vite.ssrLoadModule`)** | Vite SSR + `react-dom/server` (`renderToStaticMarkup`) | **`PASS`** | Verified live JSX output for `EN` (`dir="ltr"`, `Synthetic Demonstration Data`, `Classes & Attendance`), `AR` (`dir="rtl"`, `الصفوف والجلسات والحضور`, zero visible `ON_HOLD`), and `live_partial` (`"Data unavailable"`, zero synthetic leakage), plus all 10 domain CSV headers. |
| **Physical Browser / Device Emulation** | Headless Chromium / Safari iOS | **`NOT RUN IN CONTAINER`** | `chromium`/`google-chrome`/`playwright` binaries are absent in this Linux sandbox; physical browser walkthrough on Desktop (`1440px`), iPad (`820px`), and iPhone (`390px`) awaits owner inspection in the preview URL. |

---

## 2. Automated Scenario & Verification Coverage (`tests/s8-reporting.test.mjs`)

1. **Fixture Provenance & Zero-PII Hygiene**: `_synthetic: true`, `_compatibility: "unverified-placeholder"`, `.invalid` domains only.
2. **Read-Only Immutability & Adapter Availability**: Non-mutating normalization; explicit `classes`, `programmes`, `restrictions`, `testResults` availability flags.
3. **Null / Corrupt & Live-Partial Separation**: `live_adapter` returns `null` (`"Data unavailable"`) across unmet dependencies without synthetic fallback.
4. **Condition 3 Metric Integrity**: Unverified `crew.creds[]`, empty `enrolledCrewIds[]`, missing `dailyAvailableHours`, and unattributed tasks return `null` / empty bottlenecks cleanly.
5. **KPI & Partition Consistency**: Verified crew (`16` total, `15` active), mutually consistent task partition (`6` active `OVERDUE` + `2` `ON_HOLD` + `2` `OPEN` = `10` open tasks), programme completion average (`41.7%`), assessments (`60%` pass, `5` remedial), facilities (`5`), and evidence gaps (`10`, including `SYN-TR-22`).
6. **Multi-Dimensional Cross-Filtering & Non-Expiry Date Preservation**: Verified `A330` fleet task filtering, non-expiry Dec 1–25 window preserving 2027 crew readiness, `REJECTED` search matching `SYN-EV-10`, and `0` vs `null` empty-filter behavior.
7. **Operational Scenarios 1–12**: Multi-class courses (`A320-RG-26B1`, `A320-RG-27B1`), multi-session class partial attendance (`SYN-CLS-01`: `SYN-C08` Day 1 only), `SYN-TSK-12` linked class/session vs separate filing deadline (`2026-12-08` vs `2026-12-14`), unassigned/not-applicable task distinction (`SYN-TSK-09`, `SYN-TSK-01`, `SYN-TSK-11`), `SYN-SES-10` reschedule history (`2026-12-24 → 2026-12-29`), `SYN-SES-12` cancellation exclusion from active bay hours, `SYN-SES-09` instructor contradiction fix, missing-field flags without fake `'Unassigned'` rows, duplicate deduplication + `dataQualityWarnings`, and domain-specific CSV headers.
8. **Calendar Validation & CSV Injection Defense**: Rejects `2026-02-30` and neutralizes `=CMD`, `+1+1`, `@SUM`.
9. **Bilingual EN/AR Dictionary Parity**: 100% key parity across all UI, enum, filter, and task workspace dictionaries.
10. **Task-Title Standard Compliance**: All 12 synthetic task titles verified against TG rules + `formatS8TaskWorkspaceHeadline`.

---

## 3. Verified File SHA-256 Hashes (S8 Code, Fixtures, Tests, Docs & Untouched Protected Files)

| File Path | Role | Verified SHA-256 |
| :--- | :--- | :--- |
| `src/contracts/s8-reporting.contract.ts` | S8 Contracts (Updated) | `4cd3167df1159de8651620affeca5a516347160847690c6a43d104f0ee084cca` |
| `src/fixtures/s8.reporting.synthetic.json` | S8 Synthetic Dataset (Updated) | `0c88d2e0b8cbc579f726d007853752cbae77e51a747b92a30edcc08a0d78300e` |
| `src/modules/s8-reporting/index.ts` | S8 Module Barrel (Updated) | `49f962543236db4befce6e8def72cd8dd6b574eb49176e711d9cf91f97bba764` |
| `src/modules/s8-reporting/adapter.ts` | S8 Read-Only Adapter (Updated) | `5a073348f4ac2a20c11304c755d177ecc80bf39eb2c1a8cb92d9db8e441b87b5` |
| `src/modules/s8-reporting/engine.ts` | S8 Calculation & CSV Engine (Updated) | `8fca5d78e51375eea444ec46dd6869730b42a918a7bf5a84bb896b486e9a8afe` |
| `src/modules/s8-reporting/i18n.ts` | S8 EN/AR Localization (Updated) | `45133e235775668b69e677934d3ff7ecd7b3fc260ce12ba4c1168616249a25a2` |
| `src/modules/s8-reporting/S8ReportingWorkspace.tsx` | S8 Workspace UI (Updated) | `4b3457a645ea3d0db0d261130433fc3edb185eeb24aa8dce37b7f9614c841a0a` |
| `src/modules/s8-reporting/components/S8BarChart.tsx` | S8 Bar Chart | `ae6800e95b6d8ae5542f40be80c81e134fbd16d26b0744b944b51412ef10f781` |
| `src/modules/s8-reporting/components/S8DataTable.tsx` | S8 Responsive Table (Updated) | `6ece1180717ac2a5b0d84483a9664ddc10e79599b732494f2a6f53d0c90470b5` |
| `src/modules/s8-reporting/components/S8DrillDownDrawer.tsx` | S8 Sectioned Drawer (Updated) | `221cf4f80021348e80eb976bb56e3cec8e7fbbc0d511076917e8217e015d75bd` |
| `src/modules/s8-reporting/components/S8FilterBar.tsx` | S8 Cross-Filter Bar (Updated) | `700939c633850c97871c63e259ecbd01597ef043c695cd4366c22c541577a8dd` |
| `src/modules/s8-reporting/components/S8KpiStrip.tsx` | S8 KPI Strip | `673f4691ea79e67b73b0767c7fcf840fc5f0623d8708d5bfb34f7bb5b363799c` |
| `src/modules/s8-reporting/components/S8StateNotice.tsx` | S8 State & Dependency Banner | `8cddca224fcbe0ad3e1f3c6e5e5e17591bfa21b8e751ebce9b44d102c7d0a0be` |
| `src/App.tsx` | Standalone S8 Host Shell | `fa581fcc6979f72c7e2d998c2cdf7257afe4767eb64013f5c945d398c7cf5558` |
| `src/index.css` | Tailwind Global Styles | `c1da1677f370c6161e9e17f7c96d38f89cbcbd0aba846a94f2b56356cbe649b6` |
| `index.html` | App Shell Entry | `264650710591898bc581bd791bb1727400f5f7a8c59d5b44ad2ec9ba6b56527a` |
| `tests/s8-reporting.test.mjs` | S8 Unit & Scenario Suite (Updated) | `ef26bfb4aff2d80fee72558a1156d27affeadcf20457c5c089cabd9dc03cb099` |
| `docs/S8_AUDIT_FINDINGS_REGISTER.md` | Deliverable #1 Findings Register (New) | `d5ecde0f7ca96b357a80eb4f8742a4bd91ced73c9222d34a05dc9adf872985af` |
| `docs/S8_INTEGRATION_GUIDE.md` | S8 Integration & Contracts Guide (Updated) | `19bc46245f64e8d6178fd95c8187a1f1b145d179c7e0bde6e710f5e55b4b47e4` |
| `docs/S8_POST_DEVELOPMENT_REVIEW_PACKAGE.md` | Post-Dev Review Package (Updated) | `7c3ce5a124b81de49a047d8953732cd82ff09ffa129a216d4bb57843550f39b9` |
| `qa/s4/production/yforms_crew_ui_build.html` | Canonical Protected HTML (Untouched) | `5182342935a97b30e80c3f4a7b5c61bed0f9fc8b61cdd39a40cfbf3410e90e9c` |
| `qa/s4/S4_CONTRACTS_FOR_GEMINI.md` | Protected S4 Contracts (Untouched) | `16742d579224eae55d86c90b8c4252489e10c5fccfc2d8578200d5cebf5ebb1f` |
| `src/contracts/module.contract.ts` | Protected Template Contract (Untouched) | `8599c718b54127459bad3eba3022e0503c00a60c805cef03be4087bf5b20b548` |
| `src/modules/_template/index.ts` | Protected Module Template (Untouched) | `7c1b5bebd7559af349d7692def6715704fc6a6125b898992786ba9a7c84dd1e6` |

> Own hash of `docs/S8_TEST_EXECUTION_REPORT.md` is computed immediately after writing and reported directly in final handoff.
