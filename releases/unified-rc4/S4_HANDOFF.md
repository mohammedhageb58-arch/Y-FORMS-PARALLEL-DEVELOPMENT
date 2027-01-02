# S4-GEN-3 verification handoff — rebuilt integrated artifact

Status: review-ready verification evidence for supervisor review. Do not merge without supervisor acceptance.

Base: `claude/t11-rc4-integration` @ `de9f70701b7c92a26f2d9cf2c34705425eae31a1`
Branch: `freebuff/s4-gen-3`
Fix commit: `d72299d99a90b20255281f87a9adf6abd86b951b`
S4 test commit: `ee69289` (`S4-ST-1` scan correction, `S4-PERSIST-1`)

## Defect and fix

On day 0, the S4 engine creates its task while the legacy Task Generator also creates a `CREW::EXPIRING_CREDENTIAL` task in the same reconcile. On day 1, `legacyCovers()` sees the legacy task and skips the engine task. Reconcile then deletes the already-open engine task, causing daily churn and a changed task id.

The fix checks whether an engine task for the same fingerprint is already open before applying `legacyCovers()`. It keeps the open engine task and preserves legacy coverage when no engine task exists. Regression test `S4-GEN-3B` was added to `releases/unified-rc4/tests/s4_suite.js`.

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

Daily task generation and stability are covered by `S4-GEN-1`, `S4-GEN-2`, `S4-GEN-3` and `S4-GEN-3B`. `S4-PERSIST-1` passes on both artifacts.

## Rebuilt artifact evidence

Established build process: `CAN=1 CREW=1 python3 source/build_s2.py` from the exact `freebuff/s4-gen-3` source tree.

The repository build input `work/yforms_s2_ported.html` is not tracked (known S1 gap). The input was reconstructed from the published `releases/unified-rc4/yforms_unified_rc4.html` by reversing the build transforms. The unmodified branch `build_s2.py` then built the temporary artifact.

Fidelity:
- Rebuild with parent (`de9f707`) `yf-s4-tasks.js` matches the published RC4 artifact byte-for-byte after normalizing only the already-sanitized `yf-s2-exposed` hash list.
- The rebuilt artifact's `<script id="yf-s4-tasks">` block contains the branch source and the S4-GEN-3 `openEngine` guard. The block text equals the branch source except for build-added leading and trailing newlines.
- The rebuilt `yf-s2-exposed` hash list has 3 hashes computed from the sanitized empty `SEED` instead of the 4 original hashes. The original key literals are absent from the repository. No functional code differs.

Artifacts:
- Corrected artifact: `/tmp/yforms_s4_rebuilt.html`
- Corrected size: `1,502,306` bytes
- Corrected SHA-256: `ed9a5803a5950c93f9ce7c062ad9d64daf3117bc00b97d30d5a4b85d6df52645`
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

## Test totals (latest run, 32 tests)

The suite prints passing count after `TOTAL` and failing count after `fail`.

- Corrected rebuilt artifact: `TOTAL 32 pass 0 fail`
  - `S4-GEN-3B`: PASS
  - `S4-PERSIST-1`: PASS
  - `S4-ST-1`: PASS
- Baseline artifact: `TOTAL 31 pass 1 fail`
  - `S4-GEN-3B`: FAIL; on day 1 the engine task list is empty (`"a"` has one task, `"b":[]`, `legacyDay0:1`, `legacyDay1:1`, `same:false`), reproducing the task-id churn defect
  - `S4-PERSIST-1`: PASS
  - `S4-ST-1`: PASS

Full logs (committed in the repository, not /tmp):
- Corrected: `releases/unified-rc4/evidence/s4/s4_rebuilt.log` and `s4_rebuilt_results.json`
- Baseline: `releases/unified-rc4/evidence/s4/s4_baseline.log` and `s4_baseline_results.json`
- Artifact hashes: `releases/unified-rc4/evidence/s4/artifact_hashes.txt`

See `releases/unified-rc4/S4_S6_VERIFICATION_HANDOFF.md` for the consolidated S4/S6 review handoff (PR SHAs, reproduction commands, all test results, real .xlsx import evidence on PR #5, limitations, outstanding acceptance criteria).

## Changed files already in this PR

- `releases/unified-rc4/source/src_v3/yf-s4-tasks.js` (3 insertions, 1 deletion; `openEngine` guard)
- `releases/unified-rc4/tests/s4_suite.js` (adds `S4-GEN-3B`, `S4-PERSIST-1`, and the evidence-based `S4-ST-1` scan correction)
- `releases/unified-rc4/S4_HANDOFF.md` (this handoff)

## Preservation and final rerun

S4 source and test files were not changed during the follow-up S6 CR-ST-2 and S6-05 work. `S4-GEN-3B`, `S4-PERSIST-1` and the corrected `S4-ST-1` assertion are kept. The final rerun of the 32-test suite gave `TOTAL 32 pass 0 fail` on the rebuilt artifact and `TOTAL 31 pass 1 fail` on the baseline (`S4-GEN-3B` fails, reproducing the defect).

## Review handoff addendum

- Evidence logs and result JSON are committed under `releases/unified-rc4/evidence/s4/`.
- The consolidated S4/S6 handoff is in `releases/unified-rc4/S4_S6_VERIFICATION_HANDOFF.md`.
- `S4-GEN-3B`, `S4-PERSIST-1`, and the corrected `S4-ST-1` scan remain preserved; the 32-test rerun gives `TOTAL 32 pass 0 fail` on the rebuilt artifact and `TOTAL 31 pass 1 fail` on baseline (`S4-GEN-3B` FAIL).
- PR #4 stays open and draft, targeting `claude/t11-rc4-integration`. No merge, close, retarget, or production HTML change.
- Real `.xlsx` import test and its evidence are on PR #5 (S6-05 scope); see the consolidated handoff.

## Limitations

- No production release HTML was modified. `releases/unified-rc4/yforms_unified_rc4.html` is unchanged.
- The untracked `work/yforms_s2_ported.html` input was reconstructed from the published RC4 artifact; only the sanitized exposed-key hash list differs in the temporary rebuilt artifact.
- Browser tests use synthetic data with local `file://` Chromium and blocked network; no live cloud/Firebase sync was tested.
- The S4 suite exits with code `0` even when tests fail. The result JSON is the authoritative per-test record.
- Existing historical tasks already affected by the defect are not migrated; the fix prevents new daily churn going forward.
- This PR is ready for supervisor review only. Do not merge without supervisor acceptance.
