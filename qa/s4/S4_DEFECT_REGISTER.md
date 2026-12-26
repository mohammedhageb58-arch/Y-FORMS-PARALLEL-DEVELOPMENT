# Y-FORMS Stage S4 — Production Defect Register

- **Document ID**: `YFORMS-S4-DEF-001`
- **Target Candidate**: `qa/s4/production/yforms_crew_ui_build.html` (SHA-256 `5182342935a97b30e80c3f4a7b5c61bed0f9fc8b61cdd39a40cfbf3410e90e9c`)
- **Contracts Verified**: `qa/s4/S4_CONTRACTS_FOR_GEMINI.md` (SHA-256 `16742d579224eae55d86c90b8c4252489e10c5fccfc2d8578200d5cebf5ebb1f`)
- **Release Recommendation**: **`NO-GO`** until all `CRITICAL` and `HIGH` defects below are resolved and server-side RTDB rules are supplied and verified live.

---

## 1. Defect Summary by Severity

| Severity | Count | Defect IDs |
| :--- | :---: | :--- |
| **`CRITICAL`** | **4** | `S4-DEF-001`, `S4-DEF-002`, `S4-DEF-003`, `S4-DEF-004` |
| **`HIGH`** | **7** | `S4-DEF-005`, `S4-DEF-006`, `S4-DEF-007`, `S4-DEF-008`, `S4-DEF-009`, `S4-DEF-010`, `S4-DEF-019` |
| **`MEDIUM`** | **7** | `S4-DEF-011`, `S4-DEF-012`, `S4-DEF-013`, `S4-DEF-014`, `S4-DEF-015`, `S4-DEF-016`, `S4-DEF-017` |
| **`LOW`** | **1** | `S4-DEF-018` |
| **Total** | **19** | `S4-DEF-001` – `S4-DEF-019` |

*(Security redaction note: all credentials, tokens, hardcoded hashes (`YExposed`), URLs, and sample non-synthetic names are redacted as `[REDACTED]`, `[REDACTED_HEX]`, or `[REDACTED_URL]`.)*

---

## 2. Detailed Concrete Defects (`S4-DEF-001` – `S4-DEF-019`)

### `S4-DEF-001` (`CRITICAL`) — `YData.mergeRemote` overwrites equal-revision local state while logging the exact opposite
- **Linked IDs**: `S4-TC-035`, `S4-TC-036`, `S4-CONTRACT-02`, `S4-CONTRACT-07`, `S4-RISK-002`, `S4-RISK-011`
- **Location**: `yforms_crew_ui_build.html` lines `9617–9621`
- **Sanitized Source Evidence**:
  - `L9617`: `function newer(a,b){const ra=a.rev||1,rb=b.rev||1;return ra!==rb?ra>rb:(a.updatedAt||a.ts||'')>=(b.updatedAt||b.ts||'')}`
  - `L9618`: `...if((c.rev||1)===(x.rev||1)&&stable(c)!==stable(x)&&!APPEND.some(()=>0))conf++;if(!newer(c,x))m.set(x.id,x)...`
  - `L9621`: `...if(conf)try{hAppendTo(out,'SYNC_CONFLICT',{note:conf+' record(s) with equal revision but different content; local version kept, remote copy not applied'})}catch(e){}return out`
- **Dynamic VM Reproduction Output**:
  - Equal `rev: 1`, remote `updatedAt` > local `updatedAt` -> `eqRevWinnerName: "SYN-REMOTE-LATER"`, `eqRevOverwroteLocal: true`, `conflictLogCount: 1`, `conflictLogNote: "1 record(s) with equal revision but different content; local version kept, remote copy not applied"`.
  - Legacy `crew` collection replaced wholesale (`legacyCrewAfterMerge: ["c_rem"]`), providing zero protection against LWW reversion of `suspended`/`revoked` status or missing crew.
- **Root Cause**: When local `c` and remote `x` share the same `rev`, `newer(c, x)` compares timestamps; when `x` has a later timestamp (including client clock skew), `!newer(c, x)` evaluates `true` and overwrites `c` with `x` even as `L9621` writes a false audit claim that local was kept. Additionally, legacy `crew` skips `unionById` completely.
- **Required Fix (Claude)**: Enforce explicit policy on equal `rev` conflicts (`conf`), quarantine conflicting remote copies rather than overwriting local state, prevent LWW regression from `suspended`/`revoked`, and apply per-record merge rules to legacy `crew`.

### `S4-DEF-002` (`CRITICAL`) — `YData.history.verify()` fails to detect tampered `actorName`/`role` and broken `prevHash` links
- **Linked IDs**: `S4-TC-005`, `S4-TC-036`, `S4-CONTRACT-06`
- **Location**: `yforms_crew_ui_build.html` lines `9597–9600`
- **Sanitized Source Evidence**:
  - `L9597`: `e.hash=sha(prev+'|'+stable({id:e.id,ts:e.ts,kind:e.kind,actor:e.actor,collection:e.collection,recordId:e.recordId,before:e.before,after:e.after,approvedBy:e.approvedBy,evidenceRef:e.evidenceRef,note:e.note}));` (`actorName`, `role`, `ref`, `why`, `superseded_by` omitted).
  - `L9598–9600`: `let prev=null,bad=[];... sorted.forEach(e=>{const h=sha(e.prevHash+'|'+stable({...}));if(h!==e.hash)bad.push(e.id)})` (`prev` is declared and never checked against `e.prevHash`!).
- **Dynamic VM Reproduction Output**:
  - `vTamperNote`: `tampered: ["xjuuel2381qqd"]` (detected).
  - `vTamperUnhashed` (mutating `actorName` and `role`): **`tampered: []`** (**undetected**!).
  - `vBrokenLink` (leaving `e.prevHash` decoupled from prior entry's `hash`, only mutating `e.prevHash` broke self-hash, whereas deleting/reordering middle entries with self-consistent `prevHash` is not chained sequentially because `prev` at `L9598` is unused).
- **Required Fix (Claude)**: Include all security-relevant fields (`actorName`, `role`, `ref`, `why`, extra details via `stable(e)` minus `hash`/`prevHash`) in the hashed payload, and restore sequential `prevHash` verification per device/origin chain.

### `S4-DEF-003` (`CRITICAL`) — Hard-deleting crew via `delCrew`/`Store.remove` has no referential-integrity guard and orphans child records
- **Linked IDs**: `S4-TC-015`, `S4-CONTRACT-01`, `S4-RISK-005`
- **Location**: `yforms_crew_ui_build.html` lines `922`, `1148`
- **Sanitized Source Evidence**:
  - `L1148`: `function delCrew(id){const c=S.find('crew',id);if(c)ask('Permanently delete ...? This cannot be undone.',()=>{S.remove('crew',id);...})}`
  - `L922`: `remove(c,id){const r=Store.find(c,id);if(!r)return;db()[c]=db()[c].filter(x=>x.id!==id);Store.log(c,'DELETE',lbl(r),null)}`
- **Dynamic VM Reproduction Output**:
  - After inserting `SYN-901` (`uzupxx3`) with `4` assignments and `2` training records (+ linked evidence), `Store.remove('crew', cid)` succeeded unconditionally.
  - `YCrew.integrity()` before delete: `count: 0`. After delete: `ok: false`, **`count: 6`**, `codes: ["ORPHAN_ASSIGNMENT" x4, "ORPHAN_TRAINING" x2]`. Moreover, `integrity()` (`L10100–10105`) does not flag orphaned `evidence` or `qualStates` records whose `subject_ref.id` points to the deleted crew!
- **Required Fix (Claude)**: Block hard deletion of crew referenced by `assignments`, `trainingRecords`, `evidence`, `qualStates`, or `tasks`; replace `delCrew` with soft-archive (`archivedAt`/`deletedAt`) preserving audit lineage.

### `S4-DEF-004` (`CRITICAL`) — `YCrew.put` passes `{allow:true}` to `YData.put`, letting non-admin `crew`-permitted users write to `OFFICIAL` collection `evidence`
- **Linked IDs**: `S4-TC-040`, `S4-CONTRACT-06`, `S4-RISK-003`
- **Location**: `yforms_crew_ui_build.html` lines `9581`, `9603`, `10049`, `10055`, `10154`
- **Sanitized Source Evidence**:
  - `L9581`: `OFFICIAL=['rules','programmes','reqInstances','evidence','qualStates','restrictions','formTemplates','formRevisions','orgConfig']`
  - `L9603`: `if(OFFICIAL.includes(col)&&opt.adminOnly!==false&&!isAdmin()&&!opt.allow)throw Object.assign(new Error('Administrator permission required'),{code:'DENIED'});`
  - `L10055`: `function put(col,rec,note){const r=YData.put(col,rec,{allow:true,note});...}`
  - `L10154`: `const ev=YData.put('evidence',{...},{allow:true,note:'evidence recorded for a training record (not yet verified)'});`
- **Dynamic VM Reproduction Output**:
  - Acting as `'Staff'` (`isAdmin() === false`) with `YAccess.can('crew') === true`: `YCrew.recordTraining(...)` succeeded (`nonAdminRecViaYCrewOk: true`), and `addTrainingEvidence` / `YCrew.put('evidence', ...)` bypass the `OFFICIAL` admin-only check in `YData.put` via `{allow:true}`! Any bug or caller invoking `YCrew.put` directly can mutate any `OFFICIAL` collection (`rules`, `qualStates`, `orgConfig`) as a non-admin.
- **Required Fix (Claude)**: Restrict `{allow:true}` strictly to narrow domain transitions (never inside generic `YCrew.put`), and backstop all `OFFICIAL` collections with server-side Firebase RTDB security rules.

### `S4-DEF-005` (`HIGH`) — `load()` silently discards corrupt `localStorage` JSON without quarantining raw data
- **Linked IDs**: `S4-TC-033`, `S4-CONTRACT-02`, `S4-RISK-001`
- **Location**: `yforms_crew_ui_build.html` line `446`
- **Sanitized Source Evidence**:
  - `L446`: `const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch(e){return{}}};`
- **Dynamic VM Reproduction Output**:
  - Seeding `localStorage['YPTRMS_V1'] = '{corrupt-json!!'` returned `{}` with zero quarantine backup key (`YPTRMS_V1_CORRUPT_*`), zero user warning, and reseeded `17` default crew into memory (`reseededCrewCount: 17`); the next persist overwrites the corrupt raw string permanently.
- **Required Fix (Claude)**: Copy unparseable raw JSON to a timestamped quarantine key, block automatic overwrite/reseed, and surface a blocking recovery notice.

### `S4-DEF-006` (`HIGH`) — `currentRule` dead filter (`||true`), `activeRules`, and `evaluate` continue evaluating `RETIRED` rules
- **Linked IDs**: `S4-TC-016`, `S4-CONTRACT-03`
- **Location**: `yforms_crew_ui_build.html` lines `9800–9801`
- **Sanitized Source Evidence**:
  - `L9800`: `function currentRule(rid){const v=ruleVersions(rid).filter(r=>r.status!=='RETIRED'||true);return v[v.length-1]||null}`
  - `L9801`: `function activeRules(){const by={};rulesAll().forEach(r=>{if(!by[r.rule_id]||r.version>by[r.rule_id].version)by[r.rule_id]=r});return Object.values(by)}`
- **Dynamic VM Reproduction Output**:
  - After `YRules.retireRule('SYN.LPC.001', 'synthetic retire test')` returned `{ok: true}`, `YRules.currentRule('SYN.LPC.001').status === "RETIRED"`, `YRules.activeRules()` still returned `SYN.LPC.001` (`status: "RETIRED"`), and `YRules.evaluate(cid)` still produced an evaluation (`evalCountAfterRetire: 1`)!
- **Required Fix (Claude)**: Remove `||true` from `currentRule` (or expose explicit `latestRule` vs `activeRules` filtering out `RETIRED`/`DRAFT` where appropriate so retired rules stop triggering evaluations and tasks).

### `S4-DEF-007` (`HIGH`) — `approverCfg()` defaults `separate_proposer: false`, permitting qualification self-approval out of the box
- **Linked IDs**: `S4-TC-030`, `S4-CONTRACT-05`, `S4-RISK-003`
- **Location**: `yforms_crew_ui_build.html` lines `9923`, `9934`
- **Sanitized Source Evidence**:
  - `L9923`: `function approverCfg(){const r=YData.live('orgConfig').find(x=>x.id===APID)||{};return{roles:Array.isArray(r.roles)&&r.roles.length?r.roles:['Admin'],require_rationale:r.require_rationale!==false,separate_proposer:!!r.separate_proposer}}`
  - `L9934`: `if(cfg.separate_proposer&&q.proposed_by===YData.who().id)return deny('The proposer may not decide their own proposal (configured)');`
- **Dynamic VM Reproduction Output**:
  - Under default config (`appCfgDef.separate_proposer === false`), `YRules.approve(prop1.record.id, 'APPROVED', 'self approve default')` by the same user `'u-1'` returned **`{ ok: true }`**. Only after explicitly toggling `separate_proposer: true` did it return `{ ok: false, errors: ["The proposer may not decide their own proposal (configured)"] }`.
- **Required Fix (Claude)**: Flip default to fail-closed (`separate_proposer: r.separate_proposer !== false`), requiring explicit admin opt-out rather than opt-in.

### `S4-DEF-008` (`HIGH`) — `YCrew.staffIdTaken` normalization (`normSid`) fails to catch spacing discrepancies (`"SYN 1001"` vs `"SYN1001"`)
- **Linked IDs**: `S4-TC-006`, `S4-CONTRACT-01`, `S4-RISK-006`
- **Location**: `yforms_crew_ui_build.html` line `10138` (and `normSid`)
- **Dynamic VM Reproduction Output**:
  - `dupExact: true`, `dupNorm: true` (`"  syn-1001  "`), **`dupSpace: false`** (`"SYN 1001"` vs `"SYN1001"`).
- **Root Cause**: `normSid` collapses internal spaces (`replace(/\s+/g,' ')`) rather than stripping spaces/hyphens for comparison, allowing twin profiles with missing/extra spaces.
- **Required Fix (Claude)**: Normalize comparison keys by stripping whitespace and separators (or enforcing canonical format on entry).

### `S4-DEF-009` (`HIGH`) — Duplicate `passport.no` and credential numbers only warn via toast and still save duplicate crew records
- **Linked IDs**: `S4-TC-007`, `S4-CONTRACT-01`, `S4-RISK-006`
- **Location**: `yforms_crew_ui_build.html` lines `1237`, `1243`
- **Sanitized Source Evidence**:
  - `L1237` computes `dupe` for `passport.no` and `creds[].no`.
  - `L1243` saves the record regardless and only appends `' · Note: '+dupe[0]` to `Y.toast(...)`.
- **Required Fix (Claude)**: Hard-block duplicate passport/license/credential numbers across crew profiles (or require an explicit supervised override log if a shared temp reference is ever justified).

### `S4-DEF-010` (`HIGH`) — `save()` silently deletes GitHub sync config/tokens (`YPTRMS_GH*`) on `QuotaExceededError` and reports success
- **Linked IDs**: `S4-TC-034`, `S4-CONTRACT-02`, `S4-RISK-009`
- **Location**: `yforms_crew_ui_build.html` line `447`
- **Sanitized Source Evidence**:
  - `L447`: `catch(e){try{['YPTRMS_GH','YPTRMS_GH_CFG','YPTRMS_GH_CACHE'].forEach(k=>localStorage.removeItem(k));localStorage.setItem(KEY,s);return true}catch(e2){toast(...);return false}}`
- **Dynamic VM Reproduction Output**:
  - First simulated `QuotaExceededError` returned **`true` (`retrySucceeded: true`)** with zero warning toast while **`ghKeysAfterEviction: [null, null, null]`** confirmed `YPTRMS_GH`, `YPTRMS_GH_CFG`, and `YPTRMS_GH_CACHE` were silently wiped. Second forced failure returned `false` with toast.
- **Required Fix (Claude)**: Never delete configuration/credential keys silently (`YPTRMS_GH_CFG` should not be treated as disposable cache); evict caches explicitly with a user-visible notice.

### `S4-DEF-011` (`MEDIUM`) — `addTrainingEvidence` isolates evidence from `YRules` (`rule_id: ""`), and UI verify handler contains dead `YS4.refresh&&0` no-op
- **Linked IDs**: `S4-TC-024`, `S4-TC-039`, `S4-CONTRACT-05`, `S4-CONTRACT-08`
- **Location**: `yforms_crew_ui_build.html` lines `10151`, `10154`, `10245`
- **Sanitized Source Evidence**:
  - `L10151`: `/* evidence attached to a training record. rule_id is empty on purpose: the record is not tied to any rule, so the rules engine ignores it until a rule-level evidence record exists. */`
  - `L10245`: `...const r=YRules.verifyEvidence(id,v);flash(r.ok,r,...);try{window.YS4&&YS4.refresh&&0}catch(x){}return redraw()`
- **Impact**: Admins verifying a training document via the Crew card (`verE`) expect rule compliance & S5 tasks to refresh, yet (a) `rule_id: ""` keeps the evidence invisible to `YRules.evaluate()`, and (b) `YS4.refresh&&0` short-circuits to `0`, never refreshing `YS4`!
- **Required Fix (Claude)**: Remove `&&0` so `YS4.refresh()` actually runs after verification, and link or propagate verified training evidence to matching rules rather than forcing duplicate evidence entry.

### `S4-DEF-012` (`MEDIUM`) — Crew save silently drops credentials lacking an expiry date; legacy/S4 audit logs use inconsistent caps (`200` vs `300`)
- **Linked IDs**: `S4-TC-005`, `S4-CONTRACT-01`
- **Location**: `yforms_crew_ui_build.html` lines `449`, `1239`, `1243`
- **Evidence**: `L1239` strips any `creds` entry without `expiry` (except `ELP`/`LEP` w/ `lepLevel` or `AUTH`), notifying only via transient toast (`L1243`). `STATE.audit` caps at `200` (`L449`).
- **Required Fix (Claude)**: Validate missing credential expiry before saving (show field error instead of silent row drop) and route audit records through `YData.history`.

### `S4-DEF-013` (`MEDIUM`) — Blocking browser `prompt`/`alert`/`confirm` dialogs inside S4 crew & task handlers
- **Linked IDs**: `S4-TC-039`, `S4-CONTRACT-08`
- **Location**: `yforms_crew_ui_build.html` lines `10238`, `10245`, `10332` (and elsewhere e.g. `1853`, `5929`, `9741`, `10021`)
- **Sanitized Source Evidence**:
  - `L10238`: `const d=prompt('End date for this assignment (YYYY-MM-DD)',today());`
  - `L10245`: `if(!confirm((v==='VERIFIED'?'Verify':'Reject')+' this evidence?...'))`
  - `L10332`: `const r=window.prompt('Reason for putting this task on hold (required):','');... if(!x.ok)alert(x.errors.join(' '))`
- **Impact**: Native modal dialogs break in sandboxed iframes/PWA shells, block execution, and fail automated accessibility/UI flows.
- **Required Fix (Claude)**: Replace `window.prompt`/`alert`/`confirm` with in-app modal dialogs.

### `S4-DEF-014` (`MEDIUM`) — `YS4.enrich()` suppresses cloud sync via `window.__skipCloudPush = true` during post-reconcile writes
- **Linked IDs**: `S4-TC-038`, `S4-CONTRACT-08`, `S4-RISK-012`
- **Location**: `yforms_crew_ui_build.html` line `10323`
- **Sanitized Source Evidence**:
  - `L10323`: `if(ch){window.__skipCloudPush=true;try{Store.mark('_persist')}catch(e){}finally{window.__skipCloudPush=false}try{YTasks.render&&YTasks.render()}catch(e){}}`
- **Impact**: Task ownership assignments (`assignee`, `notify`, `hist`) and S3 task supersessions (`status: 'Superseded'`, `done: true`) created inside `enrich()` persist locally while suppressing cloud push, causing multi-device divergence until an unrelated write occurs.
- **Required Fix (Claude)**: Determine whether `YS4.enrich()` should push consolidated updates or reconcile deterministically on every device without suppressing sync side effects.

### `S4-DEF-015` (`MEDIUM`) — `YCrew.updateTraining` & `YCrew.editAssignment` overwrite historical records in place without supersession links
- **Linked IDs**: `S4-TC-017`, `S4-CONTRACT-04`
- **Location**: `yforms_crew_ui_build.html` lines `10139–10150`
- **Evidence**: Both functions patch existing records in place (`put('assignments', {id, ...})` / `put('trainingRecords', {id, ...})`) rather than creating linked superseding records; prior dates/results are only hashed in `before`/`after` SHAs inside `db.history[]`, unreadable without diffing external snapshots.
- **Required Fix (Claude)**: Implement immutable revision/supersession links (`supersedesId`) for official training assessment edits.

### `S4-DEF-016` (`MEDIUM`) — Legacy crew save mutates scalar `rank`/`fleet`/`base` directly on `db.crew`, drifting from `assignments[]`
- **Linked IDs**: `S4-TC-018`, `S4-CONTRACT-01`, `S4-RISK-014`
- **Location**: `yforms_crew_ui_build.html` lines `1239`, `10095`, `10110`
- **Evidence**: Editing crew rank/fleet/base in the main crew editor mutates `db.crew` scalars directly while `YCrew.profile()` reads both scalar identity (`L10095`) and `assignments` (`L10095`), creating split truth after `MIG-0002` runs.
- **Required Fix (Claude)**: Synchronize or lock scalar `rank`/`fleet`/`base` edits once `MIG-0002` is `APPLIED` so changes flow through `YCrew.assign`.

### `S4-DEF-017` (`MEDIUM`) — `YRules.propose` permits unbounded concurrent open/approved `qualStates` for the same `(crewId, rule_id)`
- **Linked IDs**: `S4-TC-020`, `S4-CONTRACT-04`
- **Location**: `yforms_crew_ui_build.html` lines `9919–9920`, `9935`
- **Evidence**: Repeated calls to `YRules.propose(cid, ruleId, ...)` create duplicate active proposals without closing or rejecting prior open/approved entries for the same `(subject_ref.id, rule_id)`.
- **Required Fix (Claude)**: Enforce single active proposal/qualification state per `(subject_ref.id, rule_id)` or require explicit supersession on approval.

### `S4-DEF-018` (`LOW`) — `addTrainingEvidence` / `addEvidence` accept inline `data:*;base64,` payloads inside `document_ref`
- **Linked IDs**: `S4-TC-031`, `S4-CONTRACT-05`, `S4-RISK-009`
- **Location**: `yforms_crew_ui_build.html` lines `9825`, `10153`
- **Evidence**: Neither function checks length or rejects `data:` / base64 URI strings in `document_ref`, risking `localStorage` quota exhaustion (`>5 MiB`).
- **Required Fix (Claude)**: Reject inline base64 strings and enforce a reasonable max length (e.g. `<= 256` chars) on `document_ref`.

### `S4-DEF-019` (`HIGH` / Security Architecture) — Application-level-only RBAC, client-side `YExposed` `[REDACTED_HEX]` hashes, and unverified RTDB rules
- **Linked IDs**: `S4-TC-040`, `S4-CONTRACT-02`, `S4-CONTRACT-06`, `S4-RISK-003`
- **Location**: `yforms_crew_ui_build.html` lines `426`, `439–445`, `4493`, `9575` (`window.YExposed = [REDACTED_HEX]`), `9591` & `S4_CONTRACTS_FOR_GEMINI.md`
- **Evidence**: `S4-CONTRACT-06` explicitly states: *"Application-level only: there are no server-side rules in this repo."* `S4-CONTRACT-02` states Firebase RTDB paths and security rules are not documented and not verified live. Client-side credential verification and `YAccess` role flags can be bypassed in DevTools/localStorage by any client user with console access.
- **Required Fix (Claude)**: Provide and deploy real Firebase Auth + server-side database security rules before any pilot or production release, remove hardcoded client credential hashes (`YExposed`) / default passwords (`[REDACTED]`), and verify live rule rejections for revoked or unauthorized users.
