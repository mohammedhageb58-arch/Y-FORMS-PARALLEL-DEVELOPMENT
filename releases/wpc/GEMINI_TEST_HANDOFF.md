# WP-C (S8 Reporting & Intelligence) — candidate R1-C3-S8 — independent test handoff

Status: **development candidate, NOT ACCEPTED.** Classification: COMPLETED WITH LIMITATIONS (implemented and tested headless/synthetic only).

| Item | Value |
|---|---|
| Branch | `claude/wpc-s8` (created from R1-C1 commit `f65a4ced4bf08614690ace4bed3d650e4e8f59ec`) |
| File | `releases/wpc/yforms_r1_c3_s8.html` |
| Size / SHA-256 | 1,457,787 bytes / `cf79c06da2308f6650f12ff493a8c3665eada73b53a41e8a1ac5b6e72ca12700` |
| Base | R1-C1 `0480205e1e1f7453a6598f5845c71f8a5fa81d77c1429109048a1dd10cdb274d` (rebuilt from the committed R1-C1 sources: hash reproduced exactly before the S8 change) |
| Contains WP-B (R1-C2)? | **No.** R1-C2 (`34ac5cd8…`, branch `claude/remediation-r1`) is untouched and not included. |
| Contains DEF-019 package? | No (separate: `security/def019/` on `claude/remediation-r1`). |
| Only change vs R1-C1 | `source/src_v3/yf-s8.js` (new S8 module) replaces the Gemini scaffold mount + engine in `source/build_s2.py` (CAN block). |

## What is in S8
Overview + ten reporting domains (ids from `src/contracts/s8-reporting.contract.ts`): crew_compliance, expirations, tasks_bottlenecks, sessions_attendance, programmes, instructors, resources, assessments, evidence_gaps, departments. Each has KPI tiles, tables (all rows exportable to formula-safe CSV), a "How this is calculated" note and honest empty/unavailable states. Filters: as-of date (default local today), fleet, group, search. Read-only. EN LTR / AR RTL (scoped to the S8 container). Not merged: the React/TypeScript scaffold.

## D-1 … D-13 (each has a test in `tests/s8_suite.js`)
D-1 renewal replaces older record · D-2 missing/malformed expiry never valid · D-3 soft-deleted excluded · D-4 duplicate sessions · D-5 CSV all rows + formula injection incl. leading whitespace · D-6 id-based crew–task links · D-7 assessment logic · D-8 overnight hours, per-session capacity · D-9 task KPIs · D-10 no clamped/impossible rates · D-11 missing-field guards · D-12 single filtered scope · D-13 no substring classification; plus as-of not hardcoded.

## Reproduce
Requirements: Node, Playwright with Chromium. Env: `YF_TEST_PW` (default login password), `YF_TEST_NEWPW` (new password for the forced change). The suites use the path root `/home/claude/s5b/` for result files and for the protected QA candidate (`work/yforms_crew_ui_build.html`, SHA-256 `5182342935…`, needed by remediation test R-002c): adjust `R` at the top of each suite or create that folder.
`BUILD=<path>/yforms_r1_c3_s8.html node tests/s8_suite.js` (and the other suites). Rebuild: `CAN=1 CREW=1 python3 source/build_s2.py` (needs the baseline-derived `work/yforms_s2_ported.html`; see earlier handoffs).

## Executed (headless Chromium, synthetic/demo data, no live cloud, Firebase mocked where used)
s2 48 · s3 47 · s4 30 · crew 24 · crew_ui2 36 · crew_ui2_new 23 · remediation 20 · sync 9 · ds 15 · consolidated 3 (the old S8 checks CO-3…CO-8 targeted the replaced scaffold and were retired; their intent is covered by s8_suite) · wpa 4 · s8 25 = **284 passed, 0 failed**. `firstsync` (WP-B) is not applicable to this candidate.

## Not tested / limitations
Real iPhone/iPad Safari, live Firebase, large datasets (performance), screen readers, native Arabic wording review (new strings are unreviewed), printing. Product assumptions needing sign-off: 30/60/90-day windows; compliance-rate definition. Attendance is not recorded in the application, so "attendance" reports planned trainees only (stated in the UI). Programme eligibility uses the course role list only. Instructor hours/room utilisation use no thresholds (none defined in the plan). Assessment pass rate counts attempts (definition shown). Tables are read-only; no drill-down beyond tab navigation. S8 reads legacy credentials plus trainingRecords; correction-version semantics (DEF-015) apply to trainingRecords only. The date inputs and tables use Western digits in Arabic mode.
