# Y-FORMS Unified RC1 — candidate (NOT accepted, NOT merged, NOT production-ready)

`yforms_unified_rc1.html` — SHA-256 `5cac957e3704195b2b6ba83a7884100c70789f13555545ef61d86f2f4ce6bc86`, 1,473,114 bytes.

## Composition (one single-file app)
- WP-A (R1-C1) + WP-B (R1-C2 first-sync reconciliation): sources from `claude/remediation-r1` @ `0e494fe` (`releases/r2/source`).
- S8 Reporting: WP-C REM4 engine `yf-s8.js` from `claude/wpc-s8-rem4` @ `f58e0aa5` (conditional pass, not accepted; REM4-DEF-01/02 still open, owned by REM5).
- Build script: r2 `build_s2.py` + the two REM4 S8 hunks (root path, `yf-s8.js` mount). Nothing else changed.
- Not included: DEF-019 rules (draft, owner decisions pending), D3 snapshot branch (isolated), S5 Training Planner (separate React app, `claude/s5-planner-remediation`).

## Reproducibility check
The same source tree with the R1-C2 scaffold mount rebuilds the published R1-C2 byte-for-byte (`34ac5cd8…`), so the WP-A/WP-B base is unchanged. The build needs `work/yforms_s2_ported.html`, which is not in the repository (known S1 gap).
Build: `CAN=1 CREW=1 python3 source/build_s2.py`.

## Executed (headless Chromium; Firebase MOCKED; env `YF_TEST_PW`, `YF_TEST_NEWPW`, `BUILD`, `YF_ROOT`)
s2 48/48, s3 47/47, crew 24/24, crew_ui2 36/36, crew_ui2_new 23/23, remediation 20/20, sync 9/9, ds 15/15, consolidated 3/3, wpa 4/4, firstsync 9/9, s8 96/96, s4 29/30.
Failures, both reproduced identically on the published R1-C2 build (so not caused by this merge):
- `S4-GEN-3` — fixture uses a fixed 2027-03-01 expiry and became date-dependent (fixed only in the isolated D3 branch).
- `crew_ui` (older suite, not in the R1-C2 handoff) `UI-SET-2` — migration button click times out.
Logs: `evidence/`.

## Not tested
Live Firebase, two real clients, real devices (iPhone/iPad), Arabic wording of new dialogs, >1,000-crew S8 performance, DEF-019 (not included). Browser-only permissions are application controls, not server security.
