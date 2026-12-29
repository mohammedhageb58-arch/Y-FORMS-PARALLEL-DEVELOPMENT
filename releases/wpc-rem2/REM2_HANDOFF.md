# WP-C REM2 candidate — READY FOR INDEPENDENT RE-VERIFICATION (not accepted)

| | |
|---|---|
| Candidate | `releases/wpc-rem2/yforms_wpc_rem2.html` · 1,466,512 B · SHA-256 `dba1ff9e906d2fd26310028603ffa5f5f77e3c4ec1fe1ad6d7869ecb004848f4` |
| Branch | `claude/wpc-s8-rem2` (created from REM1 `06d00af`; commit hash is the branch head, stated in the delivery message) |
| Preserved unchanged | R1-C1, R1-C2 (WP-B), `main` 8a1c528, original WP-C `claude/wpc-s8` 0813827, REM1 `claude/wpc-s8-remediation` 06d00af |
| Base | R1-C1 + S8 module only. Does not contain WP-B. Not merged or promoted. |
| Source | `source/src_v3/yf-s8.js` (S8 module, only file changed vs REM1 besides tests) · `source/build_s2.py` (byte-identical to REM1) |

Status vocabulary: COMPLETED WITH LIMITATIONS (headless/synthetic only; see Limitations). Independent re-verification required.

## Before → after (REM1 06d00af → REM2), `tests/wpc_rem2_repro.js`; raw JSON in `evidence/`
| Item | Reproduction | REM1 | REM2 |
|---|---|---|---|
| WPC-07 | DEPARTMENT task `subject_ref.id` D1, crew member D1 | task shows crew "Dee One" | no crew linked; CREW-kind still links |
| WPC-08 | capacity 0 / blank; start 99:00 | rooms table `OK`; sessions NOCAP masks 99:00 | NOCAP in sessions and rooms; 99:00 = BADTIME even with no capacity |
| WPC-09 | Training / training / " training " (tasks, contacts, master list) | two rows, counts split | one row "Training", open 2, contacts 2 |
| WPC-10.1 | CSV `|cmd` | unchanged | `'|cmd` |
| WPC-10.6 | `crew.courseRecs` | 0 legacy gaps | 1 |
| WPC-02 | fleet = B737: sessions/instructors/rooms/overview/departments/unlinked | 2/2/RA:1,RB:1/2 sessions,1 overcap/Ops+Cabin/unlinked 2 | 1/1/RA:0,RB:1/1,0/Cabin Ops/unlinked 1 |
WPC-10.2–10.5 and WPC-11 are DOM/CSV checks covered by suite tests 10b–10e and 11a/b (see below). Running the new `s8_suite` against REM1 aborts after failing 07a, 07b, 08a, 08b, 09a (`evidence/s8_suite_new_vs_REM1.txt`).

## Tests (`tests/s8_suite.js`: 67, all 38 REM1 tests kept; 29 added/changed)
07a–e · 08a–e · 09a–d · 10a (pipe) · 10b (expired status in CSV) · 10c (Arabic "غير متاح") · 10d (summary ≥44 px, EN and AR, 390 px) · 10e (inactive-only B777-INACT and deleted-only fleets/groups absent) · 10f (courseRecs; negatives: matched record, unknown course id, null) · 11a/b (UNVERIFIED not green, EN/AR) · 02a–g (sessions, instructors, rooms, overview k_sessions14/k_overcap, departments c_contacts, superseded-not-unlinked; negatives: unfiltered unchanged, sessions without enrolment kept when no crew filter).
Existing S8 tests still cover EN/AR parity, RTL, CSV injection, XSS/read-only, 390 px overflow and touch targets.

**Mutation testing** (`tests/mutation_check.py`, `evidence/mutation_results.json`): 28 mutations (every REM1 and REM2 defect, incl. each WPC-10 sub-issue except below), each rebuilt and run; **28/28 caught**. The defensive `'n/a'` branch in table-cell rendering has no mutation test: no current table cell emits n/a (only KPI tiles do, mutation-tested).

## Regression on the candidate (headless Chromium, synthetic data; `evidence/regression.txt`)
s8 67 (29 new/changed, 38 reused) · s2 48 · s3 47 · s4 30 · crew 24 · crew_ui2 36 · crew_ui2_new 23 · remediation 20 · sync 9 · ds 15 · consolidated 3 · wpa 4 = **326 passed, 0 failed**. firstsync is not applicable (WP-B not in this build).

## The 48 "previously blocked baseline tests"
I cannot see Gemini's environment, so I do not report them as passed or failed by Gemini. 48 is the size of `s2_suite.js`, which I ran on this candidate (48/48 executed here). Prerequisites that could block an outside run: env `YF_TEST_PW` / `YF_TEST_NEWPW`; the suites expect a workspace root (now `YF_ROOT`, default `/home/claude/wpc`) containing `base/Y-FORMS_v1.0.0.0.html`, `work/yforms_s2_ported.html` and, for remediation R-002c, `work/yforms_crew_ui_build.html` (protected candidate); `crew_ui2_new` UB-2 reads a clone path outside this repo. These files are not in the repo, so those suites are not standalone. Only `s8_suite.js` and `wpc_*repro.js` need just `BUILD=` plus the two env vars. `tests/package.json` forces CommonJS.

## Decisions / interpretations needing owner or Yemenia confirmation
- Crew identity checks (missing id/name, duplicate id/Staff ID, orphan references) are diagnostics only; nothing is excluded.
- Crew filters hide sessions with no matching enrolled crew (`traineeIds`) and count them (`dq_unlinkedsess`); with no filter nothing is hidden.
- "Departments c_contacts": under a crew filter only departments with in-scope tasks are listed, so contacts follow scope — an interpretation.
- Capacity must be a positive whole number; otherwise NOCAP. Verified-evidence-only renewal, 30/60/90-day windows, compliance-rate definition, planned trainees ≠ attendance, no instructor/room thresholds (unchanged from REM1).

## Limitations
Not tested: real iPhone/iPad, live Firebase/cloud, large datasets, screen readers, native Arabic wording review. Published HTML contains the app's own baseline default password (as in all earlier builds). Test copies read passwords from env. No API keys in any file.
