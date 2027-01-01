# Y-FORMS outstanding task register (1 Jan 2027, lead developer: Claude)

Baseline: Gemini ledger (29 Dec, 47 deliverables) + repository state at this date. Implementation is not acceptance; nothing below is accepted until the owner/ChatGPT says so. Evidence for completed items is in `releases/unified-rc1/` and `releases/unified-rc2/`.

Legend: OWNER = Claude, COP = Copilot (isolated branches only, never the single-file core, never main). Class: NOW (implementable), DEP (blocked by upstream), DEC (owner decision), TEST (needs owner hands-on).

| ID | Stage | Task | Class | Owner | Branch | Acceptance criteria |
|---|---|---|---|---|---|---|
| T01 | S10-01 | Unified build WP-A + WP-B + S8 REM4 | NOW — DONE (rc1/rc2) | Claude | claude/unified-rc1 | Builds; 13 suites executed; R1-C2 base byte-reproduced |
| T02 | S9-01 | DEF-WPB-AUTH-01 admin guard on YSyncReview.addLocal/mark | NOW — DONE (rc2) | Claude | claude/unified-rc1 | New suite fails on rc1, passes on rc2 |
| T03 | S5-04 | Training Planner module, browser-verified | NOW — DONE (isolated) | Claude | claude/s5-planner-remediation | 67/67 node tests; 17/17 Chromium on styled build in CI |
| T04 | S5-04 | Embed planner in the single-file app as a tab (shared YDS look, EN/AR, RTL) | NOW | Claude | claude/unified-rc2-planner | Planner usable inside the unified HTML; no regression in 13 suites; 390px check |
| T05 | S5-04 | Planner EN/AR dictionary + RTL in the React module | NOW | COP | copilot/s5-planner-i18n (from claude/s5-planner-remediation) | Node tests for key parity; Playwright RTL screenshot in CI; no engine changes |
| T06 | S2-03 | E2E crew form validation tests DEF-009/012 | NOW | Claude | claude/unified-rc1 | New suite passes on rc2; fails on a mutated build |
| T07 | S2-04 | Drive Comms screens E2E | NOW | Claude | claude/unified-rc1 | Suite passes on rc2 |
| T08 | S6-05 | Crew import end-to-end + duplicate Staff ID rejection | NOW | Claude | claude/unified-rc1 | Import suite: valid, duplicate, malformed rows; no data loss |
| T09 | S3-04 | Evaluation snapshot UI (D3) merged into unified | NOW after T01 | Claude | claude/s3-d3-snapshot -> unified-rc2 | S3 suite incl. S3-SNAP-1..7 on unified; S4-GEN-3 made date-relative |
| T10 | S3-03 | Evidence verification linkage & approver role | DEC (rule-vs-record linkage) | Owner | — | Owner states the linkage rule |
| T11 | S8-03 | REM4-DEF-01/02 (resources.fss, evidence_gaps.legacy) | NOW (already assigned, do not reopen otherwise) | COP | copilot/rem5 | T16/T17 tests pass; 96/96 + regression |
| T12 | S8-04 | >1,000-crew performance benchmark (node/CI) | NOW | COP | copilot/s8-perf | Benchmark on synthetic 1,200 crew with recorded timings; print CSS check in Chromium |
| T13 | S9-04 | Run DEF-019 emulator tests in CI (JRE + Firebase Emulator, NO deploy, NO secrets) | NOW | COP | copilot/s9-emulator-ci | CI run URL with pass/fail counts against DRAFT rules |
| T14 | S9-02/03 | Approve D-1..D-13; Firebase provider; deploy rules; Auth flow | DEC | Owner | — | Approved matrix; then Claude implements T15 |
| T15 | S9-03 | Firebase Auth sign-in/token flow in client | DEP on T14 | Claude | later | Emulator + unified suites |
| T16 | S4-02..05 | Rank configurability, Yemenia rules, OM-D inputs, policy decisions | DEC | Owner | — | Owner-supplied inputs only; nothing invented |
| T17 | S5-02/03 | Task-generator QA plan (42 cases), legacy auto:* consolidation, workflow E2E | DEP on T16 + missing contracts MISSING-01..20 | Claude | later | — |
| T18 | S7-03 | Design tokens/RTL across remaining legacy tabs | NOW (large) | Claude | claude/unified-rc2-ui | Per-tab checks at 390/768/1280, EN/AR |
| T19 | S7-04 | Real iPhone/iPad, screen-reader, native Arabic review | TEST | Owner | — | Owner protocol results |
| T20 | S10-03 | Live Firebase multi-client E2E | DEP on T14 (+T13) | Claude/COP | later | Two real clients, live cloud |
| T21 | S1-01/04 | Commit baseline v1.0.0.0 and S1 exit checklist | DEC/owner file | Owner | — | Baseline file supplied |
| T22 | S11 | Showcase RC + demo seed + handover | NOW after T04/T09 | Claude | claude/showcase-rc | End-to-end demo script executed |
| T23 | S5/CI | Review Gemini workflow permissions (D10) | DEC | Owner | — | Decision to keep/limit/remove |

Sequence: T01 -> T02 -> T06/T07/T08 (parallel) -> T09 -> T04 -> T22. Copilot in parallel: T05, T11, T12, T13. T14/T16 unblock T15/T17/T20.

## Status update 2027-01-02 (evidence-backed; not independently verified)
| Task | Status | Commit | Evidence |
|---|---|---|---|
| T01-T03 | COMPLETED WITH LIMITATIONS | RC1 / RC2 `8aadce26` | unified build, WP-B admin guard (wpb_auth 5/5) |
| T06 crew-form E2E | COMPLETED AND VERIFIED (headless) | `b1d2833` | 12/12; mutation-sensitive |
| T07 Comms E2E | COMPLETED AND VERIFIED (headless) | `f3450c6` | 13/13; mutation-sensitive |
| T08 import / duplicate Staff ID | COMPLETED WITH LIMITATIONS (defect fixed in RC3; .xlsx parser not tested) | `2db3102` | 14/14 |
| T09 D3 snapshot UI | COMPLETED WITH LIMITATIONS (headless) | `8ce66fa` (RC4) | s3 54/54, s4 30/30 |
| T04 embed S5 planner | RE-SCOPED: legacy planner already has clash checks and views; React module stays standalone (PR #3 draft) | n/a | owner may overrule |
| T22 showcase candidate | READY FOR INDEPENDENT VERIFICATION: RC4 | `8ce66fa` | mobile 390px smoke 11/11 (emulated) |
