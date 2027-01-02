# S4 + S6 combined integration handoff

Status: combined candidate built and developer-tested on a separate integration branch. Not merged, not retargeted, not accepted, not production. Independent verification and ChatGPT technical review are pending.

## 1. Branch and history

- Integration branch: `freebuff/s4-s6-integration`
- Base: `claude/t11-rc4-integration` @ `de9f70701b7c92a26f2d9cf2c34705425eae31a1`
- Preserved PR branches (unchanged):
  - PR #4 `freebuff/s4-gen-3` = `524215be35519374298c6060693a7fcbcbb11d43`
  - PR #5 `freebuff/s6-integrity-01` = `0fc34a2764912f5cd5cf7e3f7b19baed8c9850ea`
- Integration merges:
  - `449dfec` merge of `freebuff/s4-gen-3`
  - `907d4fb` merge of `freebuff/s6-integrity-01`
- Both merges were clean. No commits were rewritten and no PR was modified.

## 2. Combined artifact

- File: `releases/unified-rc4/integration/yforms_unified_rc4_s4_s6.html`
- Size: `1,503,149` bytes
- SHA-256: `bd0cac623ba482eb0752904f89c43dd95af3a48e984470c5886b236b97c93bbf`
- Built from the merged source with `CAN=1 CREW=1 python3 source/build_s2.py` in a temporary build root (`/tmp/yf_int_build`) containing both corrected source files:
  - `releases/unified-rc4/source/src_v3/yf-s4-tasks.js` (SHA-256 `b43facb8…`)
  - `releases/unified-rc4/source/src_v3/yf-s4-crew.js` (SHA-256 `756e29c9…`)

## 3. Combined test results

All runs used the same artifact path. Logs and result JSON files are in `releases/unified-rc4/evidence/integration/`.

| Suite | Result |
|---|---|
| S4 (`s4_suite.js`) | `TOTAL 33 pass 0 fail` |
| S6 crew (`crew_suite.js`) | `TOTAL 26 pass 26 fail 0` |
| Import CSV-shim (`import_e2e_suite.js`) | `TOTAL 14 pass 14 fail 0` |
| Import real `.xlsx` (`import_e2e_xlsx_suite.js`) | `TOTAL 18 pass 18 fail 0` |
| S3 | `TOTAL 54 pass 0 fail` |
| S8 | `TOTAL 96 pass 0 fail` |
| crew_ui2 | `TOTAL 36 pass 0 fail` |
| remediation | `TOTAL 20 pass 0 fail` |
| ds | `TOTAL 15 pass 0 fail` |
| consolidated | `TOTAL 3 pass 0 fail` |
| sync | `TOTAL 9 pass 0 fail` |
| wpa | `TOTAL 4 pass 0 fail` |
| firstsync | `TOTAL 9 pass 0 fail` |
| wpb_auth | `TOTAL 5 pass 5 fail 0` |
| crew_form_e2e | `TOTAL 12 pass 12 fail 0` |
| comms_e2e | `TOTAL 13 pass 13 fail 0` |
| mobile_smoke | `TOTAL 11 pass 11 fail 0` |

Boundary results and limitations:
- `crew_ui`: pre-existing `UI-SET-2` click timeout (`yfds-scrim` intercepts pointer events); 3 PASS logged before the abort. This is the same pre-existing failure recorded in `HANDOFF.md` for RC4.
- `crew_ui2_new`: `UB-1` asserts that `yf-s4-crew.js` is byte-identical to the older QA candidate hash. It now fails by design because PR #5 changed that file. The suite then aborts on `UB-2` because the external path `/home/claude/y-forms-parallel-development/qa/s4/production/yforms_crew_ui_build.html` does not exist in this environment.
- `s2`: not run. The suite requires the official baseline fixture `base/Y-FORMS_v1.0.0.0.html` (1,244,842 bytes), which is not in the repository or environment.
- `wpa_suite.js` and `firstsync_suite.js` were copied to the temporary test root with only the hardcoded path `/home/claude/s5b/` replaced by `/tmp/yf_int_root/`. A reverse diff confirmed no other change.
- Browser tests use synthetic data, local `file://` Chromium and blocked network (except the SheetJS library route in the `.xlsx` suite). No Firebase, live cloud, real device or two-device tests were run.

## 4. Unchanged refs and release

- Production RC4 `releases/unified-rc4/yforms_unified_rc4.html`: unchanged; size `1,502,305` bytes; SHA-256 `1be8b1c52678348e5046fe2dbe34efcd25e0ab8caa0d3ab50fa517c5528639c5`; git diff vs integration target is empty.
- `claude/t11-rc4-integration` on `origin`: `de9f70701b7c92a26f2d9cf2c34705425eae31a1` (unchanged).
- `main` on `origin`: `12f1b010068426d8154a17bc222b8783a0152ce7` (unchanged during this integration; earlier external workflow commits are not part of this branch).
- No PR was merged, retargeted, closed, or rewritten. No unrelated fix was added.

## 5. Known build limitation

The build input `work/yforms_s2_ported.html` is not tracked. The temporary build root uses the same reconstructed copy as the earlier corrected candidates. A full rebuild from git alone remains blocked until that build-input gap is closed. The rebuilt artifact also differs in the already-recorded sanitized `yf-s2-exposed` hash list (3 hashes instead of 4).

## 6. Scope statement

This is developer verification on one combined candidate. It is not independent verification, not formal acceptance, and not Firebase or live-cloud verification. Stop here for ChatGPT technical review.
