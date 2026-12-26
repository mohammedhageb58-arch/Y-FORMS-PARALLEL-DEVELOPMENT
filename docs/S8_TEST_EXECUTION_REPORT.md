# Y-FORMS Stage S8 — Test Execution Report & File Hash Manifest

- **Document ID**: `YFORMS-S8-TEST-001`
- **Test Date**: `2026-12-26`
- **Workspace Status**: Isolated `draft-unverified` module (Canonical Y-FORMS HTML & QA files untouched)

---

## 1. Execution Summary (`Verified vs. Simulated / Environment-Limited`)

| Verification Check | Method / Environment | Result | Scope & Explicit Distinction |
| :--- | :--- | :---: | :--- |
| **`npm test`** (`node --test tests/*.test.mjs`) | Automated Node.js `v22.24.0` test runner | **`24 / 24 PASS`** | `16` preserved baseline tests (`s4-fixture-integrity`, `s5-fixture-integrity`, `workspace-boundary`) + `8` new S8 unit/integration suites in `tests/s8-reporting.test.mjs`. |
| **`npm run lint`** (`tsc --noEmit`) | TypeScript `~5.8.0` strict check | **`PASS`** | Zero TypeScript diagnostics with `strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`. |
| **`npm run build`** (`compile_applet` / `vite build`) | Vite `^6.2.0` production bundler | **`PASS`** | Clean production bundle generated; zero missing imports or bundler errors. |
| **React SSR DOM Verification (`vite.ssrLoadModule`)** | Vite SSR + `react-dom/server` (`renderToStaticMarkup`) | **`PASS` (`3/3`)** | Verified live JSX output for `EN` (`dir="ltr"`, synthetic banner, `41.7%` programmes), `AR` (`dir="rtl"`, Arabic banner), and `live_partial` (`"Data unavailable"` rendered cleanly with **zero** synthetic text leakage). |
| **Dev Server HTTP Health (`127.0.0.1:3000`)** | Live Node Vite dev server HTTP GET | **`HTTP 200 OK`** | Confirmed dev app serves workspace shell cleanly on port `3000`. |
| **Physical Browser / Device Emulation** | Headless Chromium / Safari iOS | **`NOT RUN IN CONTAINER`** | `chromium`/`google-chrome`/`playwright` binaries are absent in this Linux sandbox (`which` returned only `/usr/local/bin/npx`). Desktop (`1440px`), iPad (`820px`), and iPhone (`390px`) CSS layouts + interactive preview toggle are implemented via Tailwind responsive breakpoints and verified at SSR DOM/CSS level; physical Safari/Chrome click-through awaits owner browser verification. |

---

## 2. Automated Test Coverage in `tests/s8-reporting.test.mjs`

1. **Synthetic Envelope & Privacy Hygiene**: Confirms `_synthetic: true`, `_compatibility: "unverified-placeholder"`, and `.invalid` domains on all 16 synthetic crew records.
2. **Read-Only Immutability**: Confirms `normalizeYFormsSnapshot` never mutates input collections and assigns `contractStatus: 'draft-unverified'`.
3. **Corrupt / Null Resilience & Live Separation**: Passing `null` or partial live data keeps `dataOrigin !== 'synthetic_demo'` and returns `null` (`"Data unavailable"`) across missing KPIs.
4. **Condition 3 Metric Integrity Guards**: Proves unverified legacy `crew.creds[]` do not inflate qualification compliance, incomplete `programmes` (`enrolledCrewIds: []`) return `null`, rooms missing `dailyAvailableHours` return `utilisationPct: null`, and tasks missing `department` return `openTasksCount: null`.
5. **9-Domain KPI Math**: Validates crew counts (`16` total, `15` active), verified expiry windows (`2` expired, `2` in `1–30d`), tasks (`10` open, `7` overdue, `2` On Hold), programme completion average (`41.7%`), assessments (`60%` pass, `5` remedial/retake), resource utilisation (`5` facilities), and `10` evidence/orphan gaps (`SYN-TR-22`).
6. **Multi-Dimensional Filtering**: Fleet (`A330`), Category (`Cabin`), Department (`Training`), Date Range, and Search Query (`SYN-3002`).
7. **Calendar Validation & CSV Injection Defense**: Rejects `2026-02-30` and neutralizes `=CMD`, `+1+1`, `@SUM` spreadsheet payloads.
8. **Bilingual Parity**: Verifies 100% key parity and non-empty strings between English (`en`) and Arabic (`ar`).

---

## 3. Verified File SHA-256 Hashes (Code, Fixtures, Config, Tests & Docs)

| File Path | Verified SHA-256 |
| :--- | :--- |
| `src/contracts/s8-reporting.contract.ts` | `a06e220a8d5de583554cd87a36867c5bce2eb5d7eb264c6bbf991f8b1d1eb919` |
| `src/fixtures/s8.reporting.synthetic.json` | `9c115237d9e4f9a16fcc73a4230ce4f12f2a47b2bffad1ab059c41c41704773c` |
| `src/modules/s8-reporting/index.ts` | `c16b9cac2128811973339b4431c93ebd78653ec79854ac17660ef1b6ec2fb7d9` |
| `src/modules/s8-reporting/adapter.ts` | `80f462b5ab492d789690484eb9a85d2e4f01cd0f648e6cb39dd7eedbd5c42166` |
| `src/modules/s8-reporting/engine.ts` | `76e77c1f519d5e0e448d30696d48a6d0953facb260ce78bdafb3b8f297f62706` |
| `src/modules/s8-reporting/i18n.ts` | `15d15ae10b65a72d1d5242fa9df687683fd46f8f1a4344fef5f0a39db2305554` |
| `src/modules/s8-reporting/S8ReportingWorkspace.tsx` | `fc6475ffc7fe6ffb3b603216dbdc225d8604b18f3f1b41e367886da0ba7bc860` |
| `src/modules/s8-reporting/components/S8BarChart.tsx` | `ae6800e95b6d8ae5542f40be80c81e134fbd16d26b0744b944b51412ef10f781` |
| `src/modules/s8-reporting/components/S8DataTable.tsx` | `fe558b090fa1d90088b175dfe8532a171ad38d6499725397fd81291949e33ec6` |
| `src/modules/s8-reporting/components/S8DrillDownDrawer.tsx` | `46b631e0b91d28ca624fcd67c4360bb0d4f2e68db636c17933d0d56b653d1e8b` |
| `src/modules/s8-reporting/components/S8FilterBar.tsx` | `4236c5785e791b0c515e558ac1d590c5f1660b3730288f8ba5063f1a8e0e67b3` |
| `src/modules/s8-reporting/components/S8KpiStrip.tsx` | `673f4691ea79e67b73b0767c7fcf840fc5f0623d8708d5bfb34f7bb5b363799c` |
| `src/modules/s8-reporting/components/S8StateNotice.tsx` | `8cddca224fcbe0ad3e1f3c6e5e5e17591bfa21b8e751ebce9b44d102c7d0a0be` |
| `src/App.tsx` | `fa581fcc6979f72c7e2d998c2cdf7257afe4767eb64013f5c945d398c7cf5558` |
| `src/index.css` | `c1da1677f370c6161e9e17f7c96d38f89cbcbd0aba846a94f2b56356cbe649b6` |
| `index.html` | `264650710591898bc581bd791bb1727400f5f7a8c59d5b44ad2ec9ba6b56527a` |
| `tests/s8-reporting.test.mjs` | `5cb24ecee5d8b518f0973dc9287d96b666ad933fc2d5a664d816476b83718374` |
| `docs/S8_INTEGRATION_GUIDE.md` | `bf7a38ebd1a852b1cac415d4750a8fcc65125c19303f276dc2112b2820edabe7` |
| `docs/S8_POST_DEVELOPMENT_REVIEW_PACKAGE.md` | `63ce4e611c35ae21af99afbb7165ac828988190d12153eabc81b56494595b93d` |

> Own hash of `docs/S8_TEST_EXECUTION_REPORT.md` is computed after writing and reported directly in final handoff.
