# WP-C REM4: Finding 3 residual defects. READY FOR INDEPENDENT VERIFICATION (not accepted)

| | |
|---|---|
| Candidate | `releases/wpc-rem4/yforms_wpc_rem4.html`, 1,467,903 B |
| SHA-256 | `50cae5699684bcbe286c206ccb0c52eb090cb0df94a261ecfae17e4439d10f9c` |
| Branch / start | `claude/wpc-s8-rem4`, started from REM3 `1f8e2fd80c8931bdd924712190bdde6909ccb69e` (`29dcfb85…`); REM3 untouched |
| Changed files | `source/src_v3/yf-s8.js` (7 edits, `evidence/source_diff_REM3_to_REM4.diff`), `tests/s8_suite.js`, `tests/mutation_check.py`, `tests/reg_r28_assertions.js` (copied so the S2 suite is runnable; password literals replaced by env reads) |

## Rule implemented
One helper, `okId(v) = nz(v) !== ''`, using the module's existing `nz` normaliser (null, undefined, '' and whitespace are invalid). An invalid ID gives no crew attribution; the record itself is kept and counted as an orphan. Valid IDs keep their original raw-string semantics (no trimming of valid IDs).

## Defect traceability
| Defect | Original location (REM3 source) | Repair | Regression tests | Mutation tests | Result |
|---|---|---|---|---|---|
| REM4-01A trByCrew | `trByCrew` index | invalid `crew_id` is not indexed | T01–T05, T14 | R4-01 (killed by T14), R4-09 | fixed |
| REM4-01B itemsOf | `itemsOf` lookup | invalid crew ID never looks up records | T01–T03, T14, T15 | R4-02 (killed by T14, T15), R4-09 (T01–T03…) | fixed |
| REM4-01C crew_compliance | `crewRows`/`itemsOf` | no records inherited through a blank key; orphans excluded | T09, F-3b | R4-09 | fixed |
| REM4-01D expirations | `allItems` from `itemsOf` | same path; own credentials keep own source | T10, F-3b | R4-05, R4-06, R4-09 | fixed |
| REM4-01E evidence_gaps | `crewIds` / `trScope` | no blank ID in the identity set; invalid records not in `trScope` | T11, T12b, F-3b | R4-03 | fixed |
| REM4-01F KPIs | `k_recorded`, `k_unverified`, `k_pending` | derive from `trScope`; orphans stay in `dq.orphan` | T12, F-3b | R4-03, R4-05, R4-06 | fixed |
| REM4-02 crewItems collision | `crewItems.set(String(c.id), it)` | keyed by the crew record object (same references in `crewRows`/`allItems`) | T06, T06-order, T07, T07-order, T07a, T07a-order, T09, T12b | R4-04 | fixed |
| Orphan counting | `trAll.forEach(...)` | `okId` check before `crewById` | T04, T05, T14, T13 (results) | R4-07 (killed by T14) | fixed |

## Tests (headless Chromium, synthetic data)
- `s8_suite.js`: 96/96. 76 from REM3 kept (F-3b rewritten), 20 new: T01–T03, T04, T05, T06, T06-order, T07, T07-order, T07a, T07a-order, T08, T09, T10, T11, T12, T12b, T13, T14, T15. T09–T12 and F-3b use one mixed fixture: two empty-ID crew, one whitespace-ID, one missing-ID, two valid crew, orphan records with `''`, whitespace, missing and null references, and a genuine expiry and evidence gap. F-3b now checks orphan count, crew_compliance, expirations, evidence_gaps, k_recorded, overview KPIs and valid-crew preservation separately. T14/T15 test the literal-string collision (missing/null reference vs a crew whose real ID is the text "undefined" or "null").
- **REM3 versus REM4** (`evidence/s8_suite_new_vs_REM3.txt`): the new suite fails 17 tests on REM3 (T01–T03, T06 x2, T07a x2, T07 x2, T09–T12, T12b, F-3b, T14, T15) and passes 96/96 on REM4. T04, T05, T08, T13 pass on both (valid-behaviour guards).
- **Preserved fixes:** F-1a–c (headcount-only sessions visible; enrolled sessions still filtered), WPC-02g (no filter changes nothing), F-2a/b (department KPI), F-4a (blank rooms, `k_rooms`) all pass.
- **Full regression** (`evidence/regression_rem4.txt`): s8 96, s2 48, s3 47, s4 30, crew 24, crew_ui2 36, crew_ui2_new 23, remediation 20, sync 9, ds 15, consolidated 3, wpa 4 = 355 passed, 0 failed.

## Mutation testing (`evidence/mutation_results.json`, harness `tests/mutation_check.py`)
43 mutations applied (each checked as applied and syntactically valid, run against the suite, source restored, unmutated rebuild re-run: no failures). **Killed 42, survived 0, equivalent 1, invalid 0, unapplied 0.** The equivalent mutant is R4-08 (`crewById` keeping blank IDs): every lookup path already has its own `okId` guard, so removing this one changes no output; it is reported as equivalent, not killed. R4-01 and R4-02 are each killed only by the literal-"undefined" tests, because the other guard also covers the plain blank case; R4-09 (both removed) is killed by T01–T03.

## The 48 S2 tests
They need `base/Y-FORMS_v1.0.0.0.html` (the official baseline, SHA-256 `64bdf57fe523ee25f57dd4ac562012b8c92dcdee5836ec7c7ce536ad22ec5b5c`, 1,244,842 B, read-only file mode), `work/yforms_s2_ported.html` and `tests/reg_r28_assertions.js`, under the root given by `YF_ROOT`. The baseline is not in the repository. I ran them where the authentic baseline exists and its hash matched (48/48 there, see regression file). Anyone without that exact file cannot run them, and a blocked run is neither a pass nor a fail. I did not create a substitute.

## Self-audit (before handoff)
Blank or whitespace ID as a lookup key: no, every path uses `okId` (T01–T05). Missing ID becoming the string "undefined": no (T14, T15). Invalid-reference record in crew_compliance, expirations or evidence_gaps: no (T09–T11). `k_recorded` inflated: no (T12). Two invalid-ID crew overwriting each other: no (T06–T07a). Mixed fixture interaction: none found. Valid crew attribution: preserved (T08, T09). F1, F2, F4: passing. Remaining limitation: a crew whose real ID has leading or trailing spaces is looked up by the raw string, as before.

## Not tested
Real devices, live Firebase, large data, native Arabic review. Not independently verified or accepted.
