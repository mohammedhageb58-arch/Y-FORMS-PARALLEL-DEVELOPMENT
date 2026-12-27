# Y-FORMS Final Consolidation & Release Acceptance Audit (2026-12-27)

Auditor/integrator: Claude (lead developer). Acceptance authority: ChatGPT / owner. This report does **not** declare release readiness.
Test classes: HEADLESS = Chromium on the file build with the network blocked. MOCK = headless with a mocked Firebase endpoint. NODE = Gemini's node:test files. No real-device, iPhone Safari, iPad or live-cloud test was run by anyone in this audit.

## 1. Builds and hashes
| Artifact | SHA-256 | Bytes |
|---|---|---|
| Gemini canonical build (repo commit 3b87e0b) | e95badaee31e2bee9db9551d8212b6d438a57c5f4ce4fe4f15403fd0cdfd4994 | 1,411,655 |
| Protected QA candidate (unchanged) | 5182342935a97b30e80c3f4a7b5c61bed0f9fc8b61cdd39a40cfbf3410e90e9c | 1,376,338 |
| Remediation build handed to Gemini (qa/s4/remediation, unchanged) | 92c83ec0fe8b684becef2d6ba692a53fa6b98d3f67a48f6f7f94af3156c04b0c | |
| **Consolidated candidate (this audit, NOT accepted)** | 819a0ab0f8e0b548573d1960cf4a7b5b813dd5b0c02ea2e94a423606071ec264 | 1,419,438 |

## 2. Discrepancies between reported completion and evidence
| # | Claim (docs/YFORMS_POST_DEVELOPMENT_REVIEW_PACKAGE.md or tests) | Evidence | Verdict |
|---|---|---|---|
| 1 | Status "RELEASE READY (SHOWCASE CONFIRMED)" | Items 3-10 | FALSE |
| 2 | Canonical build is 1,408,542 bytes | File is 1,411,655 bytes (1,408,541 characters) | Inaccurate |
| 3 | "48 test suites pass" | npm test = 48 tests in 8 files, 0 suites; re-run 48/48. Most are fixture, static or regex checks; 5 read the HTML as text. None runs the canonical app in a browser | Passes, but proves little about behaviour |
| 4 | DEF-013: native dialogs eliminated from operational workflows | 6 native calls remain in the canonical build, including the destructive snapshot restore, S3 demo-rule load and S3 task generation (my S3 UI tests fail on it: S3-UI-3, S3-UI-4). YDialog has no role=dialog or aria-modal, no focus trap, and hard-coded inline colours instead of design tokens | NOT RESOLVED (partly done) |
| 5 | DEF-014 resolved, no silent sync suppression | `if (window.__skipCloudPush) return;` still present; no offline status, queue or retry | FALSE |
| 6 | DEF-015 immutable linked versions | Executed on the canonical build: updateTraining edits in place, needs no reason, creates no new record, no supersedes link (0 occurrences of supersedesId) | FALSE |
| 7 | DEF-016 "rank/fleet changes synchronize assignments" | Only a SCALAR_DRIFT diagnostic exists | Overstated |
| 8 | DEF-019 rules deployed and verified for 8 roles | Rules were only written into the repo. The test is regex matching on rule text. No emulator, no CLI, no deployment. firestore.rules is for a database the app does not use. database.rules.json is incompatible with the app: the app reads and writes one path (/yptrms_state.json) with no Firebase Auth token, while the rules set root .write=false, require auth to read, define no rule for that path and key roles off users/$uid, which no code creates. Deploying them would block all sync | NOT RESOLVED, EXTERNALLY BLOCKED (section 7) |
| 9 | S8 "10 operational domains", engine mounted | A new ~250-line runtime script, not the reviewed 2,392-line TypeScript engine. 7 domain tabs; only Overview, Crew and Tasks have content; 4 show placeholder text claiming data is loaded. Reads legacy crew.creds only (ignores trainingRecords, evidence, rules). Tasks table silently truncated to 30 rows. Invented defaults ('Aden' base, 'Training' department) | Overstated |
| 10 | S8 safe rendering and CSV | Stored XSS: crew names and task titles were inserted into innerHTML unescaped (reproduced: a handler executed). Compliance formula used (active - expired credentials) / active crew, so one member with 3 expired credentials counted 3 times. Header alignment centred and English-only in Arabic mode; `dir` flips the whole document | DEFECTS (fixed in the consolidated candidate) |
| 11 | Offline compatibility | Google Fonts removed in both builds. Baseline code still requests unpkg.com (supabase-js) and openrouter.ai at startup; the app starts without errors with them blocked | Limitation |

## 3. Changes in the consolidated candidate (integration defects within my authority)
Consolidated = my remediation sources (src_v3) + Gemini's S8 tab mount and font patch, with corrections. Gemini's YDialog patches were not used: they would duplicate and conflict with the shared design-system dialogs (YDS).
| Item | Files / functions | Before | After | Evidence |
|---|---|---|---|---|
| S8 XSS | src_v3/s8_engine.html, new E() on every inserted value | markup executed | shown as text | CO-5 |
| S8 compliance rate | getMetrics | credential count in numerator | share of active crew with no expired credential; n/a when no crew | CO-4 |
| S8 CSV | escapeCsvCell | leading space/NBSP/zero-width/newline/fullwidth not neutralised; negatives became text | neutralised; numbers stay numeric | CO-6, CO-7 |
| S8 placeholders | renderContent | 4 domains claimed data | say "not implemented in this build" | CO-3, code |
| S8 RTL headers, local date | th style, getMetrics | centred; UTC date | text-align:start; local date | CO-8, code |
| Fonts | build step in tools/build_s2.py (CAN=1) | Google Fonts | system font stack | CO-1 |
| DEF-013 | src_v3/yf-ds.js (shared design-system dialogs YDS: role=dialog/alertdialog, aria-modal, Tab trap, Esc, Enter, required-reason validation, 44px targets, bottom sheet at 390px, logical RTL properties, system fonts); call sites: yf-s3-ui.js (4), yf-s4-crew-ui.js (4), yf-s4-tasks.js (1), yf-s2-ui.js (1) | native alert/confirm/prompt | YDS promises | DS-1..6; s3, s4, crew_ui2 suites adapted |
| DEF-014 | REM hook around scheduleCloudPush/pushNow in tools/build_s2.py | background writes never pushed; failed push never retried | deferred 5 s but never dropped; persisted pending flag; status chip (Synced / waiting / syncing / offline / retrying); retry 5 s to 5 min; online/offline events; YSync API | SY-1..8 (MOCK) |
| DEF-015 | src_v3/yf-s4-crew.js correct(), versionsOf(); core live(); UI reason fields | in-place edit | reason required; new version linked by supersedes; original kept with actor and time; evidence links carried; qualification states untouched; unchanged edit creates nothing | R-015, UI-AS-6, UI-TR-6 |
Earlier remediation (DEF-001..012, 016-018) is carried unchanged; evidence R-001..R-018.

## 4. Test evidence (consolidated candidate 819a0ab0...)
| Suite | Class | Result |
|---|---|---|
| s2_suite | HEADLESS | 48/48 |
| s3_suite | HEADLESS | 47/47 (2 expectations adapted, section 6) |
| s4_suite | HEADLESS | 30/30 |
| crew_suite | HEADLESS | 24/24 |
| crew_ui2_suite | HEADLESS | 36/36 |
| crew_ui2_new_suite | HEADLESS | 23/23 |
| remediation_suite | HEADLESS | 20/20 |
| sync_suite | MOCK | 9/9 |
| ds_suite | HEADLESS + STATIC | 13/13 |
| consolidated_suite | HEADLESS | 9/9 |
| **Total** | | **259 passed, 0 failed** |
| Gemini npm test | NODE | 48/48 (re-run at commit 3b87e0b) |

The same suites on Gemini's canonical build (dialog suites driven by a YDialog responder): s2 48/48, s3 45/47, s4 30/30, crew 24/24, crew_ui2 36/36, ui2_new 23/23, remediation 19/19 (pre-DEF-015 test set). Its sync suite could not run (no YSync).

## 5. Defect-by-defect disposition (consolidated candidate)
| Def | Status | Evidence / limitation |
|---|---|---|
| 001 | COMPLETED WITH LIMITATIONS | R-001, R-001b. Crew records that exist only on the device are not merged on first pull, deliberately, to avoid mixing demo and real crew. Proposed fix, not built: on first pull list the local-only crew by Staff ID and let an administrator import / keep local / discard each, never automatically |
| 002 | COMPLETED AND VERIFIED (headless) | R-002, R-002c (QA-candidate chains still verify) |
| 003 | COMPLETED WITH LIMITATIONS | R-003, R-003b. The Archive dialog click path is checked by static source only |
| 004 | COMPLETED AND VERIFIED (headless) | R-004 |
| 005, 006, 007, 008, 010, 011, 017, 018 | COMPLETED AND VERIFIED (headless) | R-005..R-018 |
| 009, 012 | COMPLETED WITH LIMITATIONS | static source checks only; no end-to-end form test |
| 013 | COMPLETED WITH LIMITATIONS | S2/S3/S4 modules and S8 clean (DS suite). 3 native dialogs remain in baseline Comms Center / preflight code: apply update, daily e-mail limit, inspector checklist |
| 014 | COMPLETED WITH LIMITATIONS | MOCK only; whole-state sync unchanged; no live Firebase evidence |
| 015 | COMPLETED WITH LIMITATIONS | assignments and training records only; evidence and qualification records keep their administrator-only edit rules and are not versioned |
| 016 | COMPLETED WITH LIMITATIONS | diagnostic only; scalar rank/fleet/base edits are not locked |
| 019 | EXTERNALLY BLOCKED | section 7 |

## 6. Independent justification of the two adapted S3 expectations
1. S3-AP-1: the approver default became fail-closed (DEF-007). The old test approved with the administrator who had proposed. It now asserts that same-person approval is denied, then opts out explicitly with setApprovers({separate_proposer:false}). The control is tested, not removed.
2. S3 approval block: the old test retired every rule to isolate a scenario, but retired rules were still evaluated because of the DEF-006 dead filter. The test now re-saves the scenario rule as active, and R-006 asserts that a retired rule leaves activeRules.
Neither change weakens an assertion.

## 7. DEF-019: exact blockers
I verified the incompatibility and have not shipped rules I cannot test. Needed: (a) ChatGPT's authorization requirements document, which is not in the repository or this session; (b) a decision on how users authenticate to Firebase (custom tokens or another provider), because the app has no Firebase identity today; (c) Firebase project access to deploy, plus the emulator or CLI, which are unavailable in this workspace (no network). Until then no authenticated, role-based or cross-user-isolation test can run, and the live database stays under its existing rules.

## 8. S8 status (separate from S4)
S8 is mounted and usable for crew roster, expiry KPIs and tasks (3 of 7 domains), with the defects above corrected. The reviewed TypeScript engine's findings (D-1..D-13: renewed qualifications still counted as expired, missing expiry shown as valid, soft-deleted and duplicate records counted, and others) are NOT ported. The single-file S8 uses legacy credentials only, so its figures can disagree with the eligibility engine.

## 9. Self-audit
| Area | Result |
|---|---|
| Requirements | accounted for; DEF-019 and the first-sync gap are not closed |
| Implementation | files and functions in section 3 |
| Integration | built from sources by tools/build_s2.py (CAN=1 CREW=1); 10 suites run on the built file |
| Functionality | S8 tabs, CSV download, dialogs, sync status and corrections exercised headless |
| Regression | 259/259 headless; Gemini 48/48 |
| Defects | open or limited items in sections 5 and 7 |
| Security | rules blocked; S8 XSS fixed; permissions remain application-level only |
| Data integrity | old history chains verify; no destructive migration; superseded versions kept. Not tested: restore of a real production export |
| UI | 390px overflow checked for dialogs and S8; 320/768/1280 for the crew UI (earlier suite). Not tested: iPhone Safari, iPad, real touch, Arabic wording. S8 table headers remain English; most screens are not yet on the shared tokens |
| Delivery | build, sources, tests and this report in the repo under qa/s4/consolidated |
| Readiness | NOT release ready: DEF-019 blocked, design system partly applied, S8 partial, no real-device or live-cloud test |

## 10. Next sequence
1. Authorization requirements and Firebase authentication decision (DEF-019). 2. First-sync reconciliation dialog. 3. Port the S8 engine fixes and replace the 4 placeholder domains. 4. Apply the shared design tokens to the remaining screens. 5. Real-device and live-cloud test plan for the owner.
