# D3: evaluation snapshot UI (S3). READY FOR INDEPENDENT REVIEW (not accepted)

| | |
|---|---|
| Candidate | `releases/s3-d3/yforms_s3_d3.html`, 1,469,682 B |
| SHA-256 | `aaaeb0917af44a700fffb563241f51ba687832ea2afe4155b08300d15033baa4` |
| Branch / base | `claude/s3-d3-snapshot`, started from REM4 `f58e0aa5a54d7756d146012ca62327ad387a9030`. REM4 and all other branches untouched. |
| Source changed | `yf-s3-rules.js`, `yf-s3-ui.js`, `yf-s2-core.js` (3 files; `evidence/source_diff_vs_REM4_base.diff` is the complete diff against the R1 sources the build uses). S8 module unchanged. |

## What it does
- S3 Rules card (administrator only) gets **Save evaluation snapshot**: a confirmation dialog, then one `reqInstances` record per crew member and rule (rule id, rule version, state, requirement status, expiry, as-of date, explanation). Rules, evidence and tasks are not changed.
- **Idempotent:** a record identical in crew, rule, rule version, state and as-of date is never stored twice; a new as-of date or a new rule version stores a new record next to the old ones. The result line reports stored versus already stored.
- A line under the buttons shows the stored snapshot count and the latest as-of date.
- `YRules.run({store:true})` now refuses non-administrators (DENIED, nothing written). Before, the engine wrote with an internal bypass.
- `YData.batch(fn)` (new, in `yf-s2-core.js`): saves the database once at the end instead of once per record. Without it, 1,276 records (the S3 suite state) crashed the page; with it they store in about 1.8 s. It changes no other behaviour: every record still gets its own hash-chained history entry.

## Evidence (headless Chromium, synthetic data)
- `s3_suite.js` 54/54 (47 earlier + S3-SNAP-1 to 7: one record per evaluation, no side effects, idempotent re-save, new as-of date, admin-only (UI and engine), 390px button size, rule-version change). Also now reads `src_v3/yf-s3-rules.js` for its static scans (it read an older copy before).
- Mutation testing (`evidence/mutation_results_d3.json`): 6 applied, 5 killed, 0 survived, 1 equivalent (button shown to everyone: the card is only painted for administrators, so the extra check is defence in depth). Unmutated rebuild passes.
- Full regression (`evidence/regression_d3.txt`): s3 54, s8 96, s2 48, s4 30, crew 24, crew_ui2 36, crew_ui2_new 23, remediation 20, sync 9, ds 15, consolidated 3, wpa 4 = 362 passed, 0 failed.
- Pre-existing, found today: `S4-GEN-3` failed on REM4 itself on 2026-12-31 because its fixture used a fixed expiry date (2027-03-01, now inside a day-count threshold). I made the fixture date-relative (+80 days); the test still checks the same behaviour and passes on REM4 and on this candidate. No product code involved.

## Limits
Headless only. No real devices, live Firebase or large production data. History grows by one entry per stored record (1,276 entries for a snapshot of that size); an archive or retention policy is not defined and would need your decision. Not independently verified or accepted. Stage weights and names: the weights you gave on 26 December list S3 as "Training Governance & Core Workflow" and S4 as "Configuration & Rules", which differ from the stage names in my reports, so I have not mapped this item to a weighted stage; please confirm the mapping.
