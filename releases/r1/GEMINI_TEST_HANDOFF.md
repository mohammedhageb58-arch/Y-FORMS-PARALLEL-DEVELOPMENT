# Candidate for independent testing: R1-C1
Exact file: releases/r1/yforms_r1_c1.html on branch claude/remediation-r1
SHA-256: 0480205e1e1f7453a6598f5845c71f8a5fa81d77c1429109048a1dd10cdb274d   (1,421,489 bytes)
Frozen previous candidate (do not retest instead of this one): qa/s4/consolidated/yforms_consolidated_build.html, 819a0ab0f8e0b548573d1960cf4a7b5b813dd5b0c02ea2e94a423606071ec264.

Please test this exact file and report its hash in your report. Later candidates will get new hashes (R1-C2, ...); do not mix them.

## What changed since 819a0ab0
- Fix to my own earlier claim: the frozen 819a0ab0 build did NOT contain the snapshot-restore dialog change (yf-s2-ui.js was not used by the build script). It is fixed in R1-C1 and checked in the built file.
- The 3 remaining native dialogs (apply update, daily e-mail limit, inspector check) now use the shared dialog (YDS.syncConfirm).
- DEF-016: changing rank/fleet/base on the crew form records an assignment (history); no drift.

## Run the tests
Needs node + playwright + chromium. Set the test login in the environment (not stored in the repo): YF_TEST_PW (default login password) and YF_TEST_NEWPW (new password for the forced change). Staff id 82900.
cd releases/r1/tests && BUILD=<absolute path to the html> YF_TEST_PW=... YF_TEST_NEWPW=... node <suite>.js
Suites: s2 s3 s4 crew crew_ui2 crew_ui2_new remediation sync ds consolidated wpa (file names *_suite.js). Last run by me: 265 passed, 0 failed (headless Chromium; sync suite uses a mocked Firebase endpoint).
Build from source: CAN=1 CREW=1 python3 source/build_s2.py (needs the original baseline and src/ files from qa/s4/consolidated/source and the baseline html).

## Reconciliation with Gemini canonical e95badae (commit 3b87e0b)
That build = fonts patch + YDialog at 7 call sites + a simple S8 mount. All three are covered in R1-C1 (fonts: same; dialogs: shared YDS instead of YDialog, 100% of workflows incl. those Gemini missed; S8 mount: adopted with XSS/formula/CSV/RTL fixes). Nothing in e95badae is missing from R1-C1 except YDialog itself (deliberately not used). Gemini's database.rules.json is not carried: incompatible with the app (see audit report section 2 item 8).
