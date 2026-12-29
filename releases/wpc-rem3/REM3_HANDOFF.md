# WP-C REM3 candidate: closes the four carried WP-C findings. READY FOR INDEPENDENT RE-VERIFICATION (not accepted)

REM2 (`361376c`, `dba1ff9e…`) is unchanged. This is a separate branch/candidate; WP-A, WP-B, main untouched. Only `source/src_v3/yf-s8.js` and the S8 tests changed.

| | |
|---|---|
| File | `releases/wpc-rem3/yforms_wpc_rem3.html`, 1,467,780 B |
| SHA-256 | `29dcfb854d12216ccc12d00045d332cf3dba676569fbac8735643c215cc1329b` |
| Branch | `claude/wpc-s8-rem3` (from REM2 361376c) |

## Findings and fixes
| # | Finding | Fix | Tests |
|---|---|---|---|
| 1 | Headcount-only sessions disappear under crew/fleet filter | Sessions with no enrolment list stay visible (cannot be attributed) and are counted in a new data-quality line; sessions with an enrolment list but nobody in the selection are still hidden and counted. Instructors, rooms and overview follow. | F-1a, F-1b, F-1c; WPC-02a–d, 02g updated |
| 2 | Department KPI and filtered table disagree | KPI = master-list departments in the rows actually shown (filtered or not) | F-2a, F-2b |
| 3 | Blank crew IDs falsely match blank-ID crew | Blank ids are ignored for crew scope, lookup, task links, results and training records (orphans counted); blank-ID crew records stay listed and diagnosed | F-3a, F-3b, F-3c |
| 4 | Blank room names produce empty NOCAP rows | Rooms without a name create no row and are counted in a data-quality line; `k_rooms` counts named rooms only | F-4a |

## Decision for the owner
Finding 1: a headcount-only session is kept visible under a crew filter, flagged in the data-quality notes. The alternative (hide it) is what REM2 did. Please confirm which is wanted. REM2's tests WPC-02a–d and 02g encoded the hiding behaviour and were updated accordingly; they are the only pre-existing tests changed. Sessions with a blank room name still show in the sessions table with the existing no-capacity flag (not part of the finding).

## Evidence (headless Chromium, synthetic data)
- `tests/s8_suite.js`: 76/76 (67 REM2 tests, 5 updated, 9 new F-tests).
- Against the REM2 build the suite fails 13 tests (`evidence/s8_suite_new_vs_REM2.txt`): 8 of the 9 new F-tests plus 5 updated tests (F-1a to F-1c, F-2a, F-3a to F-3c, F-4a fail; F-2b passes on REM2 as a negative test); this is the before/after proof.
- Mutation testing: 35/35 caught (`evidence/mutation_results.json`). One equivalent mutant (redundant blank-id filter in `linkIds`, already excluded by the scope set) was dropped and is documented in `mutation_check.py`.
- Regression (`evidence/regression_rem3.txt`): s8 76, s2 48, s3 47, s4 30, crew 24, crew_ui2 36, crew_ui2_new 23, remediation 20, sync 9, ds 15, consolidated 3, wpa 4 = 335 passed, 0 failed. firstsync not applicable (no WP-B).
- Prerequisites for the non-S8 suites are as in the REM2 handoff (env vars, `YF_ROOT`, base/ and work/ files). Published tests read passwords from env.

## Not tested / limitations
Real devices, live Firebase, large datasets, native Arabic review (the two new Arabic dq strings are unreviewed). Not independently verified.
