# R1-C2 independent test handoff

Candidate: `releases/r2/yforms_r1_c2.html` — SHA-256 `34ac5cd8313a13ac2246eb26f7736938ee0ed4d314abce8a2fce52be530b1d01` (1,426,649 bytes).
Supersedes R1-C1 (`0480205e…`) only for WP-B. Frozen candidate `819a0ab0…` and protected builds are untouched. Neither is accepted.

Change since R1-C1 (WP-B, first-cloud-sync reconciliation):
- `src_v3/yf-s2-core.js`: crew merge matches by normalised Staff ID; duplicates are never merged; local-only crew at the first pull are held for review; live updates keep unpushed local additions; recovery copy `YFORMS_RECOVERY_FIRSTSYNC_<ts>`.
- `src_v3/yf-s4-syncreview.js` (new): administrator review (add with original id / decide later / discard only if unreferenced; duplicates batched, cloud record kept).
- `src_v3/yf-ds.js`: optional third dialog button. `tools/build_s2.py`: first pull merges before pushing a dirty local state (previously the dirty local state was pushed over the cloud).

Run: `CAN=1 CREW=1 python3 source/build_s2.py` (needs `src_v3/`), or test the HTML directly: `BUILD=<path> node tests/<suite>.js` with env `YF_TEST_PW` (default login password) and `YF_TEST_NEWPW` (new password). New suite: `tests/firstsync_suite.js`.

Executed (headless Chromium, Firebase MOCKED): s2 48, s3 47, s4 30, crew 24, crew_ui2 36, crew_ui2_new 23, remediation 20, sync 9, ds 15, consolidated 9, wpa 4, firstsync 9 = 274 pass, 0 fail.
Not tested: real devices, live Firebase, two real clients, Arabic wording of the new dialogs.
