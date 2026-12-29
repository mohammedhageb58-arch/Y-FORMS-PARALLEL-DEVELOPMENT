# Y-FORMS — WP-C Follow-up Reconciliation (for Claude & ChatGPT)

**Source:** Exact recovery from `docs/WP-C_S8_INDEPENDENT_VERIFICATION_REPORT.md` (original WP-C audit on `cf79c06d…`) and REM1 verification outputs on `6c8076e0…`.  
**Boundary notice:** No candidate was modified and no new audit cycle was started.

---

## 1. Original `DEF-WPC-07` through `DEF-WPC-10` (Recovered Verbatim & Status in REM1)

### `DEF-WPC-07` — `taskCrew` ignores `subject_ref.kind`, causing false crew links on ID collision
- **Original Severity:** **Low**
- **Location:** `source/src_v3/yf-s8.js` L85 (orig) / `linkIds` (REM1)
- **Reproduction Steps:**
  ```js
  YS8.compute({
    crew: [{ id: 'D1', staffId: 'D1', name: 'Capt Collide', rank: 'CAPT', fleet: 'A320', group: 'Flight', status: 'Active', creds: [] }],
    tasks: [{ id: 't1', title: 'Dept audit', due: '2026-12-01', status: 'Open', subject_ref: { kind: 'DEPARTMENT', id: 'D1' } }]
  }, { asOf: '2027-01-10' });
  ```
- **Expected Behaviour:** `tasks_bottlenecks.tk_over[0].c_crew === ''` (do not link a `DEPARTMENT` `subject_ref` to a crew record sharing the same ID).
- **Actual Behaviour:** `c_crew === "Capt Collide"` (both original `cf79c06d…` and REM1 `6c8076e0…`).
- **REM1 Status:** **UNRESOLVED**

### `DEF-WPC-08` — `rooms` table flags `capacity: 0` / blank rooms as `OK` instead of `NOCAP`; session `NOCAP` masks `BADTIME`
- **Original Severity:** **Low**
- **Location:** `source/src_v3/yf-s8.js` L143, L153 (orig)
- **Reproduction Steps:**
  ```js
  YS8.compute({
    rooms: [{ id: 'r1', name: 'ZeroRoom', capacity: 0 }, { id: 'r2', name: 'BlankRoom' }],
    sessions: [{ id: 's1', date: '2027-01-12', start: '99:00', end: '10:00', room: 'ZeroRoom', course: 'C1', instructor: 'I1', trainees: 5 }]
  }, { asOf: '2027-01-10' });
  ```
- **Expected Behaviour:** Both `ZeroRoom` and `BlankRoom` report `c_flag.st === 'NOCAP'` in `resources.rooms`; session `s1` reports `c_flag.st === 'BADTIME'` (or surfaces both `NOCAP` and `BADTIME` rather than hiding `BADTIME`).
- **Actual Behaviour:** `resources.rooms` flags both rooms `OK`; `sessions_attendance.sess[0].c_flag.st === 'NOCAP'` (masks invalid start time `'99:00'`). Unchanged in REM1 `6c8076e0…`.
- **REM1 Status:** **UNRESOLVED**

### `DEF-WPC-09` — Case-sensitive department grouping creates duplicate rows
- **Original Severity:** **Low**
- **Location:** `source/src_v3/yf-s8.js` L88, L167 (orig)
- **Reproduction Steps:**
  ```js
  YS8.compute({
    departments: [{ id: 'd1', name: 'Training', active: true }],
    tasks: [{ id: 't1', title: 'T1', due: '2026-12-01', status: 'Open', assignedTo: 'training' }],
    contacts: [{ id: 'ct1', dept: 'Training', name: 'Alice' }]
  }, { asOf: '2027-01-10' });
  ```
- **Expected Behaviour:** `departments.dept` contains **1** normalized row (`Training`) with `open: 1`, `contacts: 1`, `inList: 'YES'`.
- **Actual Behaviour:** `departments.dept` renders **2** rows — `{ dept: "Training", open: 0, contacts: 1, inList: "YES" }` and `{ dept: "training", open: 1, contacts: 1, inList: "YES" }`. Unchanged in REM1 `6c8076e0…`.
- **REM1 Status:** **UNRESOLVED**

### `DEF-WPC-10` — Minor CSV, i18n, touch-target, dropdown, and legacy-item gaps
- **Original Severity:** **Low** (grouped minor items)
- **Reproduction, Expected & Actual (all confirmed unchanged in REM1 `6c8076e0…`):**
  1. **CSV leading pipe (`escapeCsvCell('|calc')`):** Expected `"'|calc"` (formula-prefix neutralized, matching `=+-@\t\r`). Actual: `"|calc"` (unprefixed).
  2. **CSV expired assessment label (`validUntil: '2026-06-01'`, `asOf: '2027-01-10'`):** Expected exported value to preserve expired status indicator. Actual: exports raw date `"2026-06-01"` with no expired label (`plain()` returns `v.text`).
  3. **Arabic `'n/a'` literal (`assessments.k_passrate` / empty `overview.k_compliant`):** Switch to Arabic (`YS8.setLang('ar')`) on `assessments` with 0 results. Expected localized Arabic text. Actual: KPI `<b>` displays literal English `"n/a"`.
  4. **`<summary>` touch target (`How this is calculated` / `طريقة الحساب`):** Measure rendered `<summary>` height on visible Reports tab. Expected `>= 44px`. Actual: `17px` in EN, `26px` in AR.
  5. **Inactive-only fleet in `#s8Fl` dropdown:** Add crew `{ status: 'Inactive', fleet: 'B777-INACT' }` and render. Expected active fleets only (or label noting inactive). Actual: `B777-INACT` appears in `#s8Fl`.
  6. **Legacy `crew.courseRecs` omitted from `evidence_gaps.legacy`:** Crew with `creds: [{ name: 'SEP', expiry: '2027-06-01' }]` and `courseRecs: [{ courseId: 'co1', expiry: '2027-06-01' }]` (`courses: [{ id: 'co1', name: 'CRM' }]`), no `trainingRecords`. Expected either both listed or documented exclusion. Actual: `legacy` contains `["SEP"]` only (`CRM` omitted; `k_legacy: 1`). *(Product confirmation requested whether `courseRecs` should appear alongside `creds`.)*
  7. *Minor awareness notes (not separate defects):* `#s8Ctl` DOM is recreated on every `change` event (keyboard focus reset on `<select>`/`<input type="date">`); `yf-s8.js` has no internal `isAdmin()` check (inherits host tab gating; safe while read-only).

### Also Reference (Introduced in REM1, Not in Original Audit)
- **`DEF-WPC-11` (Medium):** In `cell()` (REM1 `yf-s8.js` L179), `'UNVERIFIED'` matches `/VERIFIED/` in the `ok` regex, so the `"Evidence not verified"` pill renders **green** (`class="s8p ok"`, `rgb(220, 245, 227)` / `rgb(26, 127, 55)`). Fix: classify `UNVERIFIED` in the `warn` or `bad` branch before `ok`.

---

## 2. The 3 Static Mismatches (246 PASS, 0 Runtime Regressions)

All three occurred because `src/` and `src_v2/` were not committed separately in `claude/wpc-s8-remediation`, so our runner aliased them to `releases/wpc-rem/source/src_v3/` (which holds newer S4/WP-A versions of those files):

| Suite | Test ID | Exact Check | Observed Failure Cause |
|---|---|---|---|
| `s4_suite` (29/30) | **`S4-ST-1`** | `!/title:\s*[\`'"]/.test(src.replace(/title:t\.title/,''))` + hook/airline/YRules checks on `src/yf-s4-tasks.js` | `hasHook: true`, `hasAirlineFleet: false`, `hasYRulesPlan: true`, **`hasTitleLiteral: true`** (newer `src_v3/yf-s4-tasks.js` contains a `title:` literal not present in the archived `src/` file). |
| `crew_suite` (23/24) | **`CR-ST-2`** | `!/Store\.(add\|update\|remove)\('crew'\|S\(\)\.(add\|update\|remove)\('crew'/.test(src)` on `src/yf-s4-crew.js` | Matched **`S().update('crew'`** in newer `src_v3/yf-s4-crew.js` (added later for WP-A scalar crew edits; earlier archived `src/` version had no direct crew write). |
| `crew_ui2_new_suite` (22/23) | **`UB-1`** | `sha256(src/yf-s4-crew.js)` starts with `2d839c41877e49a7` and `sha256(src/yf-s3-rules.js)` starts with `d74e0ef0c6455c64` | Observed `src_v3/` prefixes **`a75536f4e9501409`** and **`2405dfde031511f1`** (hashes shifted due to post-S4 updates in `src_v3/`). |

*(None of the three represent a regression introduced by WP-C REM1.)*

---

## 3. The 48 Blocked Tests (`s2_suite.js`)

**Blocker:** `Error: ENOENT: no such file or directory, open '.../base/Y-FORMS_v1.0.0.0.html'` (the protected baseline file is not committed in `claude/wpc-s8-remediation`). All 48 tests in `releases/wpc-rem/tests/s2_suite.js`:

1. `S-BASE-1` [STATIC] — baseline file hash equals official
2. `S-BASE-2` [STATIC] — baseline file is read-only and size 1,244,842
3. `S-BASE-3` [STATIC] — build keeps release record, version meta and app id unchanged
4. `S-KEY-1` [STATIC] — no API-key literal patterns in build
5. `S-KEY-2` [STATIC] — YFORMS_KEYS never appears inside the cloud payload builder
6. `S-DIFF-1` [STATIC] — ported file = baseline + r28 repairs: differs from r28 only by 4 baseline-owned ops
7. `F-0` [HEADLESS] — fixture: baseline v1.0.0.0 produced a v1 store with data
8. `F-0b` [HEADLESS] — fixture: baseline seeded the (exposed) key slots, purge test is meaningful
9. `T-MIG-1` [HEADLESS] — migration applied on real v1 storage
10. `T-MIG-2` [HEADLESS] — every legacy collection byte-equal (stable JSON) after migration
11. `T-MIG-3` [HEADLESS] — auth map identical after migration
12. `T-MIG-4` [HEADLESS] — snapshot exists and equals the original stored state exactly
13. `T-MIG-5` [HEADLESS] — 12 new additive collections created; departments seeded from contacts
14. `T-KEY-3` [HEADLESS] — exposed vault values purged by hash on a device that already holds them
15. `T-MIG-6` [HEADLESS] — idempotent: second boot is a no-op, no duplicate ledger/history/snapshots
16. `T-MIG-7` [HEADLESS] — unpatched v1.0.0.0 still loads migrated store and sees all legacy records (backward compatible read)
17. `T-MIG-8` [HEADLESS] — rollback restores the exact pre-migration state and saves a recovery copy of the post-migration state
18. `T-MIG-9` [HEADLESS] — no space for snapshot -> migration aborted, nothing changed
19. `T-HIS-1` [HEADLESS] — history is hash-chained; tampering detected
20. `T-HIS-2` [HEADLESS] — history is not capped (>300) while legacy audit stays capped at 300
21. `T-PRM-1` [HEADLESS] — administrator can write official collections; non-admin denied (application-level control only)
22. `T-PRM-2` [HEADLESS] — non-admin cannot save AI configuration
23. `T-HIS-3` [HEADLESS] — official write recorded in history with before/after hashes
24. `T-TSK-1` [HEADLESS] — department task created and completed with no crew association; subject adapter returns DEPARTMENT/CREW/UNSPECIFIED correctly
25. `T-AI-1` [HEADLESS] — config validation rejects inline key / non-https; valid 5-provider config saved
26. `T-AI-2` [SIMULATED] — Gemini and xAI calls via mock endpoints succeed with provider-specific auth
27. `T-AI-3` [HEADLESS] — active provider/model/environment text and unconfigured state shown
28. `T-AI-4` [SIMULATED] — error classes: 429 RATE_LIMIT (retried), 401 AUTH (not retried), timeout TIMEOUT; counters recorded
29. `T-AI-5` [SIMULATED] — no silent fallback when policy NONE
30. `T-AI-6` [SIMULATED] — explicit ordered fallback works, is announced and recorded in history
31. `T-AI-7` [HEADLESS] — missing key -> NO_KEY error, deterministic features unaffected
32. `T-AI-8` [HEADLESS] — keys never stored in provider config, app db, or history
33. `T-SYN-1` [SIMULATED] — push refused when cloud schemaV is newer than this device
34. `T-SYN-2` [SIMULATED] — push refused when cloud holds newer data than this device has seen
35. `T-SYN-3` [SIMULATED] — push allowed when cloud is not newer; body carries schemaV=2 and contains new collections
36. `T-KEY-4` [SIMULATED] — vault keys are not present anywhere in the cloud payload (local-only)
37. `T-SYN-4` [SIMULATED] — remote state with older schema is not applied over newer local state
38. `T-SYN-5` [HEADLESS] — merge of new collections: union by id, higher revision wins, history never dropped
39. `T-REG-1` [HEADLESS] — r28 repair assertions (F6,F7,F9,F10 + data-quality + T0.3 console errors) on the S2 build
40. `T-UI-0` [HEADLESS] — after login: 7 tabs render, no horizontal overflow at 390px, no page errors
41. `T-UI-1` [HEADLESS] — Settings card visible to administrator, shows schema/ledger/AI status, no overflow at 390px
42. `T-UI-2` [HEADLESS] — invalid JSON is rejected with an error and nothing is stored
43. `T-UI-3` [HEADLESS] — valid configuration saves from the card; stored config holds no key material
44. `T-UI-4` [HEADLESS] — key slot value is stored only in the local vault
45. `T-UI-6a` [HEADLESS] — real mouse: invalid JSON -> error shown; immediate valid second click persists
46. `T-UI-6b` [HEADLESS] — after reload the saved configuration is intact and active in YAI
47. `T-UI-6c` [STATIC] — card button labels do not match baseline double-click guard patterns
48. `T-UI-5` [HEADLESS] — Settings card removed for a non-administrator role (application-level control only)
