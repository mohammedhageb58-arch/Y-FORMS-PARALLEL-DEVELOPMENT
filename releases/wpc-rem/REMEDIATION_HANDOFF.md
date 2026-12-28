# WP-C remediation candidate — READY FOR INDEPENDENT RE-VERIFICATION (not accepted)

| | |
|---|---|
| Original WP-C candidate (preserved, unchanged) | `releases/wpc/yforms_r1_c3_s8.html` · 1,457,787 B · SHA-256 `cf79c06da2308f6650f12ff493a8c3665eada73b53a41e8a1ac5b6e72ca12700` · commit `0813827441ef0fdd4a87107bd5bc741cfd973c2f` (branch `claude/wpc-s8`) |
| **Remediation candidate** | `releases/wpc-rem/yforms_wpc_rem1.html` · 1,461,621 B · SHA-256 `6c8076e022cbb8ad022ebb7cad73f468250aedf767ab62cb8bda7cfa5760bc58` · branch `claude/wpc-s8-remediation` (commit hash stated in the delivery message) |
| Base | R1-C1 + S8 module only. Does not contain WP-B (R1-C2). R1-C1, R1-C2, `main` untouched. |
| Source | `source/src_v3/yf-s8.js` (S8 module, same implementation, targeted fixes only) and `source/build_s2.py` (unchanged from the original WP-C) |

Note on the defect register: Gemini's verification report is not in the repository. DEF-WPC-01…06 were fixed from their titles and Claude's own analysis of the code; DEF-WPC-07…10 text was not available (see "Low-severity" below). Please compare with Gemini's register.

## DEF-WPC-01…06: before → after (`tests/wpc_repro.js`, headless, synthetic; raw output in `evidence/`)
| Defect | Reproduction | Before (cf79c06d) | After (6c8076e0) |
|---|---|---|---|
| 01 expired credential masked | credential expired 2026-06-01 + REJECTED training record expiring 2028 | crew COMPLIANT, 0 expired, rate 100% | crew EXPIRED, 1 expired, rate 0% |
| 02 filters | fleet=B737 with 2 crew, 2 crew-linked tasks, 2 simulator requests | 1 crew row, 2 tasks, 2 sim requests | 1, 1, 1 (tasks/sim requests limited to the selected crew; unlinked tasks hidden and counted) |
| 03 overnight booking | room R 22:00–02:00 vs next-day 01:00–03:00 | 0 double-bookings | 1 |
| 04 deleted undercount | soft-delete one rule, evidence, programme, training record | counted 0 | counted 4 |
| 05 scope leak / validUntil | fleet=A320; other fleet has an invalid-date result; own result has validUntil "31/12/2027" | excluded-results 1 (leak); validUntil cell blank | 0; cell flagged "invalid date" and counted |
| 06 missing testCode | 3 results, no code, different tests | 1 latest row (collision) | 3 rows; gap counted |

### Behavioural change needing a Yemenia product decision (DEF-WPC-01)
Only legacy credentials and training records with VERIFIED evidence can establish or renew validity. Recorded, pending or rejected training records never hide an expired credential; an item known only from an unverified record shows "Evidence not verified" (not valid; crew not compliant). Please confirm this policy (and whether an unverified record should ever count as a renewal).

## Test-suite corrections (`tests/s8_suite.js`, now 38 tests)
- **S8-9** (was tautological): now selects a group in the real control and compares the rendered table and KPI with an independent count from the stored crew, then clears the filter and checks the full list returns.
- **D-3**: soft-deleted records in all 11 collections the reports read; exact ignored count 11; KPIs for rules/programmes/results zero. **WPC-04** repeats it end-to-end through the live `YS8.snapshot()` (where the defect lived).
- **D-12**: fleet, group, search and combined filters, compared on 10 outputs (crew, expirations, tasks, overdue, evidence gaps, assessments, simulator requests, exclusion counts, overview KPI).
- **D-1**: renewal now requires verified evidence (policy above).
- New: WPC-01a/b/c, 02, 03a/b, 04, 05a/b/c, 06, S8-10 (ARIA tabs and keyboard), S8-11 (show-all reset).
- **Mutation proof** (`tests/mutation_check.py`; results in `evidence/mutation_results.json`): each defect was reintroduced into the module, the build regenerated, and the suite run. Every mutation was caught: 01→WPC-01a,01c · 02→D-12,WPC-02 · 03→WPC-03a,03b · 04→WPC-04 · 05a→D-12,WPC-05a,05b · 05c→WPC-05c · 06→WPC-06 · S8-9 wiring→S8-9 · D-3 sessions→D-3,WPC-04.

## Low-severity DEF-WPC-07…10
The register text was not available. Functional defects found by Claude's own review and fixed (map to Gemini's items if they match): "Show all rows" stayed expanded after changing domain/filter (fixed, S8-11); tab strip lacked the ARIA tab pattern and keyboard navigation (fixed, S8-10); group-filter test did not verify clearing (fixed, S8-9). Deferred with justification: Western digits in Arabic mode (product decision), Arabic wording not reviewed by a native reviewer, no row-level drill-down (scope expansion), display cap of 100 rows with full CSV export (by design). Send the register text if other items are intended.

## Regression (headless Chromium, synthetic data; all on 6c8076e0)
| Suite | Result | New / reused |
|---|---|---|
| s8_suite | **38/38** | 13 new tests, 3 rewritten (S8-9, D-3, D-12), D-1 amended, rest reused |
| s2 / s3 / s4 | 48 / 47 / 30 | reused |
| crew / crew_ui2 / crew_ui2_new | 24 / 36 / 23 | reused |
| remediation / sync / ds / wpa | 20 / 9 / 15 / 4 | reused |
| consolidated | 3 | reused |
| **Total** | **297 pass, 0 fail** | |
All 11 reporting views: rendered with KPI tiles and tables in `S8-1` at 390 px, plus no-overflow (`S8-2`), touch-target (`S8-3`) checks. English/Arabic: `S8-4` (RTL, Arabic headers, no Latin headers, no overflow), `S8-5` (dictionary key parity, now including the new keys). CSV (D-5, D-5b: all rows, BOM, CRLF, injection incl. leading whitespace), XSS (S8-6), read-only (S8-7), filters (S8-9, D-12, WPC-02) all pass.

## Reproduce
Node + Playwright/Chromium; env `YF_TEST_PW` (default login password) and `YF_TEST_NEWPW`. Suites use the path root `/home/claude/s5b/` (adjust `R`; remediation test R-002c needs the protected candidate `5182342935…` at `<R>work/yforms_crew_ui_build.html`). `BUILD=<path>/yforms_wpc_rem1.html node tests/s8_suite.js`; before/after: `BUILD=… node tests/wpc_repro.js` on the original and the remediation file; mutations: `WPC_ROOT=<root> python3 tests/mutation_check.py` (needs the build inputs).

## Limitations / decisions for Yemenia
Not tested: real iPhone/iPad, live cloud, large datasets, screen readers, native Arabic review. Decisions: verified-evidence-only renewal (above); 30/60/90-day windows; compliance-rate definition; whether crew filters should hide unlinked tasks (current behaviour: hidden and counted); attendance is not recorded (planned trainees only); no instructor-hour or utilisation thresholds defined.
