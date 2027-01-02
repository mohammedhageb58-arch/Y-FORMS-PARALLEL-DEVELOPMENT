# S6 verification handoff — rebuilt integrated artifact

Status: review-ready handoff for supervisor acceptance. Do not merge without supervisor acceptance.

Base: `claude/t11-rc4-integration` @ `de9f70701b7c92a26f2d9cf2c34705425eae31a1`
Branch: `freebuff/s6-integrity-01`
Fix commit: `d42e43b453c1fbca9fb5fdb85475dfad2861a6bf`

## Defect and fix

`YCrew.assign()` accepted a backdated rank/fleet/base assignment whose `from` date was earlier than the open assignment's `from`. It closed the open record with `to < from` and created `BAD_RANGE` history.

The fix refuses that conflicting backdated assignment and leaves the open record unchanged. Regression test `CR-AS-3` was added to `releases/unified-rc4/tests/crew_suite.js`.

## Rebuilt artifact evidence

Established build process: `CAN=1 CREW=1 python3 source/build_s2.py` from the exact `freebuff/s6-integrity-01` source tree.

The repository build input `work/yforms_s2_ported.html` is not tracked (known S1 gap). The input was reconstructed from the published `releases/unified-rc4/yforms_unified_rc4.html` by reversing the build transforms. The unmodified branch `build_s2.py` then built the temporary artifact.

Fidelity:
- Rebuild with parent (`HEAD^`) `yf-s4-crew.js` matches the published RC4 artifact byte-for-byte after normalizing only the already-sanitized `yf-s2-exposed` hash list.
- The rebuilt artifact's `<script id="yf-s4-crew">` block equals the branch source exactly and contains the S6 guard.
- The rebuilt `yf-s2-exposed` hash list has 3 hashes computed from the sanitized empty `SEED` instead of the 4 original hashes. The original key literals are absent from the repository. No functional code differs.

Artifacts:
- Rebuilt artifact: `/tmp/yforms_s6_rebuilt.html`
- Rebuilt size: `1,502,398` bytes
- Rebuilt SHA-256: `d5a179d5a9d5ef5256f33b1fa59c82b456aa77278456a0440b31e540e7d05f15`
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
```

## Test totals

- Rebuilt artifact: `TOTAL 25 pass 24 fail 1`
  - `CR-AS-3`: PASS
  - Only failure: pre-existing static-scan mismatch `CR-ST-2`
- Baseline artifact: `TOTAL 25 pass 23 fail 2`
  - `CR-AS-3`: FAIL with `secondOk: true`, `bad: 1`, `valid: false`; `SYN-BASE-A` has `from: 2026-06-01, to: 2026-01-01`
  - Other failure: pre-existing static-scan mismatch `CR-ST-2`

`CR-ST-2` is a pre-existing static regex mismatch in `crew_suite.js` against `source/src_v3/yf-s4-crew.js`. It fails on both artifacts and is not counted as a passing test.

Full logs:
- Rebuilt: `/tmp/s6_crew_rebuilt.log`
- Baseline: `/tmp/s6_crew_baseline.log`

Additional checks from the fix commit:
- `npm test`: 49/49 pass
- `npm run lint`: pass
- `npm run build`: pass

## Changed files

- `releases/unified-rc4/source/src_v3/yf-s4-crew.js`
- `releases/unified-rc4/tests/crew_suite.js`

## Limitations

- No production release HTML was modified. `releases/unified-rc4/yforms_unified_rc4.html` is unchanged.
- The untracked `work/yforms_s2_ported.html` input was reconstructed from the published RC4 artifact; only the sanitized exposed-key hash list differs in the temporary rebuilt artifact.
- Browser tests use synthetic data with local `file://` Chromium and blocked network; no live cloud/Firebase sync was tested.
- Existing historical corrupt assignments are not repaired automatically; the fix only prevents new invalid ranges.
