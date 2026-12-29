# Y-FORMS — WP-C (S8 Reporting & Intelligence) Independent Verification Report

**Prepared by:** Gemini (Independent Engineering Support, QA & Verification)  
**Date:** 27 December 2026  
**Authority Notice:** ChatGPT retains final acceptance authority. This report provides independent, reproducible verification evidence on the exact WP-C candidate. No production or candidate file was modified.

---

## 1. Candidate Identity & Integrity Check

| Item | Expected | Observed | Status |
|---|---|---|---|
| Repository | `mohammedhageb58-arch/Y-FORMS-PARALLEL-DEVELOPMENT` | Cloned read-only to `/tmp/wpc-repo` | PASS |
| Branch | `claude/wpc-s8` | `claude/wpc-s8` | PASS |
| Commit SHA | `0813827441ef0fdd4a87107bd5bc741cfd973c2f` | `0813827441ef0fdd4a87107bd5bc741cfd973c2f` | PASS |
| Parent Commit (R1-C1) | `f65a4ced4bf08614690ace4bed3d650e4e8f59ec` | `f65a4ced4bf08614690ace4bed3d650e4e8f59ec` | PASS |
| Target File | `releases/wpc/yforms_r1_c3_s8.html` | `releases/wpc/yforms_r1_c3_s8.html` | PASS |
| File Size | 1,457,787 bytes | 1,457,787 bytes | PASS |
| Candidate SHA-256 | `cf79c06da2308f6650f12ff493a8c3665eada73b53a41e8a1ac5b6e72ca12700` | `cf79c06da2308f6650f12ff493a8c3665eada73b53a41e8a1ac5b6e72ca12700` (verified before and after all tests) | PASS |
| Base R1-C1 SHA-256 | `0480205e1e1f7453a6598f5845c71f8a5fa81d77c1429109048a1dd10cdb274d` | `0480205e1e1f7453a6598f5845c71f8a5fa81d77c1429109048a1dd10cdb274d` | PASS |
| WP-B (`R1-C2`) Included? | No | Not included (confirmed via diff vs R1-C1) | PASS |

### Diff Proof vs R1-C1
- **Source diff (`diff -rq releases/r1/source releases/wpc/source`)**:
  - Modified: `source/build_s2.py` (changed hardcoded `R='/home/claude/s5b/'` to dynamic dirname; replaced `src_v3/s8_engine.html` + `src_v3/s8_mount.html` with `<script id="yf-s8-js">` loading `src_v3/yf-s8.js` + `<div id="yf-s8-host"></div>`).
  - Added: `source/src_v3/yf-s8.js` (217 lines, 52,465 bytes).
- **Built HTML diff (`diff -u r1_c1.html yforms_r1_c3_s8.html`)**: exactly **2 hunks** (524 unified-diff lines total):
  - `@@ -414,33 +414,7 @@` — replaced `#yf-s8-operational-intelligence-workspace` mount with `<div id="yf-s8-host"></div>`.
  - `@@ -10502,267 +10476,225 @@` — replaced `<script id="yf-s8-runtime-engine">` with `<script id="yf-s8-js">`.
- **Verdict:** **PASS** — S8 is the sole functional addition over R1-C1.

---

## 2. Executive Recommendation

**Recommendation: `CONDITIONAL ACCEPTANCE` (NOT accepted as-is; remediation required before release approval).**

The S8 module (`YS8`, version `S8-2`) is a genuine, read-only, bilingual replacement of the earlier scaffold with clean isolation from R1-C1, strong XSS protection, accurate expiry boundary math, reliable untruncated CSV export, zero overflow across mobile and desktop viewports, and 25/25 passing assertions in Claude's suite. However, independent verification reproduced **two High-severity functional defects** (`DEF-WPC-01`, `DEF-WPC-02`), **four Medium-severity defects** (`DEF-WPC-03`–`DEF-WPC-06`), **four Low-severity defects/UX gaps** (`DEF-WPC-07`–`DEF-WPC-10`), and **significant test-coverage flaws** in `releases/wpc/tests/s8_suite.js` (notably tautological `S8-9` and incomplete `D-3`/`D-12`).

**Acceptance conditions:** Remediate `DEF-WPC-01` and `DEF-WPC-02` at minimum (strongly recommend resolving `DEF-WPC-03`–`DEF-WPC-06` in the same patch), correct the weak assertions in `s8_suite.js`, and obtain Yemenia sign-off on the open product decisions listed in Section 8.

---

## 3. Acceptance Criteria Matrix (PASS / FAIL / PARTIAL)

All runtime checks ran in headless Chromium (`playwright` `chromium-headless-shell` v1260) against the exact `file://` candidate with external network requests aborted. Admin login (`82900` / `Yemenia@2026`, forced password change to `TestPass#2027`) was explicitly asserted (`loginVisible: false`, `YData.isAdmin() === true`, `who.id === "82900"`).

| # | Criterion | Status | Key Evidence |
|---|---|---|---|
| 1 | Exact identity & SHA-256 | **PASS** | `cf79c06da2308f6650f12ff493a8c3665eada73b53a41e8a1ac5b6e72ca12700` (1,457,787 bytes), verified pre- and post-run |
| 2 | Only functional addition over R1-C1 is S8 | **PASS** | Exactly 2 HTML diff hunks; only `build_s2.py` + `source/src_v3/yf-s8.js` differ |
| 3 | All 11 reporting views render cleanly | **PASS** | `overview` + 10 domains render KPIs, tables, notes, no placeholders, zero page errors on demo data (`crew: 14`, `items: 76`, `tasks: 46`, `sessions: 7`, `unverified: 48`) and on empty `{}` snapshot |
| 4 | D-1 Renewal replaces older record | **FAIL** | Works for valid/verified renewals, **but** `REJECTED`/`RECORDED` future-dated `trainingRecords` also replace expired legacy records and mark crew `COMPLIANT` (`DEF-WPC-01`). Tie-breaking on identical expiry is insertion-order dependent. |
| 5 | D-2 Missing/malformed expiry never valid | **PASS** | `2027-02-29` (non-leap), `2027-01-32`, `2027-1-5`, blank/malformed → `NO_EXPIRY`; `2028-02-29` → `VALID`; boundaries `-1, 0, 1, 30, 31, 60, 61, 90, 91` all exact. |
| 6 | D-3 Soft-deleted records excluded & counted | **PARTIAL** | Excluded properly, **but** `dq.deleted` undercounts deleted `trainingRecords`, `evidence`, `rules`, `programmes` via real `YS8.snapshot()` (delta `1` instead of `5`: `DEF-WPC-04`). |
| 7 | D-4 Duplicate sessions counted once | **PASS** | Exact-key deduplication counts once and increments `dq.dupSess` (verified in `s8_suite.js` and demo snapshot). |
| 8 | D-5 CSV completeness & formula-injection protection | **PARTIAL** | Real UI click downloaded all **150/150** overdue rows (`yforms-tasks_bottlenecks-tk_over-2026-12-27.csv`, BOM + CRLF, 151 lines). Neutralizes `=`, `+`, `-`, `@`, `\t`, `\r`, `\n`, leading space, NBSP, ZWSP, BOM, full-width operators. **Gaps:** leading `\|` (`\|calc`) is unprefixed; `EXPIRED_RESULT` exports raw date without expired status (`DEF-WPC-10`). |
| 9 | D-6 ID-based crew–task links | **FAIL** | No name-substring matching, **but** `taskCrew` pushes `subject_ref.id` without checking `subject_ref.kind === 'CREW'`, linking a `DEPARTMENT` task to crew `D1` (`DEF-WPC-07`). |
| 10 | D-7 Assessment logic | **FAIL** | Pass rate counts attempts and latest attempt drives status, **but** (a) `k_badres` ignores active/fleet scope and malformed `validUntil` is silently dropped (`DEF-WPC-05`), and (b) assessments lacking `testCode`/`code` collide into 1 row (`DEF-WPC-06`). |
| 11 | D-8 Overnight hours & per-session capacity | **FAIL** | Duration math (4h overnight) and unclamped fill (125% `OVERCAP`) work, **but** overnight and cross-midnight double-booking conflicts are silently ignored for both rooms and instructors (`DEF-WPC-03`). Also `rooms` table flags `capacity: 0`/blank as `OK`, and session `NOCAP` masks `BADTIME` (`DEF-WPC-08`). |
| 12 | D-9 Task KPIs & exclusions | **PARTIAL** | Superseded/cancelled excluded, on-hold past due separated, done never overdue, blank dept → `UNASSIGNED`. **Gap:** case-sensitive dept grouping creates duplicate rows for `'Training'` vs `'training'` (`DEF-WPC-09`). |
| 13 | D-10 No clamped/impossible rates | **PASS** | Over-capacity flagged as `OVERCAP`; fill unclamped (note: `s8_suite.js` D-10 only checks `k_overcap === 1`). |
| 14 | D-11 Missing/null-field guards | **PASS** | Null records and missing fields do not crash any of the 11 domains (verified on both synthetic null fixtures and empty `{}` snapshot). |
| 15 | D-12 One filtered crew scope across KPIs & tables | **FAIL** | `fleet`/`group`/`q` filter `crew`, `expirations`, `evidence_gaps`, `assessments` (except `badRes`), and `courses.holders`/`elig`, **but do NOT filter** `tasks_bottlenecks`, `sessions_attendance`, `instructors`, `resources`, `departments` task counts, or `overview` KPIs `k_open_tasks`, `k_overdue`, `k_sessions14`, `k_overcap` (`DEF-WPC-02`). |
| 16 | D-13 No substring name-matching classification | **PASS** | Confirmed in source (`yf-s8.js`): exact normalized (`nk`) equality used for credentials, rooms, courses, departments; only user search box `q` uses `.includes(q)`. (Minor note: `isHold` uses `/hold/i` regex on task status.) |
| 17 | D-14 Dynamic as-of date (not hardcoded) | **PASS** | Defaults to local date; shifting `asOf` from `2027-01-10` to `2027-03-01` dynamically moves a `2027-02-01` item from `EXPIRING_30` to `EXPIRED`. |
| 18 | XSS protection (all 11 views, EN + AR) | **PASS** | Injected `<img onerror=...>` and `"><svg onload=...>` across **11 entity types** (crew name, staffId, rank, fleet, group, cred, task title/dept, session course/room/instructor, course code/name/roles, room name, dept name, test code/name/domain, testResult name/evaluator, fss provider/desc, trainingRecord name). Result: `executed: []`, `imgs: 0`, `svgs: 0`, `scripts: 0`. |
| 19 | Read-only behaviour | **PASS** | `localStorage['YPTRMS_V1']` (93,093 bytes) and all `localStorage` keys identical before/after rendering all 11 views, drill-down clicks, and filter changes; `0` `<textarea>`, `[contenteditable]`, or `<form>` elements inside `#yf-s8`. |
| 20 | EN LTR & AR RTL | **PARTIAL** | 237/237 EN/AR dictionary key parity, 0 missing/extra keys, RTL scoped strictly to `#yf-s8` (`document.documentElement.dir === ""`). **Minor:** `'n/a'` stays English in Arabic KPI tiles (`assessments`, empty `overview`), and Western digits are used in Arabic mode (disclosed). |
| 21 | 390px mobile & 1280/1440px desktop overflow | **PASS** | **0 overflow issues** across all 66 combinations (3 viewports × 2 languages × 11 views). All `.s8tab`, `select`, `input`, `button.s8b`, `button.s8kt` >= 44px; **exception:** `<summary>` (`How this is calculated`) is 17px tall (`DEF-WPC-10`). |
| 22 | Native dialogs & runtime errors | **PASS** | `nativeDialogs: 0`, `pageErrors: []`. (4 `net::ERR_FAILED` console errors were exclusively the baseline external URLs aborted by offline routing: `unpkg.com/@supabase/supabase-js@2`, `yptrms-default-rtdb.firebaseio.com/yptrms_state.json` ×2, `openrouter.ai/api/v1/models` — not introduced by S8.) |
| 23 | Contract alignment (`s8-reporting.contract.ts`) | **PARTIAL** | All 11 domain IDs match, but significant structural/semantic divergences exist (Section 6). |
| 24 | Independent review of Claude's 25 S8 tests | **PARTIAL** | Suite runs and passes **25/25** in our environment, but multiple tests are incomplete or tautological (Section 5). |

---

## 4. Confirmed Defects (Reproduced Empirically)

### High Severity

- **`DEF-WPC-01` — Rejected or unverified future-dated `trainingRecords` mask expired credentials as `COMPLIANT`**
  - **Location:** `source/src_v3/yf-s8.js` L69–73 (`itemsOf`).
  - **Root cause:** Candidate replacement compares `rec.exp > cur.exp` without checking `evState(t)`.
  - **Repro & Evidence:** Crew `c_rej` has expired legacy `SEP` (`2025-01-01`) + `trainingRecord` `SEP` (`2028-01-01`) linked to `evidence` with `status: 'REJECTED'`. Crew `c_rec` has the same with no evidence (`RECORDED`). As of `2027-01-10`, **both** returned:
    ```json
    {"id":"c_rej","state":"COMPLIANT","expired":0,"valid":1}
    {"id":"c_rec","state":"COMPLIANT","expired":0,"valid":1}
    ```
    Only `trainingRecord` rows with `REJECTED` evidence should definitely NOT supersede a valid/expired record as `COMPLIANT` (and Yemenia should confirm whether unverified `RECORDED` / `EVIDENCE_PENDING` renewals count as compliant or pending).
  - **Also observed (`EDGE-E12`):** When two `trainingRecords` share the exact same expiry date (`2027-06-01`), winner selection is insertion-order dependent.

- **`DEF-WPC-02` — Filter controls (`fleet`, `group`, `q`) do not apply consistently across domains (violates D-12)**
  - **Location:** `source/src_v3/yf-s8.js` L82–111, L132–168.
  - **Root cause:** `inScope` filters `crew`, `expirations`, `evidence_gaps`, and `assessments` (`resScope`), but `tasksRaw`, `sessionsRaw`, `fssReqs`, `instructors`, `resources`, `departments` task counts, and `overview` KPIs (`k_open_tasks`, `k_overdue`, `k_sessions14`, `k_overcap`) read unfiltered arrays.
  - **Repro & Evidence:** With `c1` (`A320`) owning an open overdue task, FSS request, assessment result, and bad-date result, and `c2` (`B737`) owning none, filtering `fleet: 'B737'` returned:
    ```json
    {"ov_active_crew":1,"ov_open_tasks":1,"ov_overdue":1,"ov_sessions14":1,"ov_overcap":1,
     "tk_total":1,"sess_total":1,"res_fssreq":1,"fss_crew_name":"Crew c1",
     "ass_results":0,"ass_badres":1,"dept_open":1}
    ```
    Notice `overview` mixes `Active crew: 1` (filtered) with `Open tasks: 1` / `Overdue: 1` (unfiltered from `c1`). Either filter linked operational records consistently or clearly disclose in the UI which metrics are global vs crew-scoped.

### Medium Severity

- **`DEF-WPC-03` — Overnight and cross-midnight double-booking conflicts are silently ignored**
  - **Location:** `source/src_v3/yf-s8.js` L97 (`overlap`).
  - **Root cause:** `overlap` enforces `x.b > x.a && y.b > y.a` and `x.s.date === y.s.date`.
  - **Repro & Evidence:** Room `SIM-1` / instructor `I1` booked for:
    - `2027-01-12 22:00–02:00` AND `2027-01-12 23:00–01:00` (same-date overnight overlap)
    - `2027-01-13 01:00–03:00` (cross-midnight overlap with first session)
    - `2027-01-15 08:00–12:00` AND `2027-01-15 10:00–14:00` (daytime control)
    Actual result: `dblRoom: 1, dblInstr: 1` (expected `3`, or `2` minimum for same-date overlaps). Only the daytime control was detected.

- **`DEF-WPC-04` — `dq.deleted` undercounts soft-deleted `trainingRecords`, `evidence`, `rules`, and `programmes` via `YS8.snapshot()`**
  - **Location:** `source/src_v3/yf-s8.js` L50, L56–58.
  - **Root cause:** `snapshot()` calls `YData.live()` on those four collections, stripping `deletedAt` entries before `compute()` counts them in `cnt()`.
  - **Repro & Evidence:** Adding 1 soft-deleted record to each of `trainingRecords`, `evidence`, `rules`, `programmes`, and `crew` in `Store` increased `dq.deleted` by **1** (expected **5**). `snapLens` confirmed `trHasDel: false, evHasDel: false, ruHasDel: false, prHasDel: false, crHasDel: true`.

- **`DEF-WPC-05` — `badRes` / `k_badres` ignores active & filtered crew scope; malformed `validUntil` silently dropped**
  - **Location:** `source/src_v3/yf-s8.js` L114–115, L160.
  - **Repro & Evidence:** Inactive `A320` crew `c1` had an invalid-date result (`'NOT-A-DATE'`); active `B737` crew `c2` had a valid-date result with `validUntil: '2027-02-29'`. Filtering `fleet: 'B737'` produced `k_badres: 1`, `dq_badDate: 1`, and `resValidUntil: ""` (malformed `validUntil` neither flagged nor counted).

- **`DEF-WPC-06` — Assessments lacking `testCode`/`code` collide in the `latest` table**
  - **Location:** `source/src_v3/yf-s8.js` L116.
  - **Root cause:** Deduplication key is `crewId + '|' + nk(r.testCode || r.code)` with no fallback to `testName`.
  - **Repro & Evidence:** Crew `c1` with `CRM Check` (`Pass`, `2027-01-02`) and `LPC Check` (`Fail`, `2027-01-05`), both without `testCode`/`code`, produced **1** row (`LPC Check`), silently dropping `CRM Check`.

### Low Severity

- **`DEF-WPC-07` — `taskCrew` ignores `subject_ref.kind`, causing false crew links on ID collisions** (`yf-s8.js` L85). A `DEPARTMENT` task with `subject_ref: { kind: 'DEPARTMENT', id: 'D1' }` linked to crew `D1` (`"Capt Collide"`).
- **`DEF-WPC-08` — `rooms` table marks `capacity: 0` / blank rooms as `OK` instead of `NOCAP`; session `NOCAP` masks `BADTIME`** (`yf-s8.js` L143, L153). Verified: `ZeroRoom` (`capacity: 0`) and `BlankRoom` both flagged `OK`; session with `start: '99:00'` in `ZeroRoom` flagged `NOCAP` instead of `BADTIME`.
- **`DEF-WPC-09` — Case-sensitive department grouping creates duplicate rows** (`yf-s8.js` L88, L167). Department list `'Training'` + task `assignedTo: 'training'` rendered 2 separate rows, both reporting `contacts: 1` and `inList: 'YES'`.
- **`DEF-WPC-10` — Minor CSV, i18n, touch-target, dropdown, and legacy-item gaps:**
  - `escapeCsvCell('|calc')` returns `|calc` unprefixed (whereas `=`, `+`, `-`, `@`, `\t`, `\r`, `\n`, leading spaces/BOM/ZWSP, and full-width symbols are properly prefixed with `'`). Also `EXPIRED_RESULT` CSV exports the raw date `'2026-06-01'` with no expired label.
  - Empty-denominator KPI value `'n/a'` is not localized in Arabic mode (`I18N-1` found `latinUi.assessments.vals: ["n/a"]`).
  - `<summary>` disclosure (`How this is calculated`) measures `17px` height (< 44px touch target).
  - `fleets()` / `groups()` dropdowns do not require `isActive(c)`: a fleet belonging solely to inactive crew (`B777-INACT`) appeared in `#s8Fl`.
  - `evidence_gaps.legacy` and `k_unverified` inspect `crew.creds` only (L122); legacy `crew.courseRecs` without a matching `trainingRecord` are omitted (verified `EDGE-E11`: `k_legacy: 1` with `["SEP"]`, omitting `CRM`).
  - `dom.resources.kpis` shows `k_rooms` matching `rooms.length`, and `rooms` table `c_flag` does not surface `NOCAP`.
  - `#s8Ctl` DOM is recreated on every `change` event (works for real users clicking controls, verified via `DOM-FILTER-REQ`: `14 → A320:7 → Cabin:6 → reset:14`, though keyboard focus on `<select>`/`<input type="date">` can reset).
  - `yf-s8.js` contains no internal `isAdmin()` check (inherits host tab gating; safe while strictly read-only, noted for awareness).

---

## 5. Independent Review of Claude's 25 S8 Tests (`releases/wpc/tests/s8_suite.js`)

**Execution Result (our environment):** `25 pass, 0 fail` (exact command: `PLAYWRIGHT_BROWSERS_PATH=/tmp/pw-browsers YF_TEST_PW='Yemenia@2026' YF_TEST_NEWPW='TestPass#2027' BUILD=/tmp/wpc-repo/releases/wpc/yforms_r1_c3_s8.html node /tmp/wpc-out/tests/s8_suite.cjs`).

**Test-suite quality & coverage gaps:**
1. **`S8-9` is a tautology (L71):** Changes `#s8Gr` to `'Cabin'` and then evaluates `YS8.compute(sn, {asOf:'2027-01-10', group:'Cabin'}).counts.crew === 0 + YS8.compute(sn, {asOf:..., group:'Cabin'}).counts.crew` — it **never checks the rendered DOM**. It would pass even if the `#s8Gr` listener were deleted.
2. **`D-3` bypasses `YS8.snapshot()` (L30):** Passes soft-deleted items directly to `YS8.compute(sn)`, hiding `DEF-WPC-04` (`YData.live()` pre-stripping in `snapshot()`).
3. **`D-12` omits operational KPIs (L58–59):** Actually constructs a task linked to the filtered-OUT `A320` crew member `c1`, then only asserts `k_active_crew === 1`, `crew.length === 1`, `ov_fleet.length === 1` — missing `DEF-WPC-02`.
4. **`D-10` is weak (L54):** Only asserts `k_overcap === 1` without checking `avgFill` or verifying it is unclamped.
5. **`D-13` is static regex only (L61):** Checks source text for `/elp|\.test\(nk\(|includes\(nk\(.*name/` with no runtime classification test.
6. **`D-14` is static only (L62):** Does not test shifting `asOf` dynamically to confirm bucket transitions.
7. **`D-5` / `D-5b` gaps (L36, L40):** `D-5` tests only 2 formula vectors (`=HYPERLINK`, ` \t+1`) in EN only; `D-5b` asserts the internal array length (`150`) instead of triggering a real browser CSV download.
8. **`S8-6` XSS scope narrow (L65):** Tests only crew name, staffId, and cred name — omits tasks, sessions, courses, rooms, departments, tests, testResults, fss, fssReqs, and Arabic mode.
9. **No explicit login-success assertion (L6–7):** Assumes login succeeded after `waitForTimeout(3500)`.
10. **Missing scenarios:** No overnight/cross-midnight double-booking test (`DEF-WPC-03`), no `REJECTED`/`RECORDED` renewal test (`DEF-WPC-01`), no `badRes` scope / malformed `validUntil` test (`DEF-WPC-05`), no missing `testCode` collision test (`DEF-WPC-06`), no `subject_ref.kind` collision test (`DEF-WPC-07`), no desktop `1280px`/`1440px` overflow test, no case-insensitive department test (`DEF-WPC-09`), no empty-snapshot `{}` UI test, and no Arabic untranslated-string check outside `<th>`.
11. **Retired `CO-3`..`CO-8` in `consolidated_suite.js`:** Confirmed `consolidated_suite.js` intentionally retains `CO-1`, `CO-2`, `CO-9` only, noting the old checks targeted the replaced Gemini scaffold.

---

## 6. Discrepancies vs Governing S8 Contract (`src/contracts/s8-reporting.contract.ts`)

`yf-s8.js` intentionally adopts the 11 domain IDs from the contract as a lean single-file vanilla JS module rather than the TypeScript scaffold. Key divergences to document for alignment:
- **Qualification statuses:** Contract defines `ELIGIBLE`, `EXPIRING_SOON`, `EXPIRED`, `AWAITING_EVIDENCE`, `INELIGIBLE`; `yf-s8.js` uses `COMPLIANT`, `EXPIRING`, `EXPIRED`, `DATA_GAP`, `NO_RECORDS`.
- **Expiry buckets:** Contract defines `D1_30`, `D31_60`, `D61_90`, `VALID_90_PLUS`; `yf-s8.js` uses `EXPIRING_30`, `EXPIRING_60`, `EXPIRING_90`, `VALID`.
- **Missing contract concepts/entities:** `S8DataOrigin`, `S8CollectionAvailability`, `S8DateFilterScope` (`dateFrom`/`dateTo`), `S8TaskScopeType`, `S8ClassRecord` (classes & per-class attendance), `S8SessionRescheduleEntry`, `S8VenueRecord`, `S8AssignmentRecord`, `S8QualStateRecord`, `S8MetricDependencyNotice`, and localized record fields (`nameAr`/`titleAr`).
- **Evidence gap types:** Contract distinguishes `UNVERIFIED_EVIDENCE`, `REJECTED_EVIDENCE`, `MISSING_EVIDENCE`, `PENDING_APPROVAL`, `ORPHAN_REFERENCE`; `yf-s8.js` uses `RECORDED`, `EVIDENCE_PENDING`, `REJECTED`, `VERIFIED`, `LEGACY`.
- **Task department/fleet/class/course filters:** Contract `S8FilterState` includes `dateFrom`, `dateTo`, `dateScope`, `department`, `course`, `classId`, `status`; `yf-s8.js` implements `asOf`, `fleet`, `group`, `q` only.
- **Note:** Contract status itself is `draft-unverified`; these differences are architectural scope items for Yemenia/ChatGPT alignment rather than regressions over R1-C1.

---

## 7. Disclosed Limitations vs Real-Device / Integration Gaps

These items are **already disclosed** in `GEMINI_TEST_HANDOFF.md` / UI notes or reflect environment boundaries (not counted as hidden defects):
- No real iPhone/iPad Safari, Android, screen-reader, or print testing.
- No live Firebase / cloud sync testing (offline route aborted 4 baseline startup requests).
- No large-dataset performance testing (note minor O(N×M) `crew.some` inside `resScope` at L115).
- Arabic wording has not been reviewed by a native Yemenia aviation reviewer; Western digits are used in Arabic mode.
- Attendance is not captured in the application (sessions report planned trainees only, clearly disclosed in UI).
- No instructor-hour or room-utilisation policy thresholds exist in the plan.
- Tables are read-only with KPI-to-tab drill-down only.
- DEF-015 `superseded_by` correction semantics apply to `trainingRecords` only.
- Demo dataset contains 0 records in `tests`, `testResults`, `rules`, `programmes`, `evidence`, and `trainingRecords` (so those views were verified on both empty demo data and injected synthetic data).

---

## 8. Product Decisions Requiring Yemenia Approval

1. **Expiry warning windows:** Confirm whether 30 / 60 / 90 days are the approved operational thresholds.
2. **Compliance-rate definition:** Confirm whether `EXPIRING` items count as compliant in `k_compliant` (currently `(COMPLIANT + EXPIRING) / activeCrew`), and whether `RECORDED` / `EVIDENCE_PENDING` renewals count as compliant or pending (`DEF-WPC-01`).
3. **Filter scope semantics (`DEF-WPC-02`):** Confirm whether selecting `fleet`/`group`/`search` should filter tasks, sessions, FSS requests, instructors, and resources (and how fleetless/department tasks should behave).
4. **Programme eligibility & holders:** Confirm whether `elig` should filter by fleet/group in addition to `co.roles`, and whether `holders` should include valid `trainingRecords` and exclude expired `courseRecs` (currently `EDGE-E13` confirms expired `courseRecs` are counted and `trainingRecords` ignored).
5. **Assessment pass rate:** Confirm whether pass rate should count all attempts (current) or latest attempt per crew/assessment.
6. **Instructor-hour & room-utilisation thresholds:** Define limits if `Overloaded`/`High` classifications are required.
7. **Legacy `courseRecs` in `evidence_gaps`:** Confirm whether `crew.courseRecs` lacking `trainingRecords` should appear in `evidence_gaps.legacy` alongside `crew.creds`.
8. **Arabic numerals & terminology sign-off:** Review Arabic UI strings and confirm Western vs Arabic-Indic digit preference.

---

## 9. Artifacts & Reproduction Evidence

- **Candidate (unmodified):** `/tmp/wpc-repo/releases/wpc/yforms_r1_c3_s8.html` (`cf79c06da2308f6650f12ff493a8c3665eada73b53a41e8a1ac5b6e72ca12700`).
- **Claude's suite re-run:** `/tmp/wpc-out/tests/s8_suite.cjs` — `TOTAL 25 pass 0 fail`.
- **Independent verification suite:** `/tmp/wpc_independent_audit.cjs` & `/tmp/wpc_followup.cjs`.
- **Raw JSON results:** `/tmp/wpc-out/independent_audit_results.json`.
- **Note on prior WP-B work:** WP-B (`R1-C2`, `34ac5cd8…`) testing was not repeated per scope boundaries; open WP-B findings (`DEF-WPB-AUTH-01`, `DEF-013`) remain tracked separately.
