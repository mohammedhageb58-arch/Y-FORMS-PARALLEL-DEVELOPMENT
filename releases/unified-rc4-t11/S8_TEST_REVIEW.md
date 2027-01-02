# T11 handover: review of the 16 S8 checks (production HTML unchanged)

Production HTML SHA-256 `cd4425e853d3984646cb17afa001b1fa170ee49cb2b02d655a986b41903c1ca7` (not modified in this step).
Suite: `tests/s8_suite.js` in this folder (original REM4 suite plus edits below). Original suite kept at `releases/unified-rc4/tests/s8_suite.js`.

| Check(s) | Classification | Action |
|---|---|---|
| T01, T02, T03 | Invalid-ID negative tests (blank, whitespace, missing). The orphan-record part still holds; only the "own legacy credential is kept" expectation is superseded by T11 | Expectation updated: no expiration, no legacy row, crew total 0, orphan 1, no gap row. Fixture kept invalid on purpose |
| T06, T07a, T07 (+ each `-order`) | Invalid-ID negatives, also testing "two blank-ID crew do not collide or inherit". Collision/inheritance part still holds | Expectation updated: both rows exist, both empty, no expirations. New valid-ID twins T06v and T06v-order keep the original "own credential stays with its owner, independent of order" coverage |
| T09, T10, T11, T12, F-3b, T12b | Mixed fixture mixing invalid IDs with unrelated KPI/orphan checks | Kept as the invalid-ID negative fixture with recalculated expectations (invalid-ID crew: 0 items; expirations 4 rows; legacy 0; k_unverified 1; items 4). New valid-ID fixture T10v and T11v-T12v keeps the legacy-credential, renewal-masking, k_legacy 3 and k_unverified 4 coverage |
| T14 | Invalid-ID negative; its fixture used the text "undefined" as a crew ID, which T11 now treats as invalid | Expectation updated: 3 orphans, nothing attributed |

No fixture was simply swapped to valid IDs in place: each of the 16 either tests the invalid-ID rule or mixes it with other coverage, so the invalid-ID versions stay and valid-ID twins were added. No assertion was removed.
Explicit negatives retained for missing, blank, whitespace and "undefined" IDs: T01-T03, T06/T07 family, T09-T12, T14, T15 and the T11 identity suite (T11-3..T11-8).

## Results (headless Chromium, synthetic data, Firebase mocked; not a real device)
- Updated S8 suite on the T11 build: 100/100 (96 original-count checks + T06v, T06v-order, T10v, T11v-T12v).
- Same updated suite on the original RC4: 84/100; fails exactly the 16 negatives above (so they do test T11).
- T11 identity suite: 11/11 on the T11 build.
- Other suites on the T11 build unchanged from the earlier report (s2 48, s3 54, s4 30, crew 24, crew_ui2 36, crew_ui2_new 23, remediation 20, sync 9, ds 15, consolidated 3, wpa 4, firstsync 9, wpb_auth 5, crew_form_e2e 12, comms_e2e 13, import_e2e 14, mobile_smoke 11; crew_ui UI-SET-2 pre-existing failure).

## Limitations
The text "null" is still a valid crew ID (as in REM5). T05 planner localisation is not integrated or tested here. Real device, Safari, live Firebase, .xlsx parsing not tested. Not accepted; owner testing pending.
