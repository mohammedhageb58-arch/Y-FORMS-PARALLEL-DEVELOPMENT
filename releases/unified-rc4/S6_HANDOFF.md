# S6 verification handoff — rebuilt integrated artifact

Status: review-ready handoff for supervisor acceptance. Do not merge without supervisor acceptance.

Base: `claude/t11-rc4-integration` @ `de9f70701b7c92a26f2d9cf2c34705425eae31a1`
Branch: `freebuff/s6-integrity-01`
Fix commit: `d42e43b453c1fbca9fb5fdb85475dfad2861a6bf`
CR-ST-2 test commit: `fa217b2`

## Defect and fix

`YCrew.assign()` accepted a backdated rank/fleet/base assignment whose `from` date was earlier than the open assignment's `from`. It closed the open record with `to < from` and created `BAD_RANGE` history.

The fix refuses that conflicting backdated assignment and leaves the open record unchanged. Regression test `CR-AS-3` was added to `releases/unified-rc4/tests/crew_suite.js`.

## CR-ST-2 resolution

Old assertion:

```js
!/Store\.(add|update|remove)\('crew'|S\(\)\.(add|update|remove)\('crew'/.test(src)
```

Why it failed: `yf-s4-crew.js` line 74 has this call inside `archiveCrew()`:

```js
S().update('crew',id,{status:'Inactive',reason:'Archived',archivedAt:NOW(),archivedBy:YData.who().id})
```

Source evidence: the comment above `refsOf` and `archiveCrew` says `S4-FIX DEF-003: a crew member with linked records cannot be hard-deleted; the safe action is to archive (kept, inactive, audit lineage intact)`. The remediation suite test `R-003` checks that archive keeps records and sets status Inactive, archived stamp and audit history. This write is intentional soft archive, not deletion or an unintended overwrite.

Conclusion: **outdated, over-broad test expectation**, not a genuine defect. The module must not create or delete crew records, but it is designed to archive a crew record by updating its archive fields.

Correction: the static check now:
- rejects any `add` or `remove` on `crew`;
- requires exactly one crew write, an `update`;
- requires that update to match the `archiveCrew()` archive pattern (`status:'Inactive'`, `reason:'Archived'`, `archivedAt`, `archivedBy`).

No legitimate check was removed. Crew creation, crew deletion and extra crew writes still fail the test. `R-003` continues to cover the runtime archive behavior.

## Rebuilt artifact evidence

Established build process: `CAN=1 CREW=1 python3 source/build_s2.py` from the exact `freebuff/s6-integrity-01` source tree.

The repository build input `work/yforms_s2_ported.html` is not tracked (known S1 gap). The input was reconstructed from the published `releases/unified-rc4/yforms_unified_rc4.html` by reversing the build transforms. The unmodified branch `build_s2.py` then built the temporary artifact.

Fidelity:
- Rebuild with parent (`HEAD^`) `yf-s4-crew.js` matches the published RC4 artifact byte-for-byte after normalizing only the already-sanitized `yf-s2-exposed` hash list.
- The rebuilt artifact's `<script id="yf-s4-crew">` block contains the branch source and the S6 guard. The block text equals the branch source except for build-added leading and trailing newlines.
- The rebuilt `yf-s2-exposed` hash list has 3 hashes computed from the sanitized empty `SEED` instead of the 4 original hashes. The original key literals are absent from the repository. No functional code differs.

Artifacts:
- Rebuilt artifact: `/tmp/yforms_s6_rebuilt.html`
- Rebuilt size: `1,502,415` bytes
- Rebuilt SHA-256: `db92c4b69b00aa01173f1eec21cc34ae7f6919f513606c418b2e36f34e213238`
- Baseline artifact: `releases/unified-rc4/yforms_unified_rc4.html`
- Baseline SHA-256: `1be8b1c52678348e5046fe2dbe34efcd25e0ab8caa0d3ab50fa517c5528639c5`

Exact rebuild commands:
```bash
cd /tmp/yf_s6_build
CAN=1 CREW=1 python3 source/build_s2.py
cp work/yforms_consolidated_build.html /tmp/yforms_s6_rebuilt.html
```

Exact test commands:
```bash
LIBPATH=$(find /tmp/chrome-libs/root -type d \( -name "x86_64-linux-gnu" -o -name "lib" \) | tr '\n' ':')
export LD_LIBRARY_PATH="$LIBPATH"
export FONTCONFIG_PATH=/tmp/chrome-libs/root/etc/fonts
export FONTCONFIG_FILE=/tmp/chrome-libs/fonts.conf
export NODE_PATH="/workspace/chats/171eac8db5bd033cc13bb796/node_modules"
export YF_TEST_PW='Yemenia@2026'
export YF_TEST_NEWPW='TestPass#2027'
cd /workspace/chats/171eac8db5bd033cc13bb796

YF_ROOT=/tmp/yf_s6_root_rebuilt \
BUILD=/tmp/yforms_s6_rebuilt.html \
node /tmp/yf_s6_root_rebuilt/tests/crew_suite.js > /tmp/s6_crew_rebuilt.log 2>&1

YF_ROOT=/tmp/yf_s6_root_baseline \
BUILD=/workspace/chats/171eac8db5bd033cc13bb796/releases/unified-rc4/yforms_unified_rc4.html \
node /tmp/yf_s6_root_baseline/tests/crew_suite.js > /tmp/s6_crew_baseline.log 2>&1

BUILD=/tmp/yforms_s6_rebuilt.html \
node /workspace/chats/171eac8db5bd033cc13bb796/releases/unified-rc4/tests/import_e2e_suite.js > /tmp/import_rebuilt.log 2>&1

BUILD=/workspace/chats/171eac8db5bd033cc13bb796/releases/unified-rc4/yforms_unified_rc4.html \
node /workspace/chats/171eac8db5bd033cc13bb796/releases/unified-rc4/tests/import_e2e_suite.js > /tmp/import_baseline.log 2>&1
```

## Test totals

Crew suite (26 tests):
- Rebuilt artifact: `TOTAL 26 pass 26 fail 0`
  - `CR-AS-3`: PASS
  - `CR-AS-4`: PASS
  - `CR-ST-2`: PASS
- Baseline artifact: `TOTAL 26 pass 24 fail 2`
  - `CR-AS-3`: FAIL with `secondOk: true`, `bad: 1`, `valid: false`; `SYN-BASE-A` has `from: 2026-06-01, to: 2026-01-01`
  - `CR-AS-4`: FAIL; backdated assignment accepted, both open assignments modified and a new record created
  - `CR-ST-2`: PASS

Import E2E suite (14 tests):
- Rebuilt S6 artifact: `TOTAL 14 pass 14 fail 0`
- Baseline RC4 artifact: `TOTAL 14 pass 14 fail 0`

Full logs (committed in the repository, not /tmp):
- Crew rebuilt: `releases/unified-rc4/evidence/s6/crew_rebuilt.log` and `crew_rebuilt_results.json`
- Crew baseline: `releases/unified-rc4/evidence/s6/crew_baseline.log` and `crew_baseline_results.json`
- Import CSV rebuilt: `releases/unified-rc4/evidence/s6/import_csv_rebuilt.log` and `import_csv_rebuilt_results.json`
- Import CSV baseline: `releases/unified-rc4/evidence/s6/import_csv_baseline.log` and `import_csv_baseline_results.json`
- Import real .xlsx rebuilt: `releases/unified-rc4/evidence/s6/import_xlsx_rebuilt.log` and `import_xlsx_rebuilt_results.json`
- Import real .xlsx baseline: `releases/unified-rc4/evidence/s6/import_xlsx_baseline.log` and `import_xlsx_baseline_results.json`

Additional checks from the fix commit:
- `npm test`: 49/49 pass
- `npm run lint`: pass
- `npm run build`: pass

## Changed files

- `releases/unified-rc4/source/src_v3/yf-s4-crew.js` (fix)
- `releases/unified-rc4/tests/crew_suite.js` (`CR-AS-3`, corrected `CR-ST-2`)
- `releases/unified-rc4/S6_HANDOFF.md` (evidence)

## S6-05 import acceptance reconciliation

Official ledger entry (base `de9f707`): S6-05 "Crew import end-to-end pipeline & duplicate Staff ID rejection on import"; implemented `0.0`, verified dev `0.0`, independent `0.0`, accepted `0.0`; evidence says "Claude S4-10 confirms import E2E & duplicate Staff ID rejection on import are NOT implemented"; remaining "Build & test E2E import validation". Task register T08 acceptance text: "Import suite: valid, duplicate, malformed rows; no data loss".

Existing evidence:
- Commit `2db3102` ("T08: crew import preview honours normalised Staff ID uniqueness (RC3)") added `releases/unified-rc3/tests/import_e2e_suite.js`, the import implementation change and `evidence/t08/import_e2e_on_rc3.log`.
- `evidence/t08/import_e2e_on_rc3.log`: `TOTAL 14 pass 14 fail 0`.
- `evidence/t08/import_e2e_on_previous_build.log`: `TOTAL 14 pass 12 fail 2`; `IM-9` and `IM-10` fail on the earlier build because normalized duplicate Staff IDs were shown as New instead of skipped. This shows the suite detects the missing duplicate behavior.
- Fresh run on baseline RC4 `releases/unified-rc4/yforms_unified_rc4.html`: `TOTAL 14 pass 14 fail 0`.
- Fresh run on the rebuilt S6 artifact: `TOTAL 14 pass 14 fail 0`.

Mapping to S6-05 criteria:
- End-to-end import pipeline: real UI file chooser, preview modal and Apply action; `IM-1` to `IM-14`.
- Valid rows import correctly: `IM-1`, `IM-5`, `IM-6`, `IM-7`, `IM-9`, `IM-11`.
- Malformed rows: missing ID/name, unknown rank, blank row, bad header and invalid email are rejected or flagged with reasons; `IM-1`, `IM-2`, `IM-3`, `IM-12`.
- Duplicate Staff ID rejection on import: duplicate row in file, normalized Staff ID against an existing record (`IM 001` vs `IM-001`), case/space variants and duplicate in the same file are skipped in preview and not created on Apply; `IM-2`, `IM-7`, `IM-9`, `IM-10`, `IM-11`.
- No data loss and safe persistence: cancelled preview saves nothing; existing record is not overwritten by a duplicate; updates change only the changed row; imported/updated rows survive reload; audit entry is written; `IM-4`, `IM-7`, `IM-8`, `IM-11`, `IM-13`.

Limitation: the suite replaces SheetJS with a small CSV shim served for the app's CDN URL. It exercises the app's analyse, preview, apply and persistence logic, but it does not test real `.xlsx` parsing. No live cloud sync is tested.

Conclusion: the RC3 evidence, the earlier failing-build log and the fresh RC4/S6 runs satisfy the S6-05 functional criteria as written. The ledger entry is stale.

Recommended ledger correction (owner/supervisor decision):
- S6-05 `implemented`: `0.0` -> `1.0`
- S6-05 `verified_dev`: `0.0` -> `1.0` (synthetic headless run; real .xlsx suite now included)
- S6-05 `verified_independent`: keep `0.0` until independent verification
- S6-05 `accepted`: keep `0.0` until formal acceptance
- Evidence: `evidence/t08/import_e2e_on_rc3.log`, `evidence/t08/import_e2e_on_previous_build.log`, and committed `releases/unified-rc4/evidence/s6/import_csv_*.log`, `import_csv_*_results.json`, `import_xlsx_*.log`, `import_xlsx_*_results.json`
- Remaining: owner decision on the ledger correction, independent verification, and formal acceptance.

## Check against actual S6 acceptance criteria

Source of criteria: `GEMINI_PROGRESS_LEDGER.json` on base commit `de9f707` (stage S6, items S6-01 to S6-05). PR #5 came from the isolated S6 task instruction "select one meaningful defect", so it addresses concrete integrity defects and test alignment. It does not claim acceptance of the full S6 stage.

| Criterion | Ledger state | PR #5 contribution | Outstanding work |
|---|---|---|---|
| S6-01 Conflict quarantine and local storage resilience (DEF-001 equal-rev/status guard, DEF-005 corrupt backup, DEF-010 quota guard) | implemented 1.0, verified dev 1.0, independent 1.0, accepted 0.0 | None; separate area | Formal ChatGPT acceptance |
| S6-02 DEF-014 non-blocking background push hook (retry backoff, status chip, offline queue) | implemented 1.0, verified 0.5, independent 0.5, accepted 0.0 | None | Live Firebase cloud sync, multi-tab contention, real two-device verification |
| S6-03 WP-B first-sync reconciliation, Staff-ID duplicate hold, recovery snapshot and admin review queue | implemented 0.5, verified 0.5, independent 0.5, accepted 0.5 | None | Merge WP-B with WP-C REM2; fix DEF-WPB-AUTH-01 (`addLocal`/`mark` admin guard); live multi-device Firebase sync |
| S6-04 MIG-0002 migration derivation, checksum, rollback reversal and `YCrew.integrity()` diagnostics | implemented 1.0, verified 1.0, independent 1.0, accepted 0.0 | Prevents a backdated assignment from creating `BAD_RANGE` history; adds `CR-AS-3`; aligns `CR-ST-2` to the intended archive write | Formal ChatGPT acceptance; historical corrupt assignments are not migrated |
| S6-05 Crew import end-to-end pipeline and duplicate Staff ID rejection on import | implemented 0.0, verified 0.0, independent 0.0, accepted 0.0 | None; code is already in RC4 | Ledger correction recommended to implemented 1.0 and verified_dev 1.0; independent verification, formal acceptance, and decision on real `.xlsx` parsing remain |

### Completed implementation (this PR)

- `YCrew.assign()` refuses a backdated rank/fleet/base assignment that would close an open assignment before its start date.
- Regression test `CR-AS-3` verifies that the second assignment is refused and no `BAD_RANGE` history is created.
- `CR-ST-2` now checks the source-supported rule: no crew creation/deletion and only the intentional `archiveCrew()` update.
- Fix commit: `d42e43b453c1fbca9fb5fdb85475dfad2861a6bf`.
- Test commit: `fa217b2`.

### Verified functionality (this PR, rebuilt artifact)

- Rebuilt integrated artifact SHA-256: `db92c4b69b00aa01173f1eec21cc34ae7f6919f513606c418b2e36f34e213238`.
- Rebuilt crew suite: `TOTAL 26 pass 26 fail 0`; `CR-AS-3` and `CR-AS-4` PASS; `CR-ST-2` PASS.
- Baseline crew suite: `TOTAL 26 pass 24 fail 2`; `CR-AS-3` FAIL with `BAD_RANGE`; `CR-AS-4` FAIL; `CR-ST-2` PASS.
- Import CSV-shim suite: 14 pass, 0 fail on both baseline RC4 and rebuilt S6 artifact.
- Import real `.xlsx` suite (new, `import_e2e_xlsx_suite.js`): 18 pass, 0 fail on both baseline RC4 and rebuilt S6 artifact.
- The rebuilt artifact's `<script id="yf-s4-crew">` block contains the fix. No production release HTML changed.
- Correction commit: `5e7ae0bd0c847ccd4c10a5bdc68764e297142f2d`; `CR-AS-4` added; artifact SHA-256 `db92c4b69b00aa01173f1eec21cc34ae7f6919f513606c418b2e36f34e213238`.

### Outstanding work and blockers (S6 stage)

- Formal supervisor/ChatGPT acceptance for this candidate; PR #5 stays a draft.
- S6-01 still needs formal acceptance.
- S6-02 still needs live Firebase sync, multi-tab contention and real two-device verification.
- S6-03 still needs WP-B/WP-C REM2 merge, `DEF-WPB-AUTH-01` fix and live multi-device sync.
- S6-04 still needs formal acceptance; existing corrupt history is not repaired.
- S6-05 needs the owner ledger decision, independent verification and formal acceptance. Real `.xlsx` parsing is now tested (18/18 on both artifacts).
- The untracked `work/yforms_s2_ported.html` build input was reconstructed from the published RC4 artifact; only the sanitized exposed-key hash list differs in the temporary rebuilt artifact.
- All browser tests use synthetic data with blocked network; no live cloud or Firebase sync was tested.
- The PR body still describes an earlier temporary patched copy because the available GitHub integration cannot edit PR metadata; this handoff file is the current evidence record.

## Limitations

- No production release HTML was modified. `releases/unified-rc4/yforms_unified_rc4.html` is unchanged.
- The untracked `work/yforms_s2_ported.html` input was reconstructed from the published RC4 artifact; only the sanitized exposed-key hash list differs in the temporary rebuilt artifact.
- Browser tests use synthetic data with local `file://` Chromium and blocked network; no live cloud/Firebase sync was tested.
- The CSV-shim import suite still uses a shim; real `.xlsx` parsing is covered by `import_e2e_xlsx_suite.js` (real SheetJS 0.20.1, real workbooks). That suite needs one download of SheetJS from the app's CDN URL unless `YF_SHEETJS` is set.
- Existing historical corrupt assignments are not repaired automatically; the fix only prevents new invalid ranges.


## Targeted correction after independent source review (candidate `5c6a16daf2550d762b0d4ff8e9ee9c28b0d4d638`)

Review finding: a guard using `open.find(...)` could leave another open assignment to be closed before its start date when corrupted history has multiple open assignments, recreating `BAD_RANGE`.

Correction in `releases/unified-rc4/source/src_v3/yf-s4-crew.js`:
- `YCrew.assign()` now collects every open assignment of the same kind whose `from` is after the proposed new `from` (`open.filter(...)`).
- If any exist, it returns `ok:false` with one error per conflicting assignment and makes no `put` call, so no record is partially closed.
- The fix is in correction commit `5e7ae0bd0c847ccd4c10a5bdc68764e297142f2d`.

Regression test `CR-AS-4` in `releases/unified-rc4/tests/crew_suite.js`:
- Creates a crew member with two open BASE assignments: `SYN-MULTI-A` from `2026-01-01` and `SYN-MULTI-B` from `2026-09-01`.
- Calls `YCrew.assign()` with `from: 2026-06-01`.
- Confirms rejection, the error names the later-starting open assignment, the snapshot of all assignments for that crew member is unchanged, both open records stay open, and no `BAD_RANGE` issue exists.
- On baseline RC4 the test fails: the call succeeds, modifies both open records and creates a new assignment.

Result totals after this correction:
- Rebuilt S6 artifact `/tmp/yforms_s6_rebuilt.html` (`1,502,415` bytes, SHA-256 `db92c4b69b00aa01173f1eec21cc34ae7f6919f513606c418b2e36f34e213238`): crew suite `TOTAL 26 pass 26 fail 0`.
- Baseline RC4 artifact (`1,502,305` bytes, SHA-256 `1be8b1c52678348e5046fe2dbe34efcd25e0ab8caa0d3ab50fa517c5528639c5`): crew suite `TOTAL 26 pass 24 fail 2`; only `CR-AS-3` and `CR-AS-4` fail.
- Import CSV-shim suite: `TOTAL 14 pass 14 fail 0` on both artifacts.
- Import real `.xlsx` suite: `TOTAL 18 pass 18 fail 0` on both artifacts.
- Fresh committed logs and result JSON are in `releases/unified-rc4/evidence/s6/`; hashes are in `artifact_hashes.txt`.
- Production RC4 HTML and `main` are unchanged. No PR metadata was changed.

Changed files for this correction:
- Source: `releases/unified-rc4/source/src_v3/yf-s4-crew.js`
- Tests: `releases/unified-rc4/tests/crew_suite.js`
- Evidence: `releases/unified-rc4/evidence/s6/crew_*.log`, `crew_*_results.json`, `import_*.log`, `import_*_results.json`, `artifact_hashes.txt`
- Documentation: `releases/unified-rc4/S6_HANDOFF.md`, `releases/unified-rc4/S4_S6_VERIFICATION_HANDOFF.md`

Note on the previous implementation: `open.find(a=>a.from&&from<a.from)` scanned the array and stopped at the first offending record rather than only checking the first open record. The correction makes the all-open validation explicit, reports every offending start date, and adds the required multi-open regression test.

Limitations:
- Browser tests use synthetic data with local `file://` Chromium and blocked network; no live cloud/Firebase sync was tested.
- Existing corrupted historical assignments are not repaired; the guard only prevents new invalid ranges.
- This is developer verification only. Independent verification and formal acceptance remain pending. PR #5 stays an open draft.
