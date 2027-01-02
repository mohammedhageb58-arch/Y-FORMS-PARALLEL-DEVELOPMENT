# S4-GEN-3 verification handoff — rebuilt integrated artifact

Status: review-ready verification evidence for supervisor review. Do not merge without supervisor acceptance.

Base: `claude/t11-rc4-integration` @ `de9f70701b7c92a26f2d9cf2c34705425eae31a1`
Branch: `freebuff/s4-gen-3`
Fix commit: `d72299d99a90b20255281f87a9adf6abd86b951b`
S4 test commit: `ee69289` (`S4-ST-1` scan correction, `S4-PERSIST-1`)

## Defect and fix

On day 0, the S4 engine creates its task while the legacy Task Generator also creates a `CREW::EXPIRING_CREDENTIAL` task in the same reconcile. On day 1, `legacyCovers()` sees the legacy task and skips the engine task. Reconcile then deletes the already-open engine task, causing daily churn and a changed task id.

The fix checks whether an engine task for the same fingerprint is already open before applying `legacyCovers()`. It keeps the open engine task and preserves legacy coverage when no engine task exists. Regression test `S4-GEN-3B` was added to `releases/unified-rc4/tests/s4_suite.js`. After review, `enrich()` also supersedes any matching open legacy duplicate so only one open task remains for the requirement; `S4-GEN-3C` covers that behavior.

## S4-ST-1 investigation (resolved as an outdated test scan)

Exact failing assertion before this update:

```js
/__ybExtraCTL/.test(src)&&!/A3\d\d|B7\d\d|Lion|Jet Airways|airBaltic/.test(src)&&/YRules\.plan\(/.test(src)&&!/title:\s*[`'"]/.test(src.replace(/title:t\.title/,''))
```

Why it failed:
- `src` is `releases/unified-rc4/source/src_v3/yf-s4-tasks.js`.
- The regex `/title:\s*[`'"]/` matched `title:'Put this task on hold'` inside the `YDS.prompt('Reason',{...})` options at line 58.
- That literal is the title of the reason dialog, not a task title.
- The same literal is present in the base source. It is not caused by the S4-GEN-3 fix.

Why it is an outdated test expectation, not a genuine defect:
- Every generated task title comes from `title:t.title` in `build()`, where `t` comes from `YRules.plan(ds)`.
- The dialog title never enters task creation.
- `S4-GEN-1` also verifies at runtime that engine task titles come from the plan and contain no banned text or IDs.
- The old scan was too broad: it was intended to reject hard-coded task titles, but it also rejected dialog option titles.

Correction with evidence:
- The scan now removes only complete `YDS.prompt(...)` dialog calls before checking for hard-coded title literals. The check for hard-coded task titles is kept, not removed or suppressed.
- The test name and all other checks are unchanged. The detail field now records `scan; excludes YDS.prompt dialog title`.
- `S4-ST-1` now passes on both the corrected and baseline artifacts.

## Added regression test for existing task persistence

`S4-PERSIST-1` was added to `s4_suite.js`. It confirms that open engine tasks:
- exist in `YPTRMS_V1` storage with the same id, fingerprint, title and status as memory;
- survive a real page reload and login;
- keep the same id, fingerprint, title and status after reload;
- create no duplicate fingerprints.

Daily task generation and stability are covered by `S4-GEN-1`, `S4-GEN-2`, `S4-GEN-3`, `S4-GEN-3B` and `S4-GEN-3C`. `S4-PERSIST-1` passes on both artifacts.

## Rebuilt artifact evidence

Established build process: `CAN=1 CREW=1 python3 source/build_s2.py` from the exact `freebuff/s4-gen-3` source tree.

The repository build input `work/yforms_s2_ported.html` is not tracked (known S1 gap). The input was reconstructed from the published `releases/unified-rc4/yforms_unified_rc4.html` by reversing the build transforms. The unmodified branch `build_s2.py` then built the temporary artifact.

Fidelity:
- Rebuild with parent (`de9f707`) `yf-s4-tasks.js` matches the published RC4 artifact byte-for-byte after normalizing only the already-sanitized `yf-s2-exposed` hash list.
- The rebuilt artifact's `<script id="yf-s4-tasks">` block contains the branch source and the S4-GEN-3 `openEngine` guard. The block text equals the branch source except for build-added leading and trailing newlines.
- The rebuilt `yf-s2-exposed` hash list has 3 hashes computed from the sanitized empty `SEED` instead of the 4 original hashes. The original key literals are absent from the repository. No functional code differs.

Artifacts:
- Corrected artifact: `/tmp/yforms_s4_rebuilt.html`
- Corrected size: `1,502,971` bytes
- Corrected SHA-256: `3b2a0999a1bcfa5fd8746bfa3e3ed99e682c292d4c89b670538944e73eb84a`
- Baseline artifact: `releases/unified-rc4/yforms_unified_rc4.html`
- Baseline SHA-256: `1be8b1c52678348e5046fe2dbe34efcd25e0ab8caa0d3ab50fa517c5528639c5`
- Baseline-from-source rebuild SHA-256: `2423405bbb380b5f642fcaa66e3f1d2fc3f9858d3256b4e89ea54c02c2e174e0`

Exact rebuild commands:
```bash
cd /tmp/yf_s4_build
CAN=1 CREW=1 python3 source/build_s2.py
cp work/yforms_consolidated_build.html /tmp/yforms_s4_rebuilt.html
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

YF_ROOT=/tmp/yf_s4_root_corrected \
BUILD=/tmp/yforms_s4_rebuilt.html \
node /tmp/yf_s4_root_corrected/tests/s4_suite.js > /tmp/s4_crew_corrected.log 2>&1

YF_ROOT=/tmp/yf_s4_root_baseline \
BUILD=/workspace/chats/171eac8db5bd033cc13bb796/releases/unified-rc4/yforms_unified_rc4.html \
node /tmp/yf_s4_root_baseline/tests/s4_suite.js > /tmp/s4_crew_baseline.log 2>&1
```

## Test totals (latest run, 33 tests)

The suite prints passing count after `TOTAL` and failing count after `fail`.

- Corrected rebuilt artifact: `TOTAL 33 pass 0 fail`
  - `S4-GEN-3B`: PASS
  - `S4-GEN-3C`: PASS
  - `S4-PERSIST-1`: PASS
  - `S4-ST-1`: PASS
- Baseline artifact: `TOTAL 31 pass 2 fail`
  - `S4-GEN-3B`: FAIL; on day 1 the engine task list is empty (`"a"` has one task, `"b":[]`, `legacyDay0:1`, `legacyDay1:1`, `same:false`), reproducing the task-id churn defect
  - `S4-GEN-3C`: FAIL; day 0 has two open tasks (`n0:2`), then the engine task is removed and only the legacy task stays open
  - `S4-PERSIST-1`: PASS
  - `S4-ST-1`: PASS

Full logs (committed in the repository, not /tmp):
- Corrected: `releases/unified-rc4/evidence/s4/s4_rebuilt.log` and `s4_rebuilt_results.json`
- Baseline: `releases/unified-rc4/evidence/s4/s4_baseline.log` and `s4_baseline_results.json`
- Artifact hashes: `releases/unified-rc4/evidence/s4/artifact_hashes.txt`

See `releases/unified-rc4/S4_S6_VERIFICATION_HANDOFF.md` for the consolidated S4/S6 review handoff (PR SHAs, reproduction commands, all test results, real .xlsx import evidence on PR #5, limitations, outstanding acceptance criteria).

## Changed files already in this PR

- `releases/unified-rc4/source/src_v3/yf-s4-tasks.js` (`openEngine` guard plus post-reconcile legacy duplicate supersession)
- `releases/unified-rc4/tests/s4_suite.js` (adds `S4-GEN-3B`, `S4-GEN-3C`, `S4-PERSIST-1`, and the evidence-based `S4-ST-1` scan correction)
- `releases/unified-rc4/S4_HANDOFF.md` (this handoff)

## Preservation and final rerun

S4 source and test files were not changed during the follow-up S6 CR-ST-2 and S6-05 work. `S4-GEN-3B`, `S4-PERSIST-1` and the corrected `S4-ST-1` assertion are kept. The final rerun of the 33-test suite gave `TOTAL 33 pass 0 fail` on the rebuilt artifact and `TOTAL 31 pass 2 fail` on the baseline (`S4-GEN-3B` and `S4-GEN-3C` fail).

## Review handoff addendum

- Evidence logs and result JSON are committed under `releases/unified-rc4/evidence/s4/`.
- The consolidated S4/S6 handoff is in `releases/unified-rc4/S4_S6_VERIFICATION_HANDOFF.md`.
- `S4-GEN-3B`, `S4-PERSIST-1`, and the corrected `S4-ST-1` scan remain preserved; the 33-test rerun gives `TOTAL 33 pass 0 fail` on the rebuilt artifact and `TOTAL 31 pass 2 fail` on baseline (`S4-GEN-3B` and `S4-GEN-3C` FAIL).
- PR #4 stays open and draft, targeting `claude/t11-rc4-integration`. No merge, close, retarget, or production HTML change.
- Real `.xlsx` import test and its evidence are on PR #5 (S6-05 scope); see the consolidated handoff.

## Limitations

- No production release HTML was modified. `releases/unified-rc4/yforms_unified_rc4.html` is unchanged.
- The untracked `work/yforms_s2_ported.html` input was reconstructed from the published RC4 artifact; only the sanitized exposed-key hash list differs in the temporary rebuilt artifact.
- Browser tests use synthetic data with local `file://` Chromium and blocked network; no live cloud/Firebase sync was tested.
- The S4 suite exits with code `0` even when tests fail. The result JSON is the authoritative per-test record.
- Existing historical tasks already affected by the defect are not migrated; the fix prevents new daily churn going forward.
- This PR is ready for supervisor review only. Do not merge without supervisor acceptance.


## Targeted correction after independent source review (candidate `75a058b57d3adbc47fd0fdf6cc26adbb60834bef`)

Review finding: the `openEngine` guard preserved an existing engine task, but the matching legacy Task Generator task could stay open too. The regression test checked engine-task identity but not that only one task existed for the requirement.

Correction in `releases/unified-rc4/source/src_v3/yf-s4-tasks.js`:
- The controller map now records the requirement name for crew `ARRANGE_RENEWAL` tasks.
- After reconcile, `enrich()` checks every open engine task against open legacy `BRAIN` tasks with `legacyCovers()`. When a legacy task matches the same crew requirement as an open engine task, the legacy task is marked `done:true`, `status:'Superseded'`, with a `doneAt` timestamp and a history entry naming the authoritative engine task id.
- The engine task keeps its id and stays authoritative. The legacy record is not deleted, so its history is preserved.
- Unrelated manual and legacy tasks are not changed.
- Correction commit: `8e6d7f7b4f8955e6165c4f2ab1af9d4cf4f326bb` (source, tests, evidence). The handoff commit adds only documentation.

Regression coverage in `releases/unified-rc4/tests/s4_suite.js`:
- `S4-GEN-3C`: creates a crew credential with an expiring credential and a matching rule, then creates an unrelated manual task. It runs `YS4.refresh()`, repeats refresh three times, moves `YDate.today` to the next day, repeats refresh twice, runs a full `YFormsBrain9.reconcileAll()` plus `YS4.enrich()`, and confirms:
  - exactly one open matching task remains on day 0, after repeated reconciles, and on day 1;
  - its id is the same throughout and its fingerprint is `RULE::ARRANGE_RENEWAL::...`;
  - the legacy record still exists with `done:true`, `status:'Superseded'`, and its history preserved;
  - the unrelated manual task stays open with the same id and status.
- `S4-GEN-3B` was aligned to require zero open legacy duplicates while still checking stable engine id, title and closure signature across days.
- On baseline RC4, `S4-GEN-3C` fails: day 0 has two open tasks, then the engine task is removed on day 1 and the legacy task stays open.

Result totals after this correction:
- Rebuilt S4 artifact `/tmp/yforms_s4_rebuilt.html` (`1,502,971` bytes, SHA-256 `3b2a0999a1bcfa5fd8746bfa3e3ed99e682c292d4c89b670538944e73eb84a`): `TOTAL 33 pass 0 fail`.
- Baseline RC4 artifact (`1,502,305` bytes, SHA-256 `1be8b1c52678348e5046fe2dbe34efcd25e0ab8caa0d3ab50fa517c5528639c5`): `TOTAL 31 pass 2 fail`; only `S4-GEN-3B` and `S4-GEN-3C` fail.
- Fresh committed logs and result JSON are in `releases/unified-rc4/evidence/s4/`; hashes are in `artifact_hashes.txt`.
- Production RC4 HTML and `main` are unchanged. No PR metadata was changed.

Changed files for this correction:
- Source: `releases/unified-rc4/source/src_v3/yf-s4-tasks.js`
- Tests: `releases/unified-rc4/tests/s4_suite.js`
- Evidence: `releases/unified-rc4/evidence/s4/s4_rebuilt.log`, `s4_rebuilt_results.json`, `s4_baseline.log`, `s4_baseline_results.json`, `artifact_hashes.txt`
- Documentation: `releases/unified-rc4/S4_HANDOFF.md`, `releases/unified-rc4/S4_S6_VERIFICATION_HANDOFF.md`

Limitations:
- Browser tests use synthetic data with local `file://` Chromium and blocked network; no live cloud/Firebase sync was tested.
- Existing historical tasks already affected by the defect are not migrated; the fix prevents new duplicates and churn.
- Dedupe runs in the existing post-reconcile `enrich()` step. `YS4.refresh()` calls it synchronously; a direct `YFormsBrain9.reconcileAll()` call also schedules `enrich()` in the controller timeout.
- This is developer verification only. Independent verification and formal acceptance remain pending. PR #4 stays an open draft.
