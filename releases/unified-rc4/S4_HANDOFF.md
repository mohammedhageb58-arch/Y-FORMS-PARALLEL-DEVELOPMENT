# S4-GEN-3 verification handoff — rebuilt integrated artifact

Status: review-ready verification evidence for supervisor review. Do not merge without supervisor acceptance.

Base: `claude/t11-rc4-integration` @ `de9f70701b7c92a26f2d9cf2c34705425eae31a1`
Branch: `freebuff/s4-gen-3`
Fix commit: `d72299d99a90b20255281f87a9adf6abd86b951b`

## Defect and fix

On day 0, the S4 engine creates its task while the legacy Task Generator also creates a `CREW::EXPIRING_CREDENTIAL` task in the same reconcile. On day 1, `legacyCovers()` sees the legacy task and skips the engine task. Reconcile then deletes the already-open engine task, causing daily churn and a changed task id.

The fix checks whether an engine task for the same fingerprint is already open before applying `legacyCovers()`. It keeps the open engine task and preserves legacy coverage when no engine task exists. Regression test `S4-GEN-3B` was added to `releases/unified-rc4/tests/s4_suite.js`.

## Rebuilt artifact evidence

Established build process: `CAN=1 CREW=1 python3 source/build_s2.py` from the exact `freebuff/s4-gen-3` source tree.

The repository build input `work/yforms_s2_ported.html` is not tracked (known S1 gap). The input was reconstructed from the published `releases/unified-rc4/yforms_unified_rc4.html` by reversing the build transforms. The unmodified branch `build_s2.py` then built the temporary artifact.

Fidelity:
- Rebuild with parent (`de9f707`) `yf-s4-tasks.js` matches the published RC4 artifact byte-for-byte after normalizing only the already-sanitized `yf-s2-exposed` hash list.
- The rebuilt artifact's `<script id="yf-s4-tasks">` block equals the branch source exactly and contains the S4-GEN-3 guard.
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

## Test totals

- Corrected rebuilt artifact: `TOTAL 30 pass 1 fail`
  - `S4-GEN-3B`: PASS
  - Only failure: pre-existing static-scan mismatch `S4-ST-1`
- Baseline artifact: `TOTAL 29 pass 2 fail`
  - `S4-GEN-3B`: FAIL; on day 1 the engine task list is empty (`"a"` has one task, `"b":[]`, `legacyDay0:1`, `legacyDay1:1`, `same:false`), reproducing the task-id churn defect
  - Other failure: pre-existing static-scan mismatch `S4-ST-1`

`S4-ST-1` is a pre-existing static check mismatch: `yf-s4-tasks.js` contains the prompt title literal `title:'Put this task on hold'`, which the static scan rejects. It fails on both artifacts and is not counted as a passing test.

Full logs:
- Corrected: `/tmp/s4_crew_corrected.log`
- Baseline: `/tmp/s4_crew_baseline.log`

## Changed files already in this PR

- `releases/unified-rc4/source/src_v3/yf-s4-tasks.js` (3 insertions, 1 deletion)
- `releases/unified-rc4/tests/s4_suite.js` (7 insertions, new test `S4-GEN-3B`)

## Limitations

- No production release HTML was modified. `releases/unified-rc4/yforms_unified_rc4.html` is unchanged.
- The untracked `work/yforms_s2_ported.html` input was reconstructed from the published RC4 artifact; only the sanitized exposed-key hash list differs in the temporary rebuilt artifact.
- Browser tests use synthetic data with local `file://` Chromium and blocked network; no live cloud/Firebase sync was tested.
- The S4 suite exits with code `0` even when tests fail. The result JSON is the authoritative per-test record.
- Existing historical tasks already affected by the defect are not migrated; the fix prevents new daily churn going forward.
- This PR is ready for supervisor review only. Do not merge without supervisor acceptance.
