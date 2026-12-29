# Discrepancies: claimed progress versus repository evidence

| # | Claim or record | Evidence found | Effect |
|---|---|---|---|
| 1 | My dashboards 1-4 (S1 95, S2 85-87, S3 75, S4 75-80, S5 60, S8 70 ...) | Estimates against exit criteria, no weights | Superseded; not calculations |
| 2 | `releases/r1/PROGRESS_DASHBOARD.md` shows WP-B and WP-C "Not started" | R1-C2 and WP-C candidates exist on other branches | Stale on its branch |
| 3 | Gemini canonical e95badae: DEF-013/014/015/019 resolved, "release ready" | Consolidation audit: 6 native dialogs remained, `__skipCloudPush` present, in-place edits, DEF-019 rules never deployed or emulator-tested | Claims unsupported; not counted |
| 4 | S8 documents at a5d1fb1 claimed 29 own tests | 13 executed | Not counted |
| 5 | S2 report says 45/45 | Current s2 suite is 48/48 | Stale count |
| 6 | `main` @ 8a1c528 as "the" repository state | WP-A/B/C live only on `claude/*` branches | Main under-represents work; also means no branch holds an integrated build |
| 7 | Combined WP-B+S8 dev build in `/home/claude/s5b` (17fc06d0…) | Uses pre-REM2 S8; not published | Not counted as integration |
| 8 | Gemini S4 plan 40 cases and S5 plan 42 cases | 0/40 and 0/42 production tests executed (last record) | Independent-verification credit 0 for S3-S5 |
| 9 | "48 blocked baseline tests" | I ran the 48-test s2_suite: 48/48 here; outside runs need env, base/ and work/ files | Environment issue, not a pass/fail record |
| 10 | WP-B and WP-C acceptance | Stated by owner message; reports not in repository | Represented as conditional; conditions missing |
| 11 | Repository visibility | Earlier recorded private (404), now public | Minor record inconsistency |
