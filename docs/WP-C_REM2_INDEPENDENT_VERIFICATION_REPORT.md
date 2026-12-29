# Y-FORMS — WP-C REM2 Independent Verification Report

**Prepared by:** Gemini (Independent QA & Verification)  
**Date:** 29 December 2026  
**Authority Notice:** ChatGPT retains final acceptance authority. `releases/wpc-rem2/yforms_wpc_rem2.html`, the repository branch, and all baseline/source files were preserved untouched. WP-B (`R1-C2`) remains absent (`YSyncReview` occurrences: `0`).

---

## 1. Candidate Identity & Artifact Integrity

| Item | Expected | Independently Verified | Status |
|---|---|---|---|
| Repository | `mohammedhageb58-arch/Y-FORMS-PARALLEL-DEVELOPMENT` | Cloned read-only to `/tmp/wpc-repo` | PASS |
| Branch | `claude/wpc-s8-rem2` | Checked out `361376c6e8918428d6e2ed37136f394625094c9e` | PASS |
| Commit SHA | `361376c6e8918428d6e2ed37136f394625094c9e` | `361376c6e8918428d6e2ed37136f394625094c9e` (parent: REM1 `06d00af6…`) | PASS |
| Target File | `releases/wpc-rem2/yforms_wpc_rem2.html` | `releases/wpc-rem2/yforms_wpc_rem2.html` | PASS |
| File Size | Not pre-specified | **1,466,512 bytes** | PASS |
| SHA-256 | `dba1ff9e906d2fd26310028603ffa5f5f77e3c4ec1fe1ad6d7869ecb004848f4` | `dba1ff9e906d2fd26310028603ffa5f5f77e3c4ec1fe1ad6d7869ecb004848f4` (verified before & after all runs) | PASS |
| Diff Scope vs REM1 (`06d00af6…`) | Targeted S8 remediation | Only `source/src_v3/yf-s8.js` (228 lines, 61,190 B) changed; `build_s2.py` byte-identical; all 10 HTML diff hunks strictly inside `L10485–L10703` (`<script id="yf-s8-js">`) | PASS |
| WP-B (`R1-C2`) Absent? | Yes | Confirmed (`YSyncReview` occurrences = `0`) | PASS |

---

## 2. Final Recommendation & Acceptance Decision

**Recommendation: `CONDITIONAL PASS`** *(ChatGPT retains final acceptance authority; do NOT trigger REM3 or expand WP-C scope here).*

**Explicit Acceptance Decision (Baseline vs Mandatory Corrections):**
- **Can REM2 be accepted as the WP-C S8 implementation baseline with explicitly documented limitations?** **Yes, conditionally** — provided the owner / Yemenia explicitly acknowledges and accepts the documented limitations and requirements ambiguities below, **OR** treats resolving `REQ-AMB-01` (`7/7` seeded headcount-only sessions hidden under fleet/group filters) and `REM2-IMP-01` (`k_depts` unfiltered KPI vs filtered `dept` table) as mandatory before operational sign-off.
- **Technical justification:** All targeted REM2 defects (`DEF-WPC-07`, `DEF-WPC-08`, `DEF-WPC-09`, all 6 `DEF-WPC-10` sub-issues, `DEF-WPC-11`, and the remaining `DEF-WPC-02` items) are genuinely fixed. Independent execution reproduced **67 / 67 PASS** on `tests/s8_suite.js`, **28 / 28 mutations killed** (including `WPC-09d` killing `[18/28] WPC-09 master first-wins`), **275 / 275** executable regression passes with **0 runtime failures**, **0** XSS injections across 11 entities (EN/AR), **0** native dialogs, **0** viewport overflow or sub-44px touch targets across 66 layout combos, and intact read-only `localStorage`.
- **Why acceptance is CONDITIONAL rather than unconditional `PASS`:**
  1. **Unresolved requirements ambiguity (`REQ-AMB-01`):** REM2 filters sessions strictly by `traineeIds`, which hides **7 of 7 (100%)** of the baseline seeded demo sessions when `fleet` or `group` is selected because all 7 seeded sessions are headcount-only (`traineeIds: []`, numeric `trainees` only, `fleet: null`, `group: null`).
  2. **KPI/table mismatch & unconfirmed scoping (`REQ-AMB-02` / `REM2-IMP-01`):** Filtering `departments.dept` under `crewFilter` leaves `departments.k_depts` (`L175`) unfiltered (`2` KPI vs `0`–`2` filtered rows), and hides master departments that hold contacts whenever filtered crew have zero tasks.
  3. **Three minor implementation edge cases (`REM2-IMP-02`..`04`), carried-over Yemenia policies (`REQ-AMB-04`), and external test dependencies (`48` blocked `s2_suite` tests + `3` archived-source static assertions)** cannot be resolved solely from this branch.

---

## 3. Independently Reproduced vs Claude-Reported Test Results

All independent runtime tests executed in headless Chromium (`HeadlessChrome/155.0.8059.12` via `/ms-playwright/chromium_headless_shell-1247/chrome-headless-shell-linux64/chrome-headless-shell`, preload shim `/tmp/pw_shim.js`) with external network requests aborted and admin login (`82900`) explicitly verified (`isAdmin() === true`).

### 3.1 REM2 Before/After Reproduction (`tests/wpc_rem2_repro.js`)
Executed independently against REM1 (`06d00af6…`) and REM2 (`361376c6…`); every comparison item flipped cleanly and matched `evidence/rem2_repro_*.json` verbatim:

| Case | Independently Observed on REM1 (`06d00af6…`) | Independently Observed on REM2 (`361376c6…`) | Matches Claude Evidence? |
|---|---|---|---|
| `07` DEPARTMENT task `id:'D1'` vs crew `'D1'` | `crewNameShownOnDeptTask: "Dee One"` | `crewNameShownOnDeptTask: ""` | EXACT MATCH |
| `08` capacity `0`/blank & `start: '99:00'` | Sessions `C1..C4:NOCAP`; Rooms `Zero:OK Blank:OK` | Sessions `C1:NOCAP C2:NOCAP C3:BADTIME C4:BADTIME`; Rooms `Zero:NOCAP Blank:NOCAP` | EXACT MATCH |
| `09` `Training` / `training` / `" training "` | `dept`: 2 rows (`open=1`); `tk_dept`: 2 rows (`open=1`) | `dept`: `"Training open=2 contacts=2"`; `tk_dept`: `"Training open=2"` | EXACT MATCH |
| `10.1` CSV leading pipe `\|cmd` | `\|cmd` | `'\|cmd` | EXACT MATCH |
| `10.6` `crew.courseRecs` in `evidence_gaps.legacy` | `legacyRows: 0` | `legacyRows: 1` | EXACT MATCH |
| `11` `UNVERIFIED` class | `(clsOf not exported; green in REM1 DOM)` | `"warn"` (`rgb(255, 241, 214)` amber in EN/AR) | EXACT MATCH |
| `02` `fleet=B737` (sess/instr/rooms/ov/depts/unlinked) | `2 / 2 / RA:1,RB:1 / 2,1 / Ops:1,Cabin Ops:1 / 2` | `1 / 1 / RA:0,RB:1 / 1,0 / Cabin Ops:1 / 1` | EXACT MATCH |

### 3.2 S8 Suite (`tests/s8_suite.js` — 67 Tests) & Mutation Suite (`tests/mutation_check.py` — 28 Mutations)

| Check | Claude Reported | Independently Reproduced | Evidence & Audit Notes |
|---|---|---|---|
| `tests/s8_suite.js` | **67 / 67 PASS** | **67 / 67 PASS** | Direct run against `releases/wpc-rem2/yforms_wpc_rem2.html` (`s8_results.json` confirms exact target `BUILD`, `0` uncaught errors). All 29 new/updated checks (`07a–e`, `08a–e`, `09a–d`, `10a–f`, `11a–b`, `02a–g`) genuinely test the implemented fixes alongside the 38 REM1 tests. |
| `tests/mutation_check.py` (28 mutations) | **28 / 28 killed (`SURVIVED: []`)** | **28 / 28 killed (`SURVIVED: []`)** | Executed directly against isolated copies of `yforms_wpc_rem2.html`. All 28 killed-test arrays matched `evidence/mutation_results.json` 1-to-1. |
| Mutation `[18/28] WPC-09 master first-wins` | Killed by `['WPC-09d']` | Killed by **`['WPC-09d']`** | Confirmed: mutating `dNames` so lowercase task spelling overrides master list fails `WPC-09d` alone while `WPC-09a/c` still pass, proving `WPC-09d` closes the previously surviving mutation. |

*Mutation coverage boundary:* As disclosed in `REM2_HANDOFF.md`, the defensive `'n/a'` branch inside `cell()`/`plain()` (`L184–185`) has no mutation test because no current table cell emits literal `'n/a'` (only KPI tiles emit `'n/a'`, tested via mutation `[22/28] WPC-10.3b KPI n/a` -> `WPC-10c`).

### 3.3 Wider 326-Test Regression Reconciliation

Sibling `src_v3/*` files from parent commit `06d00af6…` were copied alongside `source/src_v3/yf-s8.js` (with `src/` and `src_v2/` symlinked to `src_v3/`), and `qa/s4/production/yforms_crew_ui_build.html` was linked for `remediation_suite` R-002c.

| Suite | Claude Claimed (`/home/claude/wpc`) | Independently Observed (Committed Repo Only) | Cause of Divergence |
|---|---|---|---|
| `s8_suite` | 67 / 67 | **67 / 67 PASS** | Direct run on `yforms_wpc_rem2.html` |
| `s3_suite` | 47 / 47 | **47 / 47 PASS** | Direct run |
| `crew_ui2_suite` | 36 / 36 | **36 / 36 PASS** | Direct run |
| `remediation_suite` | 20 / 20 | **20 / 20 PASS** | Protected candidate `5182342935…` from `qa/s4/production/` |
| `ds_suite` | 15 / 15 | **15 / 15 PASS** | Direct run against `src_v3/` |
| `sync_suite` | 9 / 9 | **9 / 9 PASS** | Headless with mocked Firebase endpoint (not live cloud) |
| `wpa_suite` | 4 / 4 | **4 / 4 PASS** | Direct run with `yds_auto.js` |
| `consolidated_suite` | 3 / 3 | **3 / 3 PASS** | Direct run |
| `s4_suite` | 30 / 30 | **29 / 30 PASS** · `S4-ST-1` static mismatch | 29/29 runtime tests PASS; `S4-ST-1` static regex expects earlier archived `src/yf-s4-tasks.js` |
| `crew_suite` | 24 / 24 | **23 / 24 PASS** · `CR-ST-2` static mismatch | 23/23 runtime tests PASS; `CR-ST-2` flags `S().update('crew'` in newer `src_v3/yf-s4-crew.js` |
| `crew_ui2_new_suite` | 23 / 23 | **22 / 23 PASS** · `UB-1` static mismatch | 22/22 runtime tests (incl. `UB-2`) PASS; `UB-1` hash (`a75536f4…` vs `2405dfde…`) expects archived `src/` |
| `s2_suite` | 48 / 48 | **48 BLOCKED** (`ENOENT`) | External `base/Y-FORMS_v1.0.0.0.html` not committed in repo (disclosed in `REM2_HANDOFF.md`) |
| **Totals** | **326 / 326** *(Claude-reported)* | **275 PASS · 0 runtime failures · 3 static-source mismatches · 48 blocked** | Reported separately; `326/326` cannot be confirmed from committed repo artifacts alone |

---

## 4. Functional Verification & Independently Reproduced Edge Cases

### 4.1 Core Targeted Fixes Verified
- **WPC-07 (`subject_ref.kind` & identity diagnostics):** `DEPARTMENT` task with `subject_ref.id: 'D1'` no longer links to crew `'D1'`. Diagnostics (`crewInvalid`, `crewDupId`, `crewNoSid`, `crewDupSid`, `orphan`) report anomalies without dropping crew records (`ID-EDGE`, `WPC-07a–e`).
- **WPC-08 (room capacity & precedence):** `" 20 "` parses to `20`; `0`, `""`, `" "`, `-5`, `12.5`, `"ten"`, and conflicting duplicates (`DiffDup` `10` vs `diffdup` `20`, `dq.roomConflict: 1`) invalidate capacity to `NOCAP` in both `sessions_attendance.sess` and `resources.rooms`; precedence `BADTIME > BADCOUNT > OVERCAP > NOCAP > OK` verified; `09:00–09:00` triggers `BADTIME`.
- **WPC-09 (department & contact normalization):** `'Training'` / `'training'` / `' training '` merge cleanly with master-first-wins spelling across `departments`, `contacts`, and `tasks_bottlenecks`.
- **WPC-10 (1–6):** Pipe CSV prefixing (`'|cmd`, `'  |x`, `'\u200B|x`), `EXPIRED_RESULT` localized CSV text, localized `'غير متاح'` KPI (`assessments` Arabic DOM verified), `<summary>` height `>= 44px` (`0` violations), active-only `fleets()`/`groups()`, and `crew.courseRecs` inclusion in `evidence_gaps.legacy` all pass.
- **WPC-11 & Security/Layout/Parity:** `clsOf()` uses explicit `Set`s (`38/38` statuses verified; `UNVERIFIED` renders amber `s8p warn` in EN/AR); `0` XSS across 11 entities; `252/252` EN/AR parity; strict `#yf-s8` RTL scoping; `0` overflow/touch violations (`390`/`1280`/`1440`px EN/AR); `0` native dialogs; `0` uncaught errors; `localStorage` unchanged.

### 4.2 Detailed Reproductions of the Four Outstanding Edge Cases (`wpc_rem2_func_repro.cjs`)

#### Case A1 — 7/7 Seeded Demo Sessions Disappearing Under Crew / Fleet / Group Filtering
- **Reproduction Steps:**
  1. Launch `releases/wpc-rem2/yforms_wpc_rem2.html` cleanly in Chromium (`localStorage` fresh), log in as `82900`, open **Reports** (`#yf-s8`).
  2. Inspect the seeded `sessions` snapshot (`YS8.snapshot().sessions`) and open `sessions_attendance` unfiltered.
  3. Select `#s8Fl = "A320"` in the UI (and separately `#s8Gr = "Flight"`).
- **Expected Behaviour (if fleet/group filters apply to seeded operational sessions):** At least `A320 Recurrent Ground` (and shared courses such as `CRM Module (VACBI)` / `Dangerous Goods`) remain visible or are explicitly flagged as unrostered/unscoped rather than silently vanishing entirely on first use with demo data.
- **Actual Behaviour:**
  - All 7 seeded sessions (`A320 Recurrent Ground`, `CRM Module (VACBI)`, `SEP Cabin Recurrent`, `A330 Recurrent Ground`, `Dangerous Goods`, `TRI Standardisation`, `Cabin Attestation Briefing`) have `fleet: null`, `group: null`, numeric `trainees` (`12, 6, 14, 10, 8, 5, 9`), and `traineeIds: []` (empty).
  - Selecting `fleet="A320"` drops `Sessions` **`7 → 0`**, `Upcoming sessions` **`7 → 0`**, `Planned trainees` **`64 → 0`**, `Average planned fill` **`64.1% → n/a`**, `sess` table rows **`7 → 0`** (`"No records for this report."`), and `overview.k_sessions14` **`7 → 0`**.
  - Selecting `group="Flight"` identically yields `sess` rows **`0`** and `Sessions` **`0`**.
- **Reproduced Evidence:**
  - Unfiltered DOM KPIs/table: `Sessions: 7`, `Upcoming: 7`, `Planned trainees: 64`, `Average planned fill: 64.1%`, `domTableRows: 7`.
  - `#s8Fl = "A320"` DOM: `domTableRows: 0`, `domEmptyMsg: "No records for this report."`, `overview.k_sessions14: "0"`, `dq.unlinkedSess: 7`, Overview Data Quality text: `"Sessions hidden by crew filters (no enrolled crew in the selection): 7"`.
  - `#s8Gr = "Flight"` DOM: `domTableRows: 0`, `domKpiSessions: "0"`, `dq.unlinkedSess: 7`.

#### Case A2 — Department KPI (`k_depts`) vs Displayed Department-Row Counts
- **Reproduction Steps:**
  1. **Demo snapshot:** Inspect `departments` tab unfiltered, then select `#s8Fl = "A320"`.
  2. **Synthetic snapshot (`a2_synth`):** `crew: [C1 (A320), C2 (B737)]`, `departments: [Ops, Cabin Ops]`, `contacts: [Ops Lead]`, `tasks: [1 A320 task in Ops]`, `rooms: [RoomA cap 10, rooma cap 10]`; compute with `{ fleet: 'B737' }`.
- **Expected Behaviour:** KPI tile count (`k_depts` / `k_rooms`) should match the rendered table row semantics (or label clearly that it represents master-list total vs filtered active departments/deduplicated rooms).
- **Actual Behaviour:**
  - On **demo unfiltered**, `k_depts` shows **`2`** (`departments.length`: `Crew Control`, `Flight Scheduling`) while the `dept` table renders **`5`** rows (`Crew Control`, `Flight Scheduling`, `Training Dept`, `Crew Scheduling`, `UNASSIGNED`).
  - On **demo `fleet="A320"`**, `k_depts` stays **`2`**, while `dept` table drops `Crew Control` (1 contact), `Flight Scheduling` (1 contact), and `UNASSIGNED`, leaving only **`2`** unmapped task departments (`Training Dept`, `Crew Scheduling` — both `contacts: 0`, `in_list: NO`).
  - On **synthetic `fleet="B737"`**, `k_depts` shows **`2`** while `dept` table has **`0` rows** (`k_rooms` likewise shows **`2`** while `rooms` table deduplicates to **`1` row**).
- **Reproduced Evidence:** `a2_demo_dom`: `{ k_depts: 2, unfilteredRows: 5, fleetA320_k_depts_tile: "2", deptTableCountHeader: "(2)" }`; `a2_synth`: `{ k_depts: 2, deptTableRows: 0, k_rooms: 2, roomsTableRows: 1 }`.

#### Case A3 — Blank Crew ID Matching Behaviour (plus Duplicate ID & Orphan Task Check)
- **Reproduction Steps:** Compute `YS8.compute` on synthetic snapshot `snA3`:
  - `crew`: `[{ id: '', staffId: 'S-BLANK', name: 'BlankIdCrew', status: 'Active' }, { id: 'D1', staffId: 'S-D1A', name: 'FirstD1', status: 'Active' }, { id: 'D1', staffId: 'S-D1B', name: 'SecondD1', status: 'Active' }]`
  - `trainingRecords`: `[{ id: 'tr1', crew_id: '', name: 'Medical', expiry: '2027-01-01', status: 'VALID' }]`
  - `tasks`: `[{ id: 'tk1', title: 'OrphanTask', due: '2026-04-01', status: 'Open', crewId: 'NON_EXISTENT' }]`
- **Expected Behaviour:** A `trainingRecord` with empty `crew_id: ''` should fail crew resolution cleanly and increment `dq.orphan`, rather than linking to a malformed blank-ID crew record; orphan tasks should either link to nothing or be reported consistently.
- **Actual Behaviour:**
  - `crewById` (`L61`: `new Map(crewAll.map(c => [String(c.id), c]))`) registers `"BlankIdCrew"` under key `""` and overwrites `"FirstD1"` with `"SecondD1"` under key `"D1"`.
  - Consequently, `tr1` (`crew_id: ''`) resolves `crewById.has('') === true` and attaches `'Medical'` to `"BlankIdCrew"` (`total: 1`), while **`dq.orphan` stays `0`**!
  - `OrphanTask` (`crewId: 'NON_EXISTENT'`) renders `c_crew: ""` and leaves `dq.orphan: 0` (`L66` checks `trainingRecords`, `testResults`, `fssReqs` only).
- **Reproduced Evidence:** `a3_blank_id`: `dq: { crewInvalid: 1, crewDupId: 1, crewNoSid: 0, crewDupSid: 1, orphan: 0 }`; `crewRows: [{ staff: "S-BLANK", name: "BlankIdCrew", total: 1 }, ...]`; `expItems: [{ staff: "S-BLANK", name: "BlankIdCrew", item: "Medical" }]`.

#### Case A4 — Blank Room-Name `NOCAP` Rendering (plus Conflicting Duplicate Rooms)
- **Reproduction Steps:** Compute `YS8.compute` on synthetic snapshot `snA4`:
  - `rooms`: `[{ id: 'r1', name: '  ', capacity: 10 }, { id: 'r2', name: 'DiffDup', capacity: 10 }, { id: 'r3', name: 'diffdup', capacity: 20 }]`
  - `sessions`: `[{ id: 's1', ..., room: '  ', course: 'BlankRmCourse' }, { id: 's2', ..., room: 'diffdup', course: 'DupCourse' }]`
- **Expected Behaviour:** Blank-name room records (`'  '`) should either be ignored alongside `roomCap` (`L98`) or flagged consistently rather than producing an empty-name `NOCAP` room row decoupled from `UNASSIGNED` sessions.
- **Actual Behaviour:**
  - `roomCap` (`L98`) skips `!nk(r.name)`, so `roomCap.get('')` is `undefined`; `rm` (`L117`) omits `if (!k) return;` and inserts `{ name: '  ', cap: undefined }` under key `""`.
  - Result: `resources.rooms` renders an empty-name row (`c_room: "  "`, `c_cap: ""`, `c_sessions: 0`, `c_flag: NOCAP`), while session `s1` (`room: '  '`) renders `c_room: UNASSIGNED` and `c_flag: NOCAP` (L118 skips `!k`, so `s1` is never counted on the blank room row).
  - Separately, `DiffDup`/`diffdup` sets `dq.roomConflict: 1`, clears capacity to `""` (`NOCAP`) in both `rooms` and `sess`, and `rm` displays `"diffdup"` (last-wins spelling, unlike `departments` master-first-wins).
- **Reproduced Evidence:** `a4_blank_room`: `dq.roomConflict: 1`, `k_rooms: 3`, `roomsRows: [{ c_room: "  ", c_cap: "", c_sessions: 0, c_flag: { st: "NOCAP" } }, { c_room: "diffdup", c_cap: "", c_sessions: 1, c_flag: { st: "NOCAP" } }]`, `sessRows[0]: { course: "BlankRmCourse", room: { st: "UNASSIGNED" }, flag: { st: "NOCAP" } }`.

---

## 5. Requirements Reconciliation (`s8-reporting.contract.ts` & Baseline Demo Seeding)

### 5.1 What `src/contracts/s8-reporting.contract.ts` and Baseline Session Code Specify
1. **Baseline demo data generation (`yforms_wpc_rem2.html` `L892–903`):**
   - `S` defines 7 demo sessions as `[dayOffset, start, end, room, course, instructor, trainees]` and maps them at `L903` to `{ id, date, start, end, room, course, instructor, trainees }`. None carry `traineeIds`, `fleet`, or `group`/`category`.
2. **Stage 2A manual session creation (`yforms_wpc_rem2.html` `L2061, L2190, L2218, L2263`):**
   - Planner explicitly stores `{ ..., trainees: c.traineeIds.length || c.trainees, traineeIds: c.traineeIds, kind, flight: c.kind === 'Flight' ? c.flight : undefined }`. Headcount-only `'Class'`/`'Sim'` sessions (`traineeIds: []` and numeric `trainees > 0`, entered via `#fH`) are first-class baseline records and carry **no** top-level `s.fleet` or `s.category` field (`L3368` specifically handles `!(s.traineeIds||[]).length && s.trainees > 0`).
3. **`src/contracts/s8-reporting.contract.ts` & canonical `src/modules/s8-reporting/engine.ts`:**
   - The contract (`L4`: `"Compatibility Status: draft-unverified"`) defines `S8SessionRecord` (`L179–205`) with optional `fleet?: string`, `category?: 'Flight' | 'Cabin' | 'Ground' | string`, `classId?: string`, `trainees?: number | null`, and `traineeIds?: readonly string[]`, and defines `S8SessionAttendanceRow.rosterStatus: 'NAMED_ROSTER' | 'HEADCOUNT_ONLY' | 'MISSING'` (`L495`).
   - Canonical `engine.ts` (`L1441–1455`) filters sessions by `sesFleet = s.fleet || cls?.fleet || ''` and `sesCat = s.category || cls?.category || ''` (NOT by `traineeIds`), keeping `HEADCOUNT_ONLY` sessions when `sesFleet`/`sesCat` match (and keeping untagged `sesCat === ''` sessions under `group`/`category` filter!).

### 5.2 Are Headcount-Only Sessions Supposed to Remain Visible Under `fleet` / `group` Filters?
- **Objective answer: Cannot be settled unilaterally from the contract — this is an unresolved requirements ambiguity requiring owner / Yemenia approval.**
- Neither `s8-reporting.contract.ts` nor Stage 2A defines a rule requiring `HEADCOUNT_ONLY` sessions to vanish when `fleet`/`group` is chosen, yet baseline Stage 2A `Class`/`Sim` sessions also lack `s.fleet`/`s.category` fields on the raw `sessions` object unless linked via `traineeIds`, `classId`, or course defaults (`L909`).
- Therefore, **three distinct policy options exist — none should be invented by engineering:**
  1. **Option A (REM2 current behaviour):** Strictly hide sessions without matching `traineeIds` (`dq_unlinkedsess` counts hidden sessions, including 7/7 demo sessions and all Stage 2A headcount-only sessions).
  2. **Option B (Metadata/course inference + headcount visibility):** Match headcount-only sessions via `s.fleet` / `s.category` / course applicability (`YRank.courseDefaults` or `courses`), or keep them visible in an explicitly labelled `"Unrostered / General"` section.
  3. **Option C (Populate demo `traineeIds` + add `fleet`/`group` to Stage 2A):** Update demo seeding/planner schema if Yemenia treats named rosters as mandatory for fleet/group reporting.

### 5.3 Full List of Decisions Requiring Owner / Yemenia Approval
1. **Headcount-only sessions under `fleet`/`group`/`q` filters (`REQ-AMB-01`):** Choose Option A, B, or C above.
2. **`departments` table & `c_contacts` scoping under crew filter (`REQ-AMB-02`):** Confirm hiding zero-task departments (and align `k_depts` KPI accordingly) vs showing all master departments with `0` filtered task counts and preserved contacts.
3. **Crew identity discrepancy handling (`REQ-AMB-03`):** Confirm diagnostic-only reporting (`crewInvalid`, `crewDupId`, `crewNoSid`, `crewDupSid`, `orphan`) vs excluding/blocking malformed records.
4. **Carried-over REM1 business policies (`REQ-AMB-04`):**
   - `DEF-WPC-01` verified-evidence-only renewal (`EVIDENCE_PENDING`/`RECORDED` as `DATA_GAP` vs transitional status; grandfathering legacy `crew.creds`/`courseRecs`; `REJECTED` escalation).
   - 30/60/90-day expiry buckets and whether `EXPIRING` counts in `complianceRatePct`.
   - Planned trainees ≠ actual attendance (`n_noattend`); absence of instructor/room workload thresholds; Western vs Arabic-Indic numerals in Arabic; native Arabic terminology review.

---

## 6. Classification Matrix: Defects vs Ambiguities vs Baseline vs Blocked Tests

| Category | ID | Item & Evidence | Severity / Impact |
|---|---|---|---|
| **1. Confirmed Implementation Defects** | `REM2-IMP-01` | `departments.k_depts` (`L175`) and `resources.k_rooms` (`L161`) report unfiltered/raw collection lengths (`depts.length`, `rooms.length`) even when `dept`/`rooms` tables are filtered (`fleet=B737` -> `k_depts: 2` vs `0` rows) or deduplicated (`k_rooms: 2` vs `1` row). | Minor / Low |
| **1. Confirmed Implementation Defects** | `REM2-IMP-02` | `crewById` (`L61`) keys blank ID (`""`), allowing orphan `trainingRecords` with `crew_id: ''` to match `"BlankIdCrew"` (`dq.orphan: 0`); duplicate-ID crew overwrite in map; `dq.orphan` (`L66`) ignores `tasks`. | Minor / Low |
| **1. Confirmed Implementation Defects** | `REM2-IMP-03` | `rm` (`L117`) omits `if (!k) return;` guard present in `roomCap` (`L98`), emitting a blank-name `NOCAP` room row decoupled from `UNASSIGNED` sessions (`c_sessions: 0`); duplicate room names use last-wins spelling (`diffdup`) unlike `departments`. | Minor / Low |
| **1. Confirmed Implementation Defects** | `REM2-IMP-04` | Same course in `crew.creds` + `crew.courseRecs` emits 2 legacy gap rows (`L131`); superseded assessment `validUntil` skips `dq.badDate` (`L169`); two results lacking all of `testCode/code/testId/testName/id` collapse on `'#'` (`L124`); unused `lv` (`L48`), `unvExp` (`L77`), `roomNames` (`L98`). | Info / Low |
| **2. Requirements Ambiguities** | `REQ-AMB-01` | Strict `traineeIds` filtering under `fleet`/`group`/`q` hides **7/7** seeded demo sessions and all Stage 2A headcount-only sessions (`Section 5.2`). | High operational visibility impact (Needs owner decision) |
| **2. Requirements Ambiguities** | `REQ-AMB-02` | `departments` table drops zero-task departments (and hides their `c_contacts`) under crew filters (`REM2` Interpretation #3). | Medium (Needs owner decision) |
| **2. Requirements Ambiguities** | `REQ-AMB-03` | Diagnostic-only crew identity anomalies vs record exclusion (`REM2` Interpretation #1). | Low (Needs owner confirmation) |
| **2. Requirements Ambiguities** | `REQ-AMB-04` | Carry-over Yemenia policies: `DEF-WPC-01` evidence rule, 30/60/90 windows, `EXPIRING` compliance-rate rule, planned vs attendance, workload thresholds, Arabic numerals & wording. | Medium (Needs Yemenia sign-off) |
| **3. Pre-Existing Baseline Limitations** | `BASE-LIM-01` | Seeded demo sessions (`L892–903`) lack `traineeIds`, `fleet`, and `group`. | Pre-existing baseline data |
| **3. Pre-Existing Baseline Limitations** | `BASE-LIM-02` | Stage 2A UI (`L2061, L2263`) allows headcount-only `'Class'`/`'Sim'` sessions without `traineeIds` or `fleet`/`category`. | Pre-existing baseline schema |
| **3. Pre-Existing Baseline Limitations** | `BASE-LIM-03` | Default auth password embedded in standalone HTML; `sync_suite` mocked (no live Firebase/cloud tested); real mobile iOS/Android, large datasets (>1,000 crew), screen readers, and print unverified. | Pre-existing environmental scope |
| **4. Blocked / Mismatched External Tests** | `EXT-BLK-01` | **48 baseline tests (`s2_suite.js`):** Blocked locally (`ENOENT` on external `base/Y-FORMS_v1.0.0.0.html`, absent from repo). | Environment fixture boundary |
| **4. Blocked / Mismatched External Tests** | `EXT-BLK-02` | **3 static-source assertions (`S4-ST-1`, `CR-ST-2`, `UB-1`):** Runtime tests pass (`29/29`, `23/23`, `22/22`); static scans/hashes expect earlier archived `src/` absent from branch. | Environment fixture boundary |

---

## 7. Independent Reproduction Artifacts (Read-Only Commands Run)
- Candidate hash check: `sha256sum /tmp/wpc-repo/releases/wpc-rem2/yforms_wpc_rem2.html` → `dba1ff9e906d2fd26310028603ffa5f5f77e3c4ec1fe1ad6d7869ecb004848f4` (`1,466,512` bytes)
- `BUILD=/tmp/wpc-repo/releases/wpc-rem2/yforms_wpc_rem2.html node /tmp/wpc-rem2-out/tests/s8_suite.js` (`67/67 PASS`)
- `python3 /tmp/run_rem2_mutations.py` (`28/28 killed`)
- `node /tmp/wpc_rem2_audit.cjs` & `node /tmp/wpc_rem2_func_repro.cjs` (Cases A1–A4, XSS, layout, parity, CSV, read-only)
