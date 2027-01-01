# Y-FORMS Unified RC2 — candidate (NOT accepted, NOT merged, NOT production-ready)

`yforms_unified_rc2.html` — SHA-256 `8c61cab60b6c5c93b38d0ac6402901e9b48524f58ab11a50f7e3aa7d4306d451`, 1,473,368 bytes.
RC1 (`releases/unified-rc1/`) is preserved unchanged and remains the fallback.

## Change from RC1 (one source file, `src_v3/yf-s4-syncreview.js`)
DEF-WPB-AUTH-01: `YSyncReview.addLocal()` and `.mark()` now require `YData.isAdmin()`. Previously any session could add a local-only crew record or resolve a sync-review item through these functions. This is an application-level control in the browser, not server security (DEF-019 remains EXTERNALLY BLOCKED).

## Executed (headless Chromium, Firebase MOCKED)
Same 13 suites as RC1 with identical results (s2 48/48, s3 47/47, crew 24/24, crew_ui2 36/36, crew_ui2_new 23/23, remediation 20/20, sync 9/9, ds 15/15, consolidated 3/3, wpa 4/4, firstsync 9/9, s8 96/96, s4 29/30) plus new `wpb_auth_suite.js` 5/5.
The new suite FAILS 3 of 5 checks on RC1 (real defect) and passes 5/5 on RC2. Non-admin is simulated by overriding `YData.isAdmin` in the page; a real non-admin login was not exercised.
Pre-existing failures, identical on R1-C2 and RC1: `S4-GEN-3` (fixed-date fixture) and older `crew_ui` `UI-SET-2` (click timeout).

## Not included / not tested
S5 Training Planner (separate React app), D3 snapshot UI, DEF-019 rules and Firebase Auth, live Firebase, real devices, Arabic wording review.
Build: `CAN=1 CREW=1 python3 source/build_s2.py` (needs `work/yforms_s2_ported.html`, absent from the repo).
