# Y-FORMS — WP-C REM1 Independent Re-Verification Report

**Prepared by:** Gemini (Independent Engineering Support, QA & Verification)  
**Date:** 28 December 2026  
**Authority Notice:** ChatGPT retains final acceptance authority. No candidate, baseline, or repository file was modified. WP-B (`R1-C2`) was kept completely separate (`YSyncReview` count: `0`).

---

## 1. Candidate Identity & Integrity Check

| Item | Expected | Observed | Status |
|---|---|---|---|
| Repository | `mohammedhageb58-arch/Y-FORMS-PARALLEL-DEVELOPMENT` | Cloned read-only to `/tmp/wpc-repo` | PASS |
| Branch | `claude/wpc-s8-remediation` | Checked out commit `06d00af63e3456b6df435c6fd29ce2e03a47cb82` | PASS |
| Commit SHA | `06d00af63e3456b6df435c6fd29ce2e03a47cb82` | `06d00af63e3456b6df435c6fd29ce2e03a47cb82` | PASS |
| Parent Commit (Original WP-C) | `0813827441ef0fdd4a87107bd5bc741cfd973c2f` | `0813827441ef0fdd4a87107bd5bc741cfd973c2f` | PASS |
| Target File | `releases/wpc-rem/yforms_wpc_rem1.html` | `releases/wpc-rem/yforms_wpc_rem1.html` | PASS |
| File Size | 1,461,621 bytes | 1,461,621 bytes | PASS |
| REM1 SHA-256 | `6c8076e022cbb8ad022ebb7cad73f468250aedf767ab62cb8bda7cfa5760bc58` | `6c8076e022cbb8ad022ebb7cad73f468250aedf767ab62cb8bda7cfa5760bc58` (verified before & after all runs) | PASS |
| Original WP-C SHA-256 | `cf79c06da2308f6650f12ff493a8c3665eada73b53a41e8a1ac5b6e72ca12700` | `cf79c06da2308f6650f12ff493a8c3665eada73b53a41e8a1ac5b6e72ca12700` (unchanged) | PASS |
| Base R1-C1 SHA-256 | `0480205e1e1f7453a6598f5845c71f8a5fa81d77c1429109048a1dd10cdb274d` | `0480205e1e1f7453a6598f5845c71f8a5fa81d77c1429109048a1dd10cdb274d` | PASS |
| WP-B (`R1-C2`) Absent? | Yes | Confirmed (`YSyncReview` occurrences = `0`) | PASS |
| Diff Scope vs Original WP-C | `yf-s8.js` only | All 7 HTML diff hunks are strictly inside `L10488–L10705` (`<script id="yf-s8-js">`); `build_s2.py` unchanged | PASS |

---

## 2. Executive Recommendation

**Recommendation: `CONDITIONAL ACCEPTANCE` (strong remediation; NOT accepted as-is).**

All five targeted logic defects (`DEF-WPC-01`, `DEF-WPC-03`, `DEF-WPC-04`, `DEF-WPC-05`, `DEF-WPC-06`) and the `S8-9`/`D-3`/`D-12` test corrections are genuinely fixed and verified — **all 9 mutations** reproduced identically, **0 runtime regressions** occurred across **246 executable tests**, and the new ARIA tab/keyboard (`S8-10`) and `showAll`-reset (`S8-11`) fixes work cleanly.

However, independent inspection and execution identified:
1. **1 newly introduced Medium visual/semantic defect (`DEF-WPC-11`):** The new `UNVERIFIED` (`"Evidence not verified"`) status pill matches `/VERIFIED/` in `cell()` (L179) and renders **GREEN (`s8p ok`)**, visually signalling "compliant/good" on an unverified compliance item.
2. **1 partially resolved High defect (`DEF-WPC-02`):** Tasks, `fssReqs`, `evidence_gaps`, and `assessments` now filter consistently, **but** `sessions_attendance`, `instructors`, `resources.rooms`/`dbl`, `overview.k_sessions14`, `overview.k_overcap`, and `departments.c_contacts` remain unfiltered when `fleet`/`group`/`q` is active (and `dq.unlinked` counts filtered-out superseded/cancelled tasks).
3. **4 unaddressed Low defects (`DEF-WPC-07`–`DEF-WPC-10`):** Reconciled transparently below (Claude noted the original register text was absent from the repo).
4. **1 policy item awaiting formal sign-off:** The new `DEF-WPC-01` verified-evidence-only policy is a technically safe default, **not yet an officially approved Yemenia policy**.
5. **1 verification boundary:** Claude's **297-pass** claim cannot be fully re-verified from the committed repo alone because `base/Y-FORMS_v1.0.0.0.html` (needed by `s2_suite`, 48 tests) and archived earlier `src/` snapshots (needed by 3 static assertions: `S4-ST-1`, `CR-ST-2`, `UB-1`) are not in the branch.

**Minimum bar for `ACCEPT`:** Fix `DEF-WPC-11` (1-line regex ordering fix in `cell()`), decide/resolve or explicitly label the remaining global session/resource metrics under `DEF-WPC-02`, address or formally defer `DEF-WPC-07`–`DEF-WPC-10`, and obtain Yemenia approval of the `DEF-WPC-01` evidence policy.

---

## 3. Acceptance Criteria Matrix (PASS / FAIL / PARTIAL)

Runtime tests ran in headless Chromium (`HeadlessChrome/155.0.8059.12` via `/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell`, preload shim `/tmp/pw_shim.js`) with external network requests aborted. Admin login (`82900` / `Yemenia@2026` → `TestPass#2027`) was explicitly asserted (`loginVisible: false`, `YData.isAdmin() === true`, `who.id === "82900"`).

| # | Criterion | Status | Evidence |
|---|---|---|---|
| 1 | Exact commit, size & SHA-256 | **PASS** | `06d00af6…`, 1,461,621 B, SHA-256 `6c8076e0…bc58`, only `yf-s8.js` modified |
| 2 | Reproduce DEF-WPC-01..06 before vs after | **PASS** | Independently ran `tests/wpc_repro.js` on `cf79c06d…` (all 6 reproduced) and `6c8076e0…` (all 6 flipped to fixed values matching `evidence/*.json` verbatim) |
| 3 | Code inspection of `yf-s8.js` | **PARTIAL** | All 6 fixes verified clean **except** caught `DEF-WPC-11` (green `.ok` pill on `UNVERIFIED`), unused `unvExp`/`lv`, and minor edge cases noted in Section 4 |
| 4 | All 11 reporting views & filters | **PARTIAL** | All 11 views render cleanly with KPIs/tables/notes; `fleet`, `group`, `q`, `asOf`, `showAll` reset, and ARIA keyboard tabs work. `sessions`/`instructors`/`rooms`/`overview.k_sessions14`/`k_overcap` remain global (`DEF-WPC-02`) |
| 5 | Audit all 38 S8 tests (`s8_suite.js`) | **PASS** | Ran **38/38 PASS**; `S8-9`, `D-3`, `D-12` genuinely fixed and no longer tautological/bypassed (remaining minor gaps noted in Section 6) |
| 6 | Independently verify all 9 mutations | **PASS** | Executed all 9 mutations directly on a temp copy of `yforms_wpc_rem1.html`; **9/9 killed** by the exact test IDs reported in `evidence/mutation_results.json` |
| 7 | Re-run regression suites / verify 297-pass claim | **PARTIAL** | **246 PASS, 0 runtime regressions**; 3 static-source snapshot mismatches (`S4-ST-1`, `CR-ST-2`, `UB-1`); `s2_suite` (48 tests) blocked by missing `base/Y-FORMS_v1.0.0.0.html` (Section 7) |
| 8 | Read-only behaviour | **PASS** | `localStorage['YPTRMS_V1']` and all `localStorage` keys identical before/after all 11 views and drill-down |
| 9 | CSV completeness & formula injection | **PARTIAL** | Real browser download exported **150/150** overdue rows (BOM + CRLF, 151 lines). Neutralizes `=+-@\t\r\n`, whitespace/ZWSP/BOM, full-width symbols. Still unprefixed: leading `\|` (`\|calc`); `EXPIRED_RESULT` exports raw date (`DEF-WPC-10`) |
| 10 | XSS protection | **PASS** | `<img onerror=...>` injected across **11 entity types**, rendered across all 11 views in EN & AR: `executed: []`, `imgs: 0`, `svgs: 0`, `scripts: 0` |
| 11 | English / Arabic parity & RTL | **PARTIAL** | **242/242** EN/AR key parity (5 new keys + 3 updated notes, 0 missing/extra), RTL strictly scoped to `#yf-s8` (`docDir === ""`). Minor: `'n/a'` stays English in AR `assessments` (`DEF-WPC-10`) |
| 12 | Responsive layout (390/1280/1440px, EN & AR) | **PASS** | **0 overflow issues** across all 66 visible viewport/lang/domain combos (clicked actual Reports nav tab). `<summary>` height is `17px` EN / `26px` AR (`DEF-WPC-10`) |
| 13 | Reconcile DEF-WPC-07..10 | **PASS** | All 4 compared against original WP-C report; explicitly confirmed **UNRESOLVED** (Section 4) |
| 14 | Assess DEF-WPC-01 evidence policy | **PASS** | Distinguished technically safe default vs pending Yemenia policy approval (Section 5) |
| 15 | Native dialogs & uncaught page errors | **PASS** | `nativeDialogs: 0`, `pageErrors: []` |

---

## 4. Full Reconciliation: `DEF-WPC-01` through `DEF-WPC-11`

### Before → After Check (Independent `wpc_repro.js` Reproduction)

| Case | Original `cf79c06d…` | REM1 `6c8076e0…` |
|---|---|---|
| 01 expired cred + `REJECTED` future record | `COMPLIANT`, `0` expired, `100%` | `EXPIRED`, `1` expired, `0%` |
| 02 `fleet=B737` (2 crew, 1 B737) | `1` crew, `2` tasks, `2` FSS reqs | `1` crew, `1` task, `1` FSS req |
| 03 room R `22:00–02:00` vs next-day `01:00–03:00` | `0` double-bookings | `1` double-booking |
| 04 4 soft-deleted (`rules`, `evidence`, `programmes`, `trainingRecords`) | `0` ignored | `4` ignored |
| 05 `fleet=A320` + other-fleet bad date + own bad `validUntil` | `k_badres: 1`, `validUntil: ""` | `k_badres: 0`, `validUntil: {"st":"NODATE"}` |
| 06 3 results, no `testCode` | `1` row (collision) | `3` rows |

### Defect-by-Defect Status

| ID | Original WP-C Description | REM1 Status | Independent Verification & Remaining Notes |
|---|---|---|---|
| **DEF-WPC-01** | `REJECTED`/unverified future-dated `trainingRecords` mask expired credentials as `COMPLIANT` | **FIXED (Logic) — see `DEF-WPC-11` & Sec 5** | Dual-slot `ok` (`legacy \|\| ev==='VERIFIED'`) vs `unv` prevents masking. Independently verified: `c_rej → EXPIRED`, `c_rec → EXPIRED`, `c_ver → COMPLIANT`, `c_only_unv → DATA_GAP (unv: 1, valid: 0)`. *Minor:* `unvExp` is computed at L76 but never displayed. |
| **DEF-WPC-02** | `fleet`/`group`/`q` filters do not apply across domains (violates D-12) | **PARTIAL** | Now filters `tasks` (+ `dq.unlinked`), `fssReqs` (`fssReqsS`), `evidence_gaps`, and `assessments` (`scopedAll`). **Still unfiltered:** `sessions_attendance`, `instructors`, `resources.rooms`/`dbl`, `overview.k_sessions14`, `overview.k_overcap`, and `departments.c_contacts` (repro: `fleet=B737` returned `ov_sessions14: 1, ov_overcap: 1, sess_total: 1` for an unrelated session). Also `tasks` filter runs *before* `isExcl(t)` so a filtered-out `Superseded` task increments `dq.unlinked` (`2`) instead of `dq.exclTasks` (`0`). |
| **DEF-WPC-03** | Overnight & cross-midnight double-booking silently ignored | **FIXED** | `span()` converts `(date, start, hrs)` into continuous minute intervals. Verified: same-night (`C1×C2`), cross-midnight (`C1×C3`), and daytime (`C5×C6`) all detected (`dblRoom: 3, dblInstr: 3`); adjacent `03:00–05:00` correctly non-conflicting. |
| **DEF-WPC-04** | `dq.deleted` undercounts soft-deleted `trainingRecords`, `evidence`, `rules`, `programmes` via `YS8.snapshot()` | **FIXED** | `snapshot()` now calls `g(c)` instead of `lv(c)`. Verified end-to-end across **15** collections (`11` core + `departments`, `fssReqs`, `fss`, `contacts`): `delta: 15 / 15`. *(Minor: `lv` helper on L48 is now dead code.)* |
| **DEF-WPC-05** | `badRes`/`k_badres` ignores active/filtered crew scope; malformed `validUntil` silently dropped | **FIXED (minor edge)** | `scopedAll` fixes scope leak (`k_badres: 0` for `fleet=B737` with bad result on inactive `A320` crew). Latest malformed `validUntil` (`2027-02-29`) renders `NODATE` and increments `dq.badDate`. *Minor edge:* malformed `validUntil` on a **non-latest/superseded attempt** is not counted (`supersededBadVuDqBadDate: 0`). |
| **DEF-WPC-06** | Assessments lacking `testCode`/`code` collide into 1 `latest` row | **FIXED (minor edge)** | `tkey` falls back to `testId \|\| testName \|\| ('#' + nz(r.id))` and increments `dq.noCode`. Verified: `CRM Check` + `LPC Check` + no-name records stay distinct (`latestRows: 3, noCode: 2`). *Minor edge:* two results missing `testCode`, `code`, `testId`, `testName`, **and** `id` still collapse to `'#'`. |
| **DEF-WPC-07** | `taskCrew` ignores `subject_ref.kind`, causing false crew links on ID collision | **UNRESOLVED** | Not in Claude's copy of register. Verified: `DEPARTMENT` task with `subject_ref: {kind:'DEPARTMENT', id:'D1'}` still links to crew `D1` (`c_crew: "Capt Collide"`). |
| **DEF-WPC-08** | `rooms` flags `capacity: 0`/blank as `OK`; session `NOCAP` masks `BADTIME` | **UNRESOLVED** | Not in Claude's copy of register. Verified: `ZeroRoom` and `BlankRoom` both flagged `OK`; session with `start: '99:00'` in `ZeroRoom` flagged `NOCAP` instead of `BADTIME`. |
| **DEF-WPC-09** | Case-sensitive department grouping creates duplicate rows | **UNRESOLVED** | Not in Claude's copy of register. Verified: `'Training'` and `'training'` still render **2 rows**, both showing `contacts: 1`. |
| **DEF-WPC-10** | Minor CSV, i18n, touch-target, dropdown, legacy `courseRecs` items | **UNRESOLVED** | All 5 verified unchanged: (1) `escapeCsvCell('\|calc')` returns `'\|calc'` unprefixed; `EXPIRED_RESULT` CSV exports `'2026-06-01'` with no expired label; (2) AR `assessments.k_passrate` displays literal `'n/a'`; (3) `<summary>` height is `17px` EN / `26px` AR (< 44px); (4) `#s8Fl` still includes inactive-only fleet `B777-INACT`; (5) `evidence_gaps.legacy` omits `crew.courseRecs` (`["SEP"]` only, dropping `CRM`). *(Separately, Claude's own review fixed `showAll` reset and added ARIA tab keyboard navigation.)* |
| **DEF-WPC-11** *(NEW — Medium)* | **`UNVERIFIED` status pill renders GREEN (`s8p ok`)** | **OPEN (NEW)** | `yf-s8.js` L179 checks `/COMPLIANT\|VALID\|VERIFIED\|OK\|Pass\|DONE/` without checking `UNVERIFIED` first — so `"UNVERIFIED"` matches `"VERIFIED"`. Verified live in DOM: `cls: "s8p ok"`, `bg: "rgb(220, 245, 227)"`, `color: "rgb(26, 127, 55)"`, `text: "Evidence not verified"`. Fix: add `UNVERIFIED` to the `warn` or `bad` branch before `ok`. |

*(Claude's extra self-identified fixes verified working: `S8-10` ARIA tablist/keyboard nav including RTL arrow reversal, and `S8-11` `showAll={}` reset on domain click, `setDomain`, filter change (`expanded: 120 → afterFilter: 100`), and search input.)*

---

## 5. Assessment of the `DEF-WPC-01` Evidence Policy

REM1 implements:
> *"Only legacy credentials and training records with `VERIFIED` evidence can establish or renew validity. `RECORDED`, `EVIDENCE_PENDING`, or `REJECTED` training records never mask an older expiry."*

- **Technical safety assessment:** **Sound conservative default.** It eliminates the dangerous false-compliant failure mode where a rejected or unverified future record hides an expired credential.
- **Policy approval status:** **NOT officially approved by Yemenia.** Key distinction:
  1. Legacy `crew.creds` and `crew.courseRecs` have **no** evidence records yet remain **trusted** as `ok`, whereas `trainingRecords` in `RECORDED` or `EVIDENCE_PENDING` state are **not** trusted as `ok`.
  2. Yemenia must formally decide whether: (a) `EVIDENCE_PENDING` renewals should keep a crew member `DATA_GAP` (non-compliant) or show a distinct transitional status (`PENDING_VERIFICATION`), (b) legacy `crew.creds` / `courseRecs` should remain temporarily grandfathered until migration, and (c) `REJECTED` records should trigger a stronger `bad` warning than `RECORDED` / `EVIDENCE_PENDING`.

---

## 6. Audit of the 38 S8 Tests & 9 Mutation Results

### `s8_suite.js` (38/38 PASS independently reproduced)
- **Previously flagged flaws now FIXED:**
  - **`S8-9`** genuinely selects a real group in `#s8Gr`, checks the rendered DOM table row count and KPI `<b>` against an independent count from `Store.get('crew')`, clears the filter, and asserts full restoration.
  - **`D-3`** now covers all **11** core collections (`dq.deleted === 11`), paired with **`WPC-04`** running end-to-end through live `YS8.snapshot()`.
  - **`D-12`** now tests `fleet`, `group`, `q`, and combined filters across 10 outputs (`crew`, `items`, `tasks`, `over`, `evgap`, `res`, `fss`, `badres`, `inactive`, `overview`).
  - **`D-1`** updated to include `VERIFIED` evidence.
- **Remaining minor test gaps:**
  - `D-12` still does not include `sessions`, `instructors`, `rooms`, `k_sessions14`, or `k_overcap` (which remain unfiltered).
  - `WPC-01c` checks `c_status.st === 'UNVERIFIED'` in data, **not** rendered pill color/class (which missed `DEF-WPC-11`!).
  - `D-5` tests only 2 formula vectors; `D-5b` still checks array length (`150`) rather than triggering a real download (our audit confirmed real download works).
  - `D-10`, `D-13` (static regex), `D-14` (static check), and `S8-6` (3 XSS fields) were not expanded; no explicit login-success assertion was added at the top of `s8_suite.js`.

### Independent 9-Mutation Audit (`tests/mutation_check.py`)
Executed all 9 mutations directly on an isolated copy of `yforms_wpc_rem1.html`:

| Mutation | Genuinely Represents Original Defect? | Independent Result (Tests Failed) | Matches Claude's JSON? |
|---|---|---|---|
| `DEF-WPC-01` | Yes (`slot = 'ok'`) | `['WPC-01a', 'WPC-01c']` | EXACT MATCH |
| `DEF-WPC-02` | Yes for tasks/fssReqs (`crewFilter = false`) | `['D-12', 'WPC-02']` | EXACT MATCH |
| `DEF-WPC-03` | Yes (restores same-date & `b>a` guard) | `['WPC-03a', 'WPC-03b']` | EXACT MATCH |
| `DEF-WPC-04` | Yes (restores `lv()` pre-stripping) | `['WPC-04']` | EXACT MATCH |
| `DEF-WPC-05a` | Yes (removes `scopeIds` on `resRaw`) | `['D-12', 'WPC-05a', 'WPC-05b']` | EXACT MATCH |
| `DEF-WPC-05c` | Yes (`vuBad = false`) | `['WPC-05c']` | EXACT MATCH |
| `DEF-WPC-06` | Yes (restores `testCode \|\| code` key) | `['WPC-06']` | EXACT MATCH |
| `S8-9 wiring` | Yes (breaks `#s8Gr` listener) | `['S8-9']` | EXACT MATCH |
| `D-3 sessions` | Yes (replaces `cnt` with `live`) | `['D-3', 'WPC-04']` | EXACT MATCH |

*Note:* Mutation coverage does not exercise `DEF-WPC-02` session/resource filtering, `DEF-WPC-11` pill CSS, or `DEF-WPC-07`–`DEF-WPC-10`.

---

## 7. Regression Suite Verification (Claude's 297-Pass Claim)

All suites were run against exact `releases/wpc-rem/yforms_wpc_rem1.html` (`6c8076e0…`):

| Suite | Claimed | Independently Observed | Notes |
|---|---|---|---|
| `s8_suite` | 38/38 | **38 / 38 PASS** | Direct run |
| `s3_suite` | 47/47 | **47 / 47 PASS** | `src/` aliased to committed `src_v3/` |
| `crew_ui2_suite` | 36/36 | **36 / 36 PASS** | `src_v2/` aliased to committed `src_v3/` |
| `remediation_suite` | 20/20 | **20 / 20 PASS** | Protected candidate `5182342935…` from `qa/s4/production/` |
| `ds_suite` | 15/15 | **15 / 15 PASS** | Direct run against `src_v3/` |
| `sync_suite` | 9/9 | **9 / 9 PASS** | Direct run |
| `wpa_suite` | 4/4 | **4 / 4 PASS** | Direct run with `yds_auto.js` |
| `consolidated_suite` | 3/3 | **3 / 3 PASS** | Direct run |
| `s4_suite` | 30/30 | **29 / 30** *(1 static mismatch)* | `S4-ST-1` static scan expects earlier archived `src/yf-s4-tasks.js`, absent from repo |
| `crew_suite` | 24/24 | **23 / 24** *(1 static mismatch)* | `CR-ST-2` static scan expects earlier archived `src/yf-s4-crew.js`, absent from repo |
| `crew_ui2_new_suite` | 23/23 | **22 / 23** *(1 static mismatch)* | `UB-1` hash comparison expects earlier archived `src/yf-s4-crew.js`, absent from repo |
| `s2_suite` | 48/48 | **BLOCKED (env fixture)** | Requires external `base/Y-FORMS_v1.0.0.0.html`, absent from repo |
| **Totals** | **297** | **246 PASS · 0 runtime regressions · 3 static-snapshot mismatches · 48 blocked** | Claim cannot be 100% independently confirmed from the committed repo alone |

---

## 8. Product Decisions Requiring Yemenia Approval

1. **Evidence policy (`DEF-WPC-01`):** Approve/adjust verified-evidence-only renewal rule, treatment of `EVIDENCE_PENDING`/`RECORDED`, and temporary grandfathering of legacy `crew.creds`/`courseRecs`.
2. **Filter scope for sessions/resources (`DEF-WPC-02`):** Confirm whether `fleet`/`group`/`q` should filter sessions, instructors, rooms, and overview session KPIs, and confirm whether crew filters should hide unlinked/departmental tasks (currently hidden & counted in `dq.unlinked`).
3. **Expiry warning windows & compliance-rate formula:** Confirm 30/60/90-day windows and whether `EXPIRING` counts as compliant.
4. **Programme eligibility/holders, assessment pass-rate basis, instructor/room thresholds, legacy `courseRecs` visibility, Western vs Arabic-Indic digits, and native Arabic wording review** (carried forward from WP-C audit).

---

## 9. Environmental Limitations & Reproduction

- **Not tested:** Real iPhone/iPad Safari, Android devices, live Firebase/cloud sync, large-dataset performance, screen readers, printing, native Arabic review.
- **Key commands run (read-only on repo):**
  - `BUILD=/tmp/wpc_orig.html node /tmp/wpc-rem-out/tests/wpc_repro.cjs`
  - `BUILD=/tmp/wpc-repo/releases/wpc-rem/yforms_wpc_rem1.html node /tmp/wpc-rem-out/tests/wpc_repro.cjs`
  - `BUILD=/tmp/wpc-repo/releases/wpc-rem/yforms_wpc_rem1.html node /tmp/wpc-rem-out/tests/s8_suite.cjs`
  - `python3 /tmp/run_mutations.py`
  - `node /tmp/wpc_rem1_audit.cjs`, `node /tmp/wpc_rem1_extra.cjs`, `node /tmp/wpc_vis_layout.cjs`
