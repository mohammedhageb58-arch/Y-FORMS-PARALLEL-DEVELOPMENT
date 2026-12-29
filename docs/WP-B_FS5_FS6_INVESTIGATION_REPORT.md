# Y-FORMS — WP-B Focused Investigation Report: FS-5 / FS-6 (R1-C2)

- **Target Candidate**: `releases/r2/yforms_r1_c2.html`
- **Verified SHA-256 (unchanged)**: `34ac5cd8313a13ac2246eb26f7736938ee0ed4d314abce8a2fce52be530b1d01`
- **File Size**: `1,426,649` bytes
- **Environment**: Headless Chromium (Playwright v1260) with mocked Firebase RTDB endpoint via route interception (`*.firebaseio.com`). **Not** live Firebase or physical-device testing.
- **Restrictions Honored**: R1-C2 unmodified; no replacement candidate published; no branches merged; DEF-013 remains open; WP-C untouched.

---

## Final Decision Recommendation

**`FS-5/FS-6 PASS — test-harness issue confirmed.`**

*(ChatGPT retains final acceptance authority. A separate client-side hardening defect in `YSyncReview.addLocal` / `YSyncReview.mark` was also observed during Scenario B direct-API auditing and is logged below as distinct from the FS-5/FS-6 failure.)*

---

## 1. Root Cause Analysis: Why Previous Run Returned `{shown: 0, admin: false}`

- **Classification**: **B. Test-session configuration (test-harness defect)** — NOT an application defect in login, role propagation, or `YSyncReview.run()`.
- **Exact Cause**:
  1. In `releases/r2/yforms_r1_c2.html` line **478** (`initUsers()`), the initial default password for seeded users (including Admin `82900` and Manager `1002`) is `'Yemenia@2026'` with `mustChange: true`.
  2. The prior automated run invoked `releases/r2/tests/firstsync_suite.cjs` with `YF_TEST_PW=admin YF_TEST_NEWPW=admin123`.
  3. With `pw='admin'`, `authenticate('82900', 'admin')` (line **480**) failed and rejected login.
  4. **Direct Reproduction Log** (`id=82900`, `pw='admin'`):
     ```json
     {
       "loginGateHidden": false,
       "appShellHidden": true,
       "lgErr": "Invalid credentials. Please try again.",
       "session": null,
       "who": { "id": "-", "name": "System", "role": "-" },
       "roleKey": "ro",
       "isAdmin": false,
       "hasForcedPwDlg": false,
       "authEntryExists": true,
       "authMustChange": true
     }
     ```
     `YSyncReview.run()` then returned `{"shown": 0, "admin": false}` with `pending: 0` (and even with pending items, `isAdm` evaluates to `false` because `STATE.session` is `null`).
  5. **Why FS-0..FS-4, FS-7, and FS-ERR previously passed anyway**: `firstsync_suite.js` does not assert that login succeeded (`#appShell` visible or `STATE.session !== null`) and invokes `Store.add(...)` and `YCloud.pullInitialCloudState(true)` directly via `page.evaluate(...)`.

---

## 2. Relevant Application Functions Inspected

| Location (`releases/r2/yforms_r1_c2.html`) | Function | Role |
| :--- | :--- | :--- |
| L478 | `initUsers()` | Seeds default password `'Yemenia@2026'` (`mustChange: true`). |
| L479–480 | `verifyPassword()`, `authenticate()` | Validates salted SHA-256 password hash against `localStorage` `auth`. |
| L481–494 | `enter()`, `#loginForm` submit | Populates `YPTRMS.STATE.session`, hides `#loginGate`, shows `#appShell`, dispatches `yptrms:login`. |
| L4453–4456 | `YAccess.keyOf()`, `can()` | Maps role strings (`'Admin'` → `'admin'`, `'Manager'` / `'Training Manager / Ops Coordinator'` → `'tm'`, unknown/empty → `'ro'`). |
| L4480–4488 | `pwDialog(forced)` | Forces personal password change on first login (`mustChange: true`). |
| L5391–5424 | `YCloud.pullInitialCloudState()` | Performs initial pull, runs `applyCloudPayload(..., true)`, pushes if `localDirty`. |
| L9634–9635 | `YData.who()`, `YData.isAdmin()` | Reads `YPTRMS.STATE.session`; checks `YAccess.roleKey(who().role) === 'admin'`. |
| L9670–9682 | `mergeCrew()`, `queueReview()` | Holds `LOCAL_ONLY` and `DUPLICATE` crew in `YFORMS_SYNC_REVIEW`, stores `YFORMS_RECOVERY_FIRSTSYNC_<ts>`, dispatches `yforms:sync-review`. |
| L10329–10348 | `YSyncReview` (`mark`, `addLocal`, `run`) | `run()` checks `YData.isAdmin()` and shows `YDS.dialog(...)`. **`mark()` and `addLocal()` do NOT check `YData.isAdmin()` internally.** |

---

## 3. Scenario A — Authorized Administrator (`82900` / `Admin`)

- **Authentication**: Real `#loginForm` login with `82900` / `Yemenia@2026`, followed by forced `#yaOk` password change to `TestPass#2027` (`pwChanged: true`, no variable/UI bypass).
- **Session State**:
  - `who`: `{"id":"82900","name":"Mohammed Khaled Hageb","role":"Admin"}`
  - `isAdmin`: `true`
- **Before Pull (Device B)**:
  - `LocalOnlyZed`: `{"id":"vqtxwvy","name":"LocalOnlyZed","staffId":"LOC9","rank":"CAPT","group":"Flight","fleet":"A320","status":"Active","creds":[]}`
  - `DupLocal`: `staffId: "dup 7"`
- **After Initial Pull (`YCloud.pullInitialCloudState(true)`)**:
  - `crewCount`: `19` (`CloudOnlyOne`: present, `DupShared`: present, `LocalOnlyZed`: held, `DupLocal`: held).
  - `YFORMS_SYNC_REVIEW`: `19` pending (`1 LOCAL_ONLY`, `18 DUPLICATE` including `DupLocal` and seeded demo crew).
  - Recovery key: `YFORMS_RECOVERY_FIRSTSYNC_1798383467663` stored.
  - Auto-triggered `yforms:sync-review` dialogs answered with `null` (Defer): `ydsLog` recorded `["Crew member found only on this device|yds","Duplicate crew records not merged|yds"]`; `pendingCount` remained `19`; `hasOpenDlg: false`.
- **Approval (`YSyncReview.run()` with `undefined` = Accept both dialogs)**:
  - Return value: `{"shown": 2, "admin": true}`
  - `crewCount`: `19` → `20`
  - `LocalOnlyZed` added with **original ID preserved**: `id: "vqtxwvy"` (`zedOriginalIdPreserved: true`)
  - `DupLocal` NOT added (`dupLocalPresent: false`); `DupShared` kept (`dupSharedPresent: true`); `CloudOnlyOne` kept (`cloudOnlyOnePresent: true`)
  - `YFORMS_SYNC_REVIEW`: `0` pending; `1` `ADDED`, `18` `KEPT_CLOUD`, all stamped `resolvedBy: "82900"` and `resolvedAt`.
  - History entry appended: `kind: "SYNC_REVIEW_ADD"`, `actor: "82900"`, `actorName: "Mohammed Khaled Hageb"`, `role: "Admin"`, `recordId: "vqtxwvy"`, `hv: 2`, hash `2deba8c0...149c5`.
- **FS-6 Cloud Push Verification**:
  - `putsDelta`: `3` PUT requests after pull.
  - Final mocked cloud payload: `hasZedInCloud: true`, `hasDupLocalInCloud: false`, `hasCldInCloud: true`.
- **Reload Persistence (`page.reload()`)**:
  - `zedInLS: true`, `zedIdInLS: "vqtxwvy"`, `reviewPendingInLS: 0`, `19` resolved items persisted (`resolvedBy: "82900"`).
- **Page Errors**: Device A `[]`, Device B `[]`.

### Official `releases/r2/tests/firstsync_suite.cjs` Re-Run with Correct Password

Command:
```bash
PLAYWRIGHT_BROWSERS_PATH=./.ms-playwright YF_TEST_PW='Yemenia@2026' YF_TEST_NEWPW='TestPass#2027' BUILD=releases/r2/yforms_r1_c2.html node releases/r2/tests/firstsync_suite.cjs
```
Result (**exit code 0** — saved to `tests/firstsync_results.json`):
```
PASS FS-0 device A pushed its crew to the mocked cloud
PASS FS-1 after the first pull the cloud crew are present and local-only crew are not silently merged
PASS FS-2 no Staff ID duplicates exist after the first pull
PASS FS-3 review list holds exactly one LOCAL_ONLY item and the Staff-ID duplicates (incl. DupLocal and the independently seeded demo crew)
PASS FS-4 a recovery copy with the complete pre-pull local data was stored
PASS FS-5 administrator approval adds the held member with its original id; duplicate is kept as cloud record; nothing pending
PASS FS-6 the approved member is pushed to the (mocked) cloud
PASS FS-7 a live (non-initial) merge keeps an unpushed local addition
PASS FS-ERR no uncaught page errors
TOTAL 9 pass 0 fail
```

---

## 4. Scenario B — Unauthorized User (`1002` / `Manager`)

- **Authentication**: Real `#loginForm` login with `1002` / `Yemenia@2026`, followed by forced `#yaOk` password change to `TestPass#2027` (`pwChanged: true`, no variable/UI bypass).
- **Session State**:
  - `who`: `{"id":"1002","name":"Capt. Amr","role":"Manager"}`
  - `roleKey`: `"tm"`
  - `isAdmin`: `false`
- **Before Attempt (after first pull with `LocalOnlyNonAdmin` / `LOCNA1`)**:
  - `crewCount`: `19`, `hasLocalOnlyNA`: `false`, `pendingCount`: `19`, `ydsLog`: `[]`
- **Supported Workflow (`YSyncReview.run()`) — PASS (Properly Denied)**:
  - Return value: `{"shown": 0, "admin": false}`
  - Toast displayed: `"19 local record(s) wait for administrator review after cloud sync"`
  - Dialog opened: `false` (`ydsLog: []`)
  - `crewCount`: `19` (unchanged), `hasLocalOnlyNA`: `false`, `pendingCount`: `19` (unchanged).
- **Page Errors**: `[]`.

### Separate Security Hardening Defect Discovered (NOT the cause of FS-5/FS-6 failure)

- **ID**: `DEF-WPB-AUTH-01` (Client-side Defense-in-Depth — Medium/High; related to `DEF-019` server-side enforcement)
- **Location**: `releases/r2/yforms_r1_c2.html` lines **10329–10334** (`releases/r2/source/src_v3/yf-s4-syncreview.js` lines **9–14**)
- **Finding**: `window.YSyncReview.addLocal(item)` and `window.YSyncReview.mark(id, how)` are exported globally without an internal `YData.isAdmin()` guard (only `run()` checks `YData.isAdmin()`).
- **Repro Evidence (as signed-in Manager `1002`, `isAdmin() === false`, `can('crew') === true`, no variable tampering)**:
  - Calling `YSyncReview.addLocal(pendingLocalOnly)` returned `{"ok": true}`, pushed `LocalOnlyNonAdmin` into `Store._db().crew` and `localStorage['YPTRMS_V1']`, appended `1` `SYNC_REVIEW_ADD` history entry, and triggered mocked cloud PUT (`cloudPutsDelta: 4`, `hasNAInCloud: true`).
  - Calling `YSyncReview.mark(pendingLocalOnly.id, 'ADDED')` set `resolved: "ADDED"`, `resolvedBy: "1002"`.
- **Recommendation for Claude (future hardening, do not modify R1-C2 here)**: Enforce `if (!YData.isAdmin())` inside both `addLocal()` and `mark()`, avoid exporting mutating helpers on `window.YSyncReview`, and enforce role isolation server-side via Firebase rules (`DEF-019`).

---

## 5. Exact Distinction: Test-Harness Defects vs. Application Defects

| Issue | Classification | Status |
| :--- | :--- | :--- |
| Prior FS-5 / FS-6 `{shown: 0, admin: false}` | **Test-harness defect** (`YF_TEST_PW=admin` instead of actual default password `'Yemenia@2026'`, plus `firstsync_suite.js` lacking a login-success assertion) | **Confirmed**; passes `9/9` with valid credentials |
| `YSyncReview.addLocal()` / `YSyncReview.mark()` missing internal `isAdmin()` check | **Separate application hardening defect** (`DEF-WPB-AUTH-01`, client-side defense-in-depth) | **Open** (reported for Claude; not fixed in R1-C2) |
| `DEF-013` (native dialogs) | Separate open issue | **Open** (unchanged) |
| Live Firebase / real-device multi-client testing | Infrastructure limitation | **NOT TESTED** (mocked RTDB endpoint only) |

---

## 6. Evidence Artifacts

- Candidate (unchanged): `releases/r2/yforms_r1_c2.html` (`34ac5cd8313a13ac2246eb26f7736938ee0ed4d314abce8a2fce52be530b1d01`)
- Official suite output: `tests/firstsync_results.json`
- Investigation script & full raw JSON: `/tmp/investigate_fs56.cjs`, `/tmp/investigate_fs56_result.json`
- This report: `docs/WP-B_FS5_FS6_INVESTIGATION_REPORT.md`
