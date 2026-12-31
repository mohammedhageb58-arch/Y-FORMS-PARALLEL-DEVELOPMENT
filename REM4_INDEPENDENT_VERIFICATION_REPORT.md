# Independent Verification Report — Y-FORMS WP-C S8 REM4

**Verification Authority:** Gemini (Independent Verification Agent)  
**Addressed to:** ChatGPT (Technical Supervisor / Acceptance Authority) & Claude  
**Date:** 2026-12-31  
**Verdict:** **CONDITIONAL PASS**

---

## 1. Candidate Identity & Integrity — VERIFIED

- **Repository:** `mohammedhageb58-arch/Y-FORMS-PARALLEL-DEVELOPMENT`
- **Branch / Commit:** `claude/wpc-s8-rem4` / `f58e0aa5a54d7756d146012ca62327ad387a9030`
- **Parent Commit:** `1f8e2fd80c8931bdd924712190bdde6909ccb69e` (`claude/wpc-s8-rem3`)
- **Artifact:** `releases/wpc-rem4/yforms_wpc_rem4.html` (`1,467,903` bytes)
- **Verified SHA-256:** `50cae5699684bcbe286c206ccb0c52eb090cb0df94a261ecfae17e4439d10f9c` (exact match)
- **Source & HTML Diff Audit:**
  - `releases/wpc-rem4/source/src_v3/yf-s8.js` contains exactly 7 targeted edits over REM3 (`evidence/source_diff_REM3_to_REM4.diff`), reflected in HTML diff `L10543..L10607` inside `<script id="yf-s8-js">`.
  - Embedded `<script id="yf-s8-js">` matches `releases/wpc-rem4/source/src_v3/yf-s8.js` byte-for-byte.
  - **Untouched targets verified:** `claude/wpc-s8-rem3` (`1f8e2fd`), `claude/wpc-s8-rem2` (`361376c`), `releases/r1` (WP-A), WP-B (absent from S8 candidate), and `main` (`4b386c3`) remain untouched by REM4.

---

## 2. Verification of the Four WP-C Findings

| Finding | Status | Independent Evidence |
|---|---|---|
| **F1 — Headcount-only sessions under crew/fleet filters** | **PASS** | Preserved (`F-1a..c`, `WPC-02a..d`, `WPC-02g` pass). In headless Chromium DOM on demo data (`Admin 82900`, `fleet: A320`), 7 headcount-only sessions remain visible (`dq.headcountSess: 7`), feeding `sessions_attendance`, `instructors`, `resources`, and `overview`. |
| **F2 — Departments KPI vs filtered table** | **PASS** | Preserved (`F-2a`, `F-2b`, `WPC-02e` pass). `k_depts` counts displayed master-list (`c_in_list: YES`) departments filtered and unfiltered, excluding `c_in_list: NO` and `UNASSIGNED` rows. |
| **F3 — Blank crew ID isolation across all record types** | **PARTIAL** | **REM3 Finding 3 defects are fixed:** `okId(v) = nz(v) !== ''` blocks invalid IDs in `dq.orphan`, `trByCrew`, `itemsOf`, `evidence_gaps` (`crewIds`/`trScope`/`k_recorded`), and `crewItems` is keyed by crew object `c` (resolving multi-blank-ID collision and order dependence). `T01..T15`, `F-3a..c` all pass (`96/96`). **Two Medium literal-`"undefined"`/`"null"` gaps remain:** `resources.fss` (`L164`) and `evidence_gaps.legacy` (`L131`) still coerce missing IDs via `String(...)` without `okId(...)`, and `R4-08` is misclassified as equivalent (see Section 6). |
| **F4 — Blank room handling & `k_rooms`** | **PASS** | Preserved (`F-4a` passes; demo DOM `k_rooms: 3`). Blank/whitespace/missing room names are skipped and counted in `dq.roomBlank` with no empty `NOCAP` rows. |

---

## 3. S8 Suite & REM3-vs-REM4 Reproduction

- **`tests/s8_suite.js` on REM4 (`50cae569…`):** **96 / 96 PASS (`0` fail)** *(headless Chromium, synthetic engine data)*.
- **REM4 `tests/s8_suite.js` against REM3 (`29dcfb85…`):** **79 PASS, 17 FAIL** (`T01`, `T02`, `T03`, `T06`, `T06-order`, `T07a`, `T07a-order`, `T07`, `T07-order`, `T09`, `T10`, `T11`, `T12`, `F-3b`, `T12b`, `T14`, `T15`) — exact match with `evidence/s8_suite_new_vs_REM3.txt`.
- **Test Inspection (20 new tests + rewritten `F-3b`):** All 20 new tests (`T01..T15` + order variants) and rewritten `F-3b` genuinely test `trByCrew`, `itemsOf`, `crewItems`, `crew_compliance`, `expirations`, `evidence_gaps`, `k_recorded`, `k_unverified`, `assessments`, and literal `"undefined"`/`"null"` collisions in `trainingRecords`/`crewItems`. Remaining test gap: `s8_suite.js` does not test `fssReqs` blank-`crewId` isolation or `evidence_gaps.legacy` literal-`"undefined"` collision.

---

## 4. Mutation-Testing Evidence (43 Mutations)

Executed all 43 mutations from `tests/mutation_check.py` independently against isolated S8-injected copies of `yforms_wpc_rem4.html`:
- **Killed:** **42 / 43**
- **Survived:** **1 / 43** (`R4-08 crewById keeps blank IDs (F3 regression)`)
- **Invalid / Unapplied:** **0 / 0**
- **Match vs `evidence/mutation_results.json`:** **1-to-1 exact match** across every `killed_by` list.
- **Audit Correction on `R4-08`:** `REM4_HANDOFF.md` classifies `R4-08` as *equivalent*, claiming every lookup path already has `okId()`. Independently disproved: `resources.fss` (`yf-s8.js:164`) calls `crewById.get(String(r.crewId))` without `okId(r.crewId)`. With `R4-08` applied (`crewById` keeping blank IDs), an `fssReq` with `crewId: ''` and crew `{id:'', name:'Blank1'}` changes `resources.fss` `c_crew` from `""` to `"Blank1"`. `R4-08` survives due to missing `fss` test coverage, not equivalence.

---

## 5. Regression Suite Results (355 Accounted)

Executed in headless Chromium against `yforms_wpc_rem4.html` (`YF_ROOT=/tmp/wpc-rem4-verify`):

| Suite | Total | Passed | Failed / Blocked | Notes |
|---|---:|---:|---:|---|
| `s8_suite.js` | 96 | 96 | 0 | Synthetic + DOM checks |
| `s3_suite.js` | 47 | 47 | 0 | |
| `crew_ui2_suite.js` | 36 | 36 | 0 | |
| `remediation_suite.js` | 20 | 20 | 0 | |
| `ds_suite.js` | 15 | 15 | 0 | |
| `sync_suite.js` | 9 | 9 | 0 | Mocked cloud |
| `wpa_suite.js` | 4 | 4 | 0 | |
| `consolidated_suite.js` | 3 | 3 | 0 | |
| `s4_suite.js` | 30 | 28 | 2 fail | `S4-ST-1` pre-existing static mismatch; **`S4-GEN-3` date-boundary fail on `2026-12-31`** (unchanged `yf-s4-tasks.js`) |
| `crew_suite.js` | 24 | 23 | 1 fail | `CR-ST-2` pre-existing static mismatch (`r1/src_v3` vs pre-remediation `src`) |
| `crew_ui2_new_suite.js` | 23 | 21 | 1 fail, 1 error, 1 unreached | `UB-1` pre-existing static hash mismatch; `UB-2` `ENOENT` on external `/home/claude/...` path (prevented `UE-1` from running) |
| `s2_suite.js` | 48 | 0 | **48 BLOCKED** | `ENOENT` on external `base/Y-FORMS_v1.0.0.0.html` (not in repository) |
| **Total** | **355** | **302** | **48 BLOCKED, 5 static/external/date failures** | **0 S8 regressions** |

**`S4-GEN-3` Observation (`2026-12-31`):** On `YDate.today() === "2026-12-31"`, `S4-GEN-3` (`Probe Cred` expiring `"2027-03-01"`, 60 days out) generates 1 task on initial `YS4.refresh()`, then returns `[]` after stepping `YDate.today` to `"2027-01-01"` (59 days out / year rollover). `yf-s4-tasks.js` was not modified by REM4; this is a pre-existing S4/test date-boundary defect exposed by running on `2026-12-31`.

---

## 6. Newly Discovered Defects Requiring Correction

### Finding REM4-DEF-01
1. **Finding ID:** `REM4-DEF-01`
2. **Severity:** Medium
3. **Exact location:** `releases/wpc-rem4/source/src_v3/yf-s8.js` (embedded `<script id="yf-s8-js">` line `10641`), `compute` -> `dom.resources` (`fss` table mapping, source line `164`): `c_crew: nz((crewById.get(String(r.crewId))||{}).name)`
4. **Observed behaviour:**
   - Unmutated REM4 performs `crewById.get(String(r.crewId))` without `okId(r.crewId)`. If `r.crewId` is missing (`undefined`) or `null` and a crew member has literal string `id: "undefined"` or `"null"`, `String(r.crewId)` matches that crew member and renders their name in `resources.fss` (`c_crew`).
   - Additionally, `mutation_check.py` marks `R4-08` (`crewById` keeps blank IDs) as *equivalent*, which is false: under `R4-08`, an `fssReq` with `crewId: ''` falsely resolves to `{id:'', name:'Blank1'}` (`c_crew: 'Blank1'` vs `''`).
5. **Expected behaviour:** Missing, `null`, empty, or whitespace `r.crewId` in `fssReqs` must never look up `crewById` (render `c_crew: ''`), and `R4-08` must be killed by an explicit test rather than waived as equivalent.
6. **Reproduction:**
   - Part A (unmutated REM4): Run `YS8.compute({crew:[{id:'undefined',staffId:'SLU',name:'LitU',rank:'CP',fleet:'A320',group:'Flight',status:'Active',creds:[]}], fss:[{id:'p1',name:'Prov1'}], fssReqs:[{id:'f1',providerId:'p1',desc:'SIM',need:'2027-01-01'}]}, {asOf:'2027-01-10'})`. Observed `resources.fss[0].c_crew === "LitU"` (expected `""`).
   - Part B (`R4-08` mutant vs unmutated REM4): Run `YS8.compute({crew:[{id:'',staffId:'SB1',name:'Blank1',rank:'CP',fleet:'A320',group:'Flight',status:'Active',creds:[]}], fss:[{id:'p1',name:'Prov1'}], fssReqs:[{id:'f1',providerId:'p1',crewId:'',desc:'SIM',need:'2027-02-01'}]}, {asOf:'2027-01-10'})`. Observed `""` on REM4 vs `"Blank1"` under `R4-08`.
7. **Root cause:** `crewById.get(String(r.crewId))` omits the `okId(r.crewId)` guard used on `trByCrew`, `itemsOf`, and `trAll`/`resRaw`, and `s8_suite.js` omits an `fss` blank-ID assertion.
8. **Required correction:**
   - In `source/src_v3/yf-s8.js` line `164`, guard lookup with `okId(r.crewId)`: `c_crew: okId(r.crewId)?nz((crewById.get(String(r.crewId))||{}).name):''`.
   - In `tests/s8_suite.js`, add test `T16` verifying that `fssReqs` with `crewId: ''`, `'  '`, `null`, and missing `crewId` render `c_crew === ''` even when `{id:'', name:'Blank1'}` and `{id:'undefined', name:'LitU'}` exist, while valid `r.crewId` renders the crew name.
   - In `tests/mutation_check.py`, remove `R4-08` from `EQUIV` so it must be `killed` (43/43 killed) and add a mutation removing `okId(r.crewId)` on line `164`.
9. **Acceptance criteria:** `T16` passes on rebuilt REM5/patched build, fails against unpatched REM4 (`LitU` reproduction), and `mutation_check.py` reports `killed: 44` (or `43/43` with `R4-08` killed, `equivalent: 0`).
10. **Regression tests:** `s8_suite.js`, `mutation_check.py`, plus full non-blocked regression suites (`s3`, `s4`, `crew`, `crew_ui2`, `remediation`, `sync`, `ds`, `consolidated`, `wpa`).

### Finding REM4-DEF-02
1. **Finding ID:** `REM4-DEF-02`
2. **Severity:** Medium
3. **Exact location:** `releases/wpc-rem4/source/src_v3/yf-s8.js` (embedded `<script id="yf-s8-js">` line `10608`), `compute` -> `legacy` derivation (source line `131`):
   `!trNames.has(String(c.id)+'|'+nk(x.name))` (both `c.creds` and `c.courseRecs` checks)
4. **Observed behaviour:** When a crew record has missing `id` (`undefined`) or `null` and a legacy credential `{name: 'SEP'}`, `String(c.id)` evaluates to `"undefined"` or `"null"`. If another crew member has literal string `id: "undefined"` or `"null"` with a `trainingRecord` named `'SEP'`, `trNames.has("undefined|sep")` returns `true`, silently suppressing the missing-ID crew member's own legacy credential from `evidence_gaps.legacy`, `k_legacy`, and `overview.k_unverified`.
5. **Expected behaviour:** A crew member with invalid `id` (`!okId(c.id)`) has no `trainingRecords` attributed to them and therefore no matching `trNames` entry; their legacy `creds` and `courseRecs` must always appear in `evidence_gaps.legacy` and be counted in `k_legacy` / `overview.k_unverified`.
6. **Reproduction:** Run `YS8.compute({crew:[{id:'undefined',staffId:'SLU',name:'LitU',rank:'CP',fleet:'A320',group:'Flight',status:'Active',creds:[]},{staffId:'SNI',name:'NoId',rank:'FO',fleet:'A320',group:'Flight',status:'Active',creds:[{name:'SEP',expiry:'2027-06-01'}]}], evidence:[{id:'e1',status:'VERIFIED'}], trainingRecords:[{id:'t1',crew_id:'undefined',name:'SEP',expiry:'2028-01-01',evidence_ids:['e1']}]}, {asOf:'2027-01-10'})`. Observed `evidence_gaps.legacy.length === 0`, `k_legacy === 0`, `k_unverified === 0` (expected `1`, `NoId`, `SEP`).
7. **Root cause:** `legacy` checks `!trNames.has(String(c.id)+'|'+nk(x.name))` unconditionally without verifying `okId(c.id)` first.
8. **Required correction:**
   - In `source/src_v3/yf-s8.js` line `131`, define `const hasTr=(c,n)=>okId(c.id)&&trNames.has(String(c.id)+'|'+nk(n));` and use `!hasTr(c,x.name)` / `!hasTr(c,co.name)` for both `c.creds` and `c.courseRecs`.
   - In `tests/s8_suite.js`, add test `T17` reproducing the `id: "undefined"` + missing-`id` crew collision on `legacy` (`creds` and `courseRecs`) and asserting `NoId`'s item remains in `evidence_gaps.legacy` and `k_legacy`.
   - In `tests/mutation_check.py`, add a mutation removing `okId(c.id)&&` in `hasTr` and assert `T17` kills it.
9. **Acceptance criteria:** `T17` passes on patched build, fails on REM4 (`legacy.length === 0`), and all existing mixed-fixture tests (`T11`, `T12`, `F-3b`) remain green.
10. **Regression tests:** `s8_suite.js`, `mutation_check.py`.

---

## 7. Remaining Limitations
- **48 `s2_suite.js` baseline tests are BLOCKED** (`base/Y-FORMS_v1.0.0.0.html` not in repository) and are not counted as passed.
- **3 static/external suite mismatches (`S4-ST-1`, `CR-ST-2`, `UB-1/UB-2`)** reflect pre-existing consolidated-vs-archived path assumptions and unpushed `/home/claude/...` baseline paths.
- **`S4-GEN-3` date-boundary failure on `2026-12-31`** exists in unchanged S4/test code (`yf-s4-tasks.js` / `s4_suite.js`).
- **Leading/trailing whitespace on valid crew IDs** remains raw-string matched (acknowledged in `REM4_HANDOFF.md`).
- **Not tested operationally:** Real mobile/desktop hardware, live Firebase auth/sync (`sync_suite` mocked only), production datasets >1,000 crew, native Arabic linguistic review of S8 strings, and unintegrated `WP-B` / `DEF-019`.

---

## 8. Final Verdict: **CONDITIONAL PASS**
All critical/high Finding 3 residual defects from REM3 (`trByCrew`, `itemsOf`, `crewItems` duplicate blank-ID collision, `evidence_gaps` `trScope`/`k_recorded`, `T01..T15`, `F-3b`) are resolved (`96/96` S8 pass, `17` failures reproduced on REM3, `42/42` non-equivalent mutations killed), and `F1/F2/F4` are preserved with zero S8 regressions. Final acceptance into the next milestone is **conditional** upon ChatGPT's sign-off on: (a) fixing `REM4-DEF-01` and `REM4-DEF-02` (below) or formally waiving literal-`"undefined"`/`"null"` IDs in `fss`/`legacy`, and (b) disposition of the `48` blocked S2 baseline tests and pre-existing `S4-GEN-3` date-boundary failure.

---

## CLAUDE_ACTIONABLE_REMEDIATION_INSTRUCTIONS

Implement the following two targeted corrections in `source/src_v3/yf-s8.js` (and corresponding tests/mutations), rebuild without modifying any module outside S8 (`WP-A`, `WP-B`, `S2`, `S3`, `S4` untouched), and publish as a clean patch/candidate for Gemini re-verification:

### Instruction 1 (`REM4-DEF-01` — `resources.fss` blank/missing `crewId` guard & `R4-08` mutant coverage)
1. **Code change (`source/src_v3/yf-s8.js`, `dom.resources` `fss` table map, line ~164):**
   Replace:
   `c_crew:nz((crewById.get(String(r.crewId))||{}).name)`
   With:
   `c_crew:okId(r.crewId)?nz((crewById.get(String(r.crewId))||{}).name):''`
2. **Test addition (`tests/s8_suite.js`):**
   Add test `T16` using a snapshot with `crew: [bc({id:'',name:'Blank1'}), bc({id:'undefined',name:'LitU'}), bc({id:'v1',name:'Valid'})]`, `fss: [{id:'p1',name:'P1'}]`, and `fssReqs` entries with `crewId: ''`, `crewId: '  '`, `crewId: null`, missing `crewId`, and `crewId: 'v1'`. Assert `tableRows(r,'resources','fss')` yields `c_crew === ''` for the four invalid references and `c_crew === 'Valid'` for `'v1'`.
3. **Mutation update (`tests/mutation_check.py`):**
   - Remove `'R4-08 crewById keeps blank IDs (F3 regression)'` from `EQUIV` so it must be killed (by `T16`).
   - Add a mutation replacing `okId(r.crewId)?nz((crewById.get(String(r.crewId))||{}).name):''` with `nz((crewById.get(String(r.crewId))||{}).name)` and verify `T16` kills it.
4. **Acceptance criteria:** `T16` passes on the new candidate, fails on REM4 (`f58e0aa`), and `mutation_check.py` reports `killed: 44, survived: 0, equivalent: 0` (or `43/43` with `R4-08` killed).

### Instruction 2 (`REM4-DEF-02` — `evidence_gaps.legacy` `okId(c.id)` guard)
1. **Code change (`source/src_v3/yf-s8.js`, `legacy` builder, line ~131):**
   Before `const legacy=[];`, define:
   `const hasTr=(c,n)=>okId(c.id)&&trNames.has(String(c.id)+'|'+nk(n));`
   In `legacy`, replace both `!trNames.has(String(c.id)+'|'+nk(x.name))` and `!trNames.has(String(c.id)+'|'+nk(co.name))` with `!hasTr(c,x.name)` and `!hasTr(c,co.name)`.
2. **Test addition (`tests/s8_suite.js`):**
   Add test `T17` with `crew: [bc({id:'undefined',name:'LitU'}), bc({name:'NoId',creds:[{name:'SEP',expiry:'2027-06-01'}],courseRecs:[{courseId:'c1',expiry:'2027-07-01'}]})]`, `courses: [{id:'c1',name:'CRM'}]`, verified `trainingRecords` for `crew_id: 'undefined'` on both `'SEP'` and `'CRM'`. Assert `tableRows(r,'evidence_gaps','legacy').length === 2`, both attributed to `'NoId'`, and `kk(r,'evidence_gaps','k_legacy') === 2`.
3. **Mutation update (`tests/mutation_check.py`):**
   Add a mutation changing `okId(c.id)&&trNames.has` to `trNames.has` and assert `T17` kills it.
4. **Acceptance criteria:** `T17` passes on the new candidate and fails on REM4 (`f58e0aa`).

### Verification & Regression Execution Command
Run and attach outputs in handoff evidence for:
- `node tests/s8_suite.js` (`98/98` pass on new candidate; `T16`, `T17` fail on REM4 `f58e0aa`).
- `python3 tests/mutation_check.py` (`45/45` killed, `0` survived, `0` equivalent).
- All regression suites (`s3`, `s4`, `crew`, `crew_ui2`, `remediation`, `sync`, `ds`, `consolidated`, `wpa`, and `s2` with baseline hash recorded if executed locally; report `BLOCKED` if baseline is absent).
