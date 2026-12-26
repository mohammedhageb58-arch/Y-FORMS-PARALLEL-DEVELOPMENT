# Y-FORMS S4 Remediation and S8 Integration Assessment (internal QA, 2026-12-26)

Not a production release. Owner holds acceptance authority; ChatGPT is independent technical supervisor.

## Hashes (SHA-256)
| Artifact | SHA-256 |
|---|---|
| Original baseline Y-FORMS_v1.0.0.0.html | 64bdf57fe523ee25f57dd4ac562012b8c92dcdee5836ec7c7ce536ad22ec5b5c |
| Protected QA candidate (unchanged) | 5182342935a97b30e80c3f4a7b5c61bed0f9fc8b61cdd39a40cfbf3410e90e9c |
| UI-enhanced candidate (UI2, unpublished) | e723b5ed7ab71d98e1fa30afc8e6ba2f89f34f950f32bf6416f7e9765b318f09 |
| Remediation candidate (new, internal) | 92c83ec0fe8b684becef2d6ba692a53fa6b98d3f67a48f6f7f94af3156c04b0c |

## S4 defect closure (headless Chromium, file build, network blocked; no real device, no live cloud)
Suites on the remediation candidate: s2 48/48, s3 47/47 (2 expectations adapted, below), s4 30/30, crew 24/24, crew_ui2 36/36, crew_ui2_new 23/23, remediation 19/19.
Adapted existing tests: S3-AP-1 (approver default is now fail-closed; test opts out explicitly and asserts same-admin denial), S3 approval block re-saves G.EVREQ (retired rules are now correctly not evaluated; the old test relied on the DEF-006 bug).

| Def | Sev | Status | Evidence |
|---|---|---|---|
| 001 | Crit | FIXED (crew local-only records not merged: documented limitation) | R-001, R-001b |
| 002 | Crit | FIXED, old chains still verify | R-002, R-002c |
| 003 | Crit | FIXED (delete blocked when referenced, Archive offered) | R-003, R-003b; UI dialog STATIC only |
| 004 | Crit | FIXED (non-admin can record, not verify/edit evidence) | R-004 |
| 005 | High | FIXED (quarantine copy + notice) | R-005 |
| 006 | High | FIXED | R-006 |
| 007 | High | FIXED, default fail-closed | R-007 |
| 008 | High | FIXED | R-008 |
| 009 | High | FIXED in code, verified STATIC only (no end-to-end form test yet) | R-009s |
| 010 | High | FIXED, quota test | R-010 |
| 011 | Med | FIXED (YS4.refresh called) ; training-evidence/YRules link remains a design item | R-011 |
| 012 | Med | FIXED STATIC only | R-009s |
| 013 | Med | OPEN (prompt/confirm/alert) | - |
| 014 | Med | OPEN, needs decision | - |
| 015 | Med | BLOCKED: supersession-link policy | - |
| 016 | Med | Diagnostic only (SCALAR_DRIFT); lock deferred | R-016 |
| 017 | Med | FIXED | R-017 |
| 018 | Low | FIXED | R-018 |
| 019 | High | Not a code fix: application-level RBAC; server-side RTDB rules must be supplied/verified by the owner | - |

## S8 assessment (commit a5d1fb1703f94d685215b341ea6c9108ff27f4d0)
- All 28 hashes listed in docs/S8_TEST_EXECUTION_REPORT.md match the files at this commit (the "19" figure corresponds to a subset; 28 are listed).
- Gemini's own tests: executed here, `node --test tests/s8-reporting.test.mjs` = 13/13 pass. Gemini's documents claim 29/29; the count differs and should be explained. tsc and vite build were not re-run (no install).
- It is a separate React/TypeScript/Vite scaffold, not part of the single-file app. Do not merge wholesale.
- CSV: escapeCsvCell neutralises = + - @ tab CR and quotes correctly. Gaps: leading-space-then-formula, and negative numbers become text.
- Data: adapter is read-only (no storage writes found) and reports unavailable collections instead of inventing values. Classes/programmes/test results depend on collections that S4/S5/S7 do not yet provide.
- index.html loads Google Fonts: not offline-compatible; must be replaced by system fonts or embedded fonts in the single file. App.tsx/index.css/index.html are standalone host shell changes, not for the canonical app.
- Not reviewed in depth: metric formulas line by line (2,392-line engine), RTL/responsive rendering (no browser run), Arabic text.
- Port plan: take engine calculations and CSV safety as plain JS into a new YReports module reading YCrew/YRules via public APIs; rebuild UI in the shared design system; drop the React shell and fonts.

## Next sequence
1. Owner decisions: DEF-013/014/015/019. 2. End-to-end form tests for DEF-009/012 and delete dialog. 3. Shared design tokens applied to S4 screens. 4. Port S8 engine to YReports with tests. 5. Dashboard for showcase.
