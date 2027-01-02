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

## Check against actual S6 acceptance criteria

Source of criteria: `GEMINI_PROGRESS_LEDGER.json` on base commit `de9f707` (stage S6, items S6-01 to S6-05). PR #5 came from the isolated S6 task instruction "select one meaningful defect", so it addresses one concrete integrity defect. It does not claim acceptance of the full S6 stage.

| Criterion | Ledger state | PR #5 contribution | Outstanding work |
|---|---|---|---|
| S6-01 Conflict quarantine and local storage resilience (DEF-001 equal-rev/status guard, DEF-005 corrupt backup, DEF-010 quota guard) | implemented 1.0, verified dev 1.0, independent 1.0, accepted 0.0 | None; separate area | Formal ChatGPT acceptance |
| S6-02 DEF-014 non-blocking background push hook (retry backoff, status chip, offline queue) | implemented 1.0, verified 0.5, independent 0.5, accepted 0.0 | None | Live Firebase cloud sync, multi-tab contention, real two-device verification |
| S6-03 WP-B first-sync reconciliation, Staff-ID duplicate hold, recovery snapshot and admin review queue | implemented 0.5, verified 0.5, independent 0.5, accepted 0.5 | None | Merge WP-B with WP-C REM2; fix DEF-WPB-AUTH-01 (`addLocal`/`mark` admin guard); live multi-device Firebase sync |
| S6-04 MIG-0002 migration derivation, checksum, rollback reversal and `YCrew.integrity()` diagnostics | implemented 1.0, verified 1.0, independent 1.0, accepted 0.0 | Prevents a backdated assignment from creating `BAD_RANGE` history; adds `CR-AS-3` | Formal ChatGPT acceptance; align the unrelated `CR-ST-2` static check; historical corrupt assignments are not migrated |
| S6-05 Crew import end-to-end pipeline and duplicate Staff ID rejection on import | implemented 0.0, verified 0.0, independent 0.0, accepted 0.0 | None | Build and test end-to-end import validation |

### Completed implementation (this PR)

- `YCrew.assign()` now refuses a backdated rank/fleet/base assignment that would close an open assignment before its start date.
- Regression test `CR-AS-3` verifies that the second assignment is refused and no `BAD_RANGE` history is created.
- Fix commit: `d42e43b453c1fbca9fb5fdb85475dfad2861a6bf`.

### Verified functionality (this PR, rebuilt artifact)

- Rebuilt integrated artifact SHA-256: `d5a179d5a9d5ef5256f33b1fa59c82b456aa77278456a0440b31e540e7d05f15`.
- Rebuilt artifact crew suite: `TOTAL 25 pass 24 fail 1`; `CR-AS-3` PASS; only failure is the pre-existing `CR-ST-2` static check.
- Baseline artifact crew suite: `TOTAL 25 pass 23 fail 2`; `CR-AS-3` FAIL with `BAD_RANGE`; other failure is `CR-ST-2`.
- The rebuilt artifact's `<script id="yf-s4-crew">` block contains the fix. No production release HTML changed.

### Outstanding work and blockers (S6 stage)

- Formal supervisor/ChatGPT acceptance for this candidate; PR #5 stays a draft.
- `CR-ST-2` static-scan mismatch remains on both artifacts and was explicitly out of scope for this task.
- S6-01 still needs formal acceptance.
- S6-02 still needs live Firebase sync, multi-tab contention and real two-device verification.
- S6-03 still needs WP-B/WP-C REM2 merge, `DEF-WPB-AUTH-01` fix and live multi-device sync.
- S6-04 still needs formal acceptance and the `CR-ST-2` alignment; existing corrupt history is not repaired.
- S6-05 still needs end-to-end import validation (the ledger records it as not implemented; the repository `HANDOFF.md` reports `import_e2e` 14/14 on RC3, so the acceptance owner should reconcile that record).
- The untracked `work/yforms_s2_ported.html` build input was reconstructed from the published RC4 artifact; only the sanitized exposed-key hash list differs in the temporary rebuilt artifact.
- All browser tests use synthetic data with blocked network; no live cloud or Firebase sync was tested.
- The PR body still describes an earlier temporary patched copy because the available GitHub integration cannot edit PR metadata; this handoff file is the current evidence record.

## Limitations

- No production release HTML was modified. `releases/unified-rc4/yforms_unified_rc4.html` is unchanged.
- The untracked `work/yforms_s2_ported.html` input was reconstructed from the published RC4 artifact; only the sanitized exposed-key hash list differs in the temporary rebuilt artifact.
- Browser tests use synthetic data with local `file://` Chromium and blocked network; no live cloud/Firebase sync was tested.
- Existing historical corrupt assignments are not repaired automatically; the fix only prevents new invalid ranges.
