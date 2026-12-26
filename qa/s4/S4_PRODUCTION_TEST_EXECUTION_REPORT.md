# Y-FORMS Stage S4 — Production Test Execution Report (`S4-TC-001` – `S4-TC-040`)

- **Document ID**: `YFORMS-S4-EXEC-001`
- **Target Production Candidate**: `qa/s4/production/yforms_crew_ui_build.html` (10,338 lines, 1,376,338 bytes)
- **Candidate SHA-256 Verified**: `5182342935a97b30e80c3f4a7b5c61bed0f9fc8b61cdd39a40cfbf3410e90e9c` (**MATCH**)
- **Contract Reference**: `qa/s4/S4_CONTRACTS_FOR_GEMINI.md` — SHA-256 `16742d579224eae55d86c90b8c4252489e10c5fccfc2d8578200d5cebf5ebb1f` (**MATCH**)
- **Source Commit Verified by Owner/Claude**: `ab197c8545598139837886c17d7cfd5e428fa256` (`mohammedhageb58-arch/Y-FORMS-PARALLEL-DEVELOPMENT`, `main`)
- **QA Verdict**: **`NO-GO` FOR PRODUCTION** (See `S4_DEFECT_REGISTER.md`)
- **Baseline Fixture Tests (`tests/s4-fixture-integrity.test.mjs`)**: `16/16 PASSED` (preserved from prior baseline; not repeated)
- **Stage S5 Production Tests**: `0/42` (out of scope for S4 execution)

---

## 1. Execution Summary & Methodology

All **40** Stage S4 test cases (`S4-TC-001` through `S4-TC-040`) were evaluated against Claude's published single-file HTML candidate (`yforms_crew_ui_build.html`) and its accompanying `S4_CONTRACTS_FOR_GEMINI.md`.

- **Execution Harness**:
  1. **Dynamic Node.js `vm` Sandbox (`Dynamic VM`)**: Extracted production `<script>` modules (`load`/`save`/`logAudit` at lines `446–449`, `core-db` `863–929`, `yf-s2-core` `9576–9675`, `yf-s3-rules` `9769–9949`, `yf-s4-crew` `10036–10159`, `yf-s4-tasks` `10274–10336`) into an isolated synthetic `localStorage` sandbox and executed them directly with `SYN-*` synthetic inputs.
  2. **Static Line-Level Code Inspection (`Static Inspection`)**: Verified DOM/UI handlers (`L1148`, `L1232–1243`, `L10236–10252`, `L10331–10332`), RBAC boundaries, and absence of unimplemented features.
  3. **Contract Verification (`Contract NOT IMPLEMENTED`)**: Cross-checked explicit `NOT IMPLEMENTED` declarations in `S4_CONTRACTS_FOR_GEMINI.md`.
- **Environment Caveat**: `window.YTasks` (`L3511`) and `window.YAccess` (`L4493`) were stubbed inside the isolated Node `vm` harness because full browser DOM rendering (`Brain9` @ `L7338`, Firebase RTDB network listener) does not run natively in Node without a live browser/Firebase backend. Every finding where a stub was involved is noted explicitly.

### Overall Breakdown (`40 / 40` Evaluated; `0` Untested)

| Verdict | Count | Percentage | Meaning |
| :--- | :---: | :---: | :--- |
| **`PASS`** | **6** | 15.0% | Production implementation satisfies the test criteria via Dynamic VM and/or Static Inspection. |
| **`PARTIAL`** | **10** | 25.0% | Core workflow passes, but critical edge checks, UI hooks, or contract sub-requirements fail or are missing. |
| **`FAIL`** | **12** | 30.0% | Production code fails validation, integrity, sync, security, or behavioral expectations (concrete defect logged). |
| **`NOT_IMPLEMENTED`** | **12** | 30.0% | Capability is absent from production HTML and explicitly declared `NOT IMPLEMENTED` in `S4_CONTRACTS_FOR_GEMINI.md` (or omitted from validators). |
| **Untested** | **0** | 0.0% | Every planned S4 test case (`001–040`) was evaluated (`S4-TC-040` live Firebase RTDB execution is environment-blocked while contract/client checks failed). |
| **Total** | **40** | **100%** | — |

---

## 2. Detailed Test Execution Log (`S4-TC-001` – `S4-TC-040`)

### Domain 1 — Crew Identity, Creation, Editing & Lifecycle (`S4-TC-001` – `S4-TC-005`)

| Test ID | Title / Scenario | Method | Synthetic Input / Probe | Expected Result | Observed Result & Evidence | Verdict | Linked IDs |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| `S4-TC-001` | Create crew across families (`Flight`/`Cabin`/`Ground`) with optional license | Dynamic VM + Static | `YRank.ROLES`; `Store.add('crew', { staffId: 'SYN-901', rank: 'F/O', creds: [] })` | Distinct rank families mapped; license optional | `YRank.ROLES` = `["CAPT","F/O","F/A","PURS","F/D DISP","G/E ENG","OTHR"]`. `L1239` derives `Flight`/`Ground`/`Cabin`. Crew added cleanly without license. | **`PASS`** | `S4-CONTRACT-01` |
| `S4-TC-002` | Create ab-initio trainee (`licenseNo: null`, blank certs) | Dynamic VM + Static | `Store.add('crew', { staffId: 'SYN-904', rank: 'F/O', creds: [] })`; `YCrew.recordTraining` w/ empty `expiry` | Ab-initio profile + training record saved without expiry error | Crew creation with empty `creds`/`passport` succeeds; `recordTraining` accepts `expiry: ''` and derives `RECORDED`. | **`PASS`** | `S4-CONTRACT-01` |
| `S4-TC-003` | Re-hire linking `priorCrewId` / soft merge-archive | Contract + Static | Inspect `YCrew`, `YData`, crew schema | Explicit re-hire link (`priorCrewId`) or reversible soft merge | Absent. `S4-CONTRACT-01` verbatim: *"Soft merge/archive: NOT IMPLEMENTED for crew."* | **`NOT_IMPLEMENTED`** | `S4-CONTRACT-01` |
| `S4-TC-004` | Surrogate `id` + effective-dated `assignments` (`RANK` closes prior `RANK`; multi `AIRCRAFT_TYPE` stays open) | Dynamic VM | `YCrew.assign(cid,'RANK','F/O','2024-01-01')` then `'CAPT','2025-06-01'`; `assign` `SYN320` + `SYN330` | Surrogate `id` immutable; old `RANK` closed; both aircraft types open | Prior `F/O` closed (`to: "2025-06-01"`, `ended_by_assignment: true`); single open `RANK: ["CAPT"]`; multiple open types: `["SYN320","SYN330"]`. | **`PASS`** | `S4-CONTRACT-01`, `L10073` |
| `S4-TC-005` | Edit non-key fields preserves `id` & logs history without mutating unrelated fields | Dynamic VM + Static | `editAssignment`, `updateTraining`, crew form `L1239`, `L449`, `L9597` | Surrogate `id` preserved; complete tamper-evident audit | `id` preserved and `YData.history.append` fires, **but** UI form (`L1239`) silently drops `creds` lacking expiry (`L1243`), `STATE.audit` caps at 200 (`L449`), and history hash omits `actorName`/`role` (`L9597`). | **`PARTIAL`** | `S4-DEF-004`, `S4-DEF-012` |

### Domain 2 — Duplicate Prevention & Identity Integrity (`S4-TC-006` – `S4-TC-010`)

| Test ID | Title / Scenario | Method | Synthetic Input / Probe | Expected Result | Observed Result & Evidence | Verdict | Linked IDs |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| `S4-TC-006` | Duplicate `staffId` rejected across case, trim, and internal spaces | Dynamic VM | Base `'SYN-1001'`; test `'SYN-1001'`, `'  syn-1001  '`, `'SYN 1001'` vs `'SYN1001'` | All normalized variants blocked | `dupExact: true`, `dupNorm: true`, **but** `dupSpace: false` (`normSid` at `L10138` collapses spaces instead of stripping, failing `'SYN 1001'` vs `'SYN1001'`). | **`FAIL`** | `S4-DEF-008`, `L10138` |
| `S4-TC-007` | Duplicate `licenseNo` / `passport.no` blocked across crew | Static Inspection | Inspect `save` crew form at `L1232–1243` | Save blocked on duplicate passport or credential number | Only `staffIdTaken` blocks save (`L1232`). Duplicate `passport.no` / `creds[].no` (`L1237, L1243`) only emits a dismissible toast `"· Note: ... also on ..."` and **saves the duplicate**. | **`FAIL`** | `S4-DEF-009`, `L1237`, `L1243` |
| `S4-TC-008` | Duplicate case-insensitive `email` blocked | Static Inspection | Inspect crew schema & `L1232–1243`, `YCrew` | Email uniqueness enforced | No email uniqueness check or `emailTaken` validator exists in crew form or `YCrew`. | **`NOT_IMPLEMENTED`** | `S4-RISK-006` |
| `S4-TC-009` | Exact full name collision never auto-merges profiles | Dynamic VM + Static | `Store.add` two distinct crew with same name, distinct `staffId` | Distinct surrogate IDs created; no auto-merge | Confirmed at `L1232` & `L10138`: identity checks key strictly on `staffId`/`id`; no auto-merge logic exists. | **`PASS`** | `S4-CONTRACT-01` |
| `S4-TC-010` | Empty `licenseNo` / `staffId` does not cause false collision | Dynamic VM + Static | `YCrew.staffIdTaken('')`; `L1237` `.filter(x=>x.no)` | Empty fields ignored by dedup | `normSid('')` returns `''` so `if(!n) return null` (`L10138`); `L1237` filters out falsy `no`. | **`PASS`** | `L10138`, `L1237` |

### Domain 3 — Relationships, Ranks, Fleets, Dual Roles & Referential Integrity (`S4-TC-011` – `S4-TC-015`)

| Test ID | Title / Scenario | Method | Synthetic Input / Probe | Expected Result | Observed Result & Evidence | Verdict | Linked IDs |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| `S4-TC-011` | Dual-role / multi-base instructor (`TRI`/`DE`) across fleets/bases | Dynamic VM + Static | `YCrew.assign` `AIRCRAFT_TYPE` vs `BASE`/`FLEET` (`L10073`) | Multi-type AND multi-base/fleet capacity supported | Multi-`AIRCRAFT_TYPE` succeeds (`["SYN320","SYN330"]`), **but** `L10073` auto-closes all prior open `FLEET` and `BASE` assignments, blocking multi-base TRI/DE endorsements. | **`PARTIAL`** | `S4-RISK-019`, `L10073` |
| `S4-TC-012` | Time-bounded `RoleDelegation` (`startsAt` / `endsAt`) | Static Inspection | Inspect `YAccess`, `YCrew`, `YData.NEW` | Scoped temporary delegation object | Absent from data model and `YData.NEW`. | **`NOT_IMPLEMENTED`** | `S4-CONTRACT-06` |
| `S4-TC-013` | Aircraft `Type` vs. `Variant` & legacy alias mapping (`NEW-07`) | Contract + Static | Inspect `YCrew.addAircraftType` (`L10060–10062`) | Separate variant model & alias mapping | Only flat `aircraftTypes {code, name, fleet_code}` exists. `S4-CONTRACT-03`: *"Variants, alias mapping... NOT IMPLEMENTED."* | **`NOT_IMPLEMENTED`** | `S4-CONTRACT-03`, `S4-RISK-018` |
| `S4-TC-014` | Joint cross-department event creates isolated per-crew records | Static + Dynamic VM | `YCrew.recordTraining`, `deptName()` (`L9912`), `TRN::GROUP` (`L10320`) | Per-crew outcomes linked to shared cross-dept session | `recordTraining` isolates per `crew_id`, **but** `departments` is only a name lookup and there is no shared cross-dept session schema. | **`PARTIAL`** | `S4-CONTRACT-04` |
| `S4-TC-015` | Hard delete of referenced crew blocked by RI check | Dynamic VM + Static | `Store.add` crew `cid` -> add 4 assignments + 2 training -> `Store.remove('crew', cid)` (per `delCrew` `L1148`) | Delete blocked or refused while children exist | **Unblocked**: `Store.remove` (`L922`) & `delCrew` (`L1148`) delete the crew permanently, creating **6 orphaned child records** (`4 ORPHAN_ASSIGNMENT`, `2 ORPHAN_TRAINING` reported by `integrity()`). | **`FAIL`** | `S4-DEF-003`, `L1148`, `L922` |

### Domain 4 — Training Events, Qualifications, History & Edge Policies (`S4-TC-016` – `S4-TC-023`)

| Test ID | Title / Scenario | Method | Synthetic Input / Probe | Expected Result | Observed Result & Evidence | Verdict | Linked IDs |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| `S4-TC-016` | Pinned `rule_version`; retired rules excluded from active evaluation | Dynamic VM + Static | `saveRule('SYN.LPC.001')` -> `retireRule` -> inspect `currentRule`, `activeRules`, `evaluate` | Retired rule excluded from `currentRule`, `activeRules`, and `evaluate` | `reqInstances` stores `rule_version`, **but** `currentRule` has dead filter `r.status!=='RETIRED'\|\|true` (`L9800`), `activeRules` returns `RETIRED` (`L9801`), and `evaluate(cid)` still evaluated the retired rule (`evalCountAfterRetire: 1`). | **`PARTIAL`** | `S4-DEF-006`, `L9800`, `L9801` |
| `S4-TC-017` | Assessment/training correction creates `supersedesId` rather than overwriting | Contract + Static | Inspect `YCrew.updateTraining` (`L10145–10150`), `editAssignment` (`L10139–10144`) | Immutable history via `supersedesId` | `updateTraining` & `editAssignment` mutate live record fields in place via `YData.put`. `S4-CONTRACT-04`: *"Attempts, supersession pointers, parentBundleId... NOT IMPLEMENTED."* | **`FAIL`** | `S4-DEF-015`, `S4-CONTRACT-04` |
| `S4-TC-018` | Reject scalar `crew.rank`/`fleet` mutation bypassing assignment history | Static Inspection | Inspect `L1239`, `L10095`, `L10110` | Assignment history sole authoritative rank/fleet source | Legacy crew form (`L1239`) still writes scalar `rank`/`fleet`/`base` directly to `db.crew` without touching `assignments[]`, causing drift vs `MIG-0002` history. | **`FAIL`** | `S4-DEF-016`, `S4-RISK-014` |
| `S4-TC-019` | `expiryCalcMode` modes & early-renewal anchor math | Dynamic VM + Static | `YRules.computeExpiry` (`L9790–9794`); `YRules.isCal('2026-02-30')` | Explicit modes + Yemenia lapse brackets + auto training calc | `isCal` rejects `2026-02-30`/`2026-02-29`; `computeExpiry` supports 5 units + `KEEPS_ORIGINAL_ANCHOR`. **However**, `S4-CONTRACT-03` declares `expiryCalcMode, lapse brackets: NOT IMPLEMENTED`, and `YCrew.recordTraining` does not compute expiry automatically. | **`PARTIAL`** | `S4-CONTRACT-03`, `L9790–9794` |
| `S4-TC-020` | Prevent concurrent active `qualStates` for same `(crewId, rule_id)` | Static + Dynamic VM | Call `YRules.propose(cid, 'SYN.LPC.001', ...)` twice (`prop1`, `prop2`) (`L9919–9920`) | Second active/approved proposal for same key prevented | `propose` unconditionally appends a new `qualStates` doc (`id: uid()`) with no uniqueness check on `(subject_ref.id, rule_id)`. | **`FAIL`** | `S4-DEF-017`, `L9919–9920` |
| `S4-TC-021` | Partial-credit syllabus tracking & remote/e-learning evals | Contract + Static | Inspect `S4-CONTRACT-04` & `yf-s4-crew` | Syllabus module partial credit & eval metadata | Absent. `S4-CONTRACT-04`: *"Attempts, supersession pointers, parentBundleId, validity windows beyond completed/expiry: NOT IMPLEMENTED."* | **`NOT_IMPLEMENTED`** | `S4-CONTRACT-04` |
| `S4-TC-022` | Appeal `gradeLocked` blocks grade mutation (`NEW-16`) | Contract + Static | Inspect `S4-CONTRACT-06` & `yf-s3-rules`/`yf-s4-crew` | Immutable locked assessment during appeal | Absent. `S4-CONTRACT-06`: *"Grade lock and retention: NOT IMPLEMENTED."* | **`NOT_IMPLEMENTED`** | `S4-CONTRACT-06`, `S4-RISK-008` |
| `S4-TC-023` | Cooling-off / re-test lockout period (`GAP-POLICY-03`) | Contract + Static | Inspect `S4-CONTRACT-03`/`04` | Enforced cooldown + lapse bracket rules | Absent. `S4-CONTRACT-03` & `04`: lapse brackets/attempts `NOT IMPLEMENTED`; Yemenia policy unavailable. | **`NOT_IMPLEMENTED`** | `S4-CONTRACT-03`, `S4-RISK-010` |

### Domain 5 — Evidence, Attestations, SLA, CoI & Human Approval (`S4-TC-024` – `S4-TC-031`)

| Test ID | Title / Scenario | Method | Synthetic Input / Probe | Expected Result | Observed Result & Evidence | Verdict | Linked IDs |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| `S4-TC-024` | Training evidence workflow (`RECORDED` -> `EVIDENCE_PENDING` -> `VERIFIED` / `REJECTED`) | Dynamic VM + Static | `recordTraining` -> `addTrainingEvidence` -> `verifyEvidence('VERIFIED'/'REJECTED')` -> `statusOf` | Valid state machine + rule engine recognition + attestation types | `statusOf` cleanly moved `RECORDED -> EVIDENCE_PENDING -> VERIFIED` and `REJECTED` in VM, **but** `addTrainingEvidence` hardcodes `rule_id: ""` (`L10151`) so verified evidence is ignored by `YRules.evaluate`, `verE`/`rejE` has dead `YS4.refresh&&0` (`L10245`), and attestation modes are `NOT IMPLEMENTED`. | **`PARTIAL`** | `S4-DEF-011`, `S4-CONTRACT-05`, `L10151` |
| `S4-TC-025` | Confidential report / non-qualifying doc rejected as check evidence (`NEW-12`) | Contract + Static | Inspect `S4-CONTRACT-05` & `L10153` | Reject `isQualifyingEvidence: false` | Absent. `S4-CONTRACT-05`: *"isQualifyingEvidence, attestation modes... NOT IMPLEMENTED."* Any non-empty `document_ref` string is accepted (`L10153`). | **`NOT_IMPLEMENTED`** | `S4-CONTRACT-05`, `S4-RISK-007` |
| `S4-TC-026` | Unverified legacy evidence cannot auto-promote qualification (`S5 MISSING-16`) | Dynamic VM + Static | Inspect `L9874`, `L9942–9943`, `L10154` | Unverified legacy creds flagged; cannot silently qualify | `addTrainingEvidence` starts at `RECORDED` requiring human verification and `L9874` marks legacy fallback `supported:false`, **but** `demoRules` (`L9942–9943`) set `evidence:{required:false}`, letting unverified `crew.creds[]` mark `ELIGIBLE` on legacy rules! | **`PARTIAL`** | `S4-RISK-012`, `L9874`, `L9942` |
| `S4-TC-027` | Lost-record `replacement_statement` (`NEW-13`) preserves tombstone link | Contract + Static | Inspect `S4-CONTRACT-05` & `YData.tomb` (`L9607`) | Linked `replacesEvidenceId` attestation | Absent. `S4-CONTRACT-05`: *"attestation modes... NOT IMPLEMENTED."* No `replacesEvidenceId` schema exists. | **`NOT_IMPLEMENTED`** | `S4-CONTRACT-05`, `S4-RISK-020` |
| `S4-TC-028` | 72-hour verification SLA tracking/warning (`NEW-18`) | Contract + Static | Inspect `S4-CONTRACT-05` | `dueAt` + overdue SLA indicator | Absent. `S4-CONTRACT-05`: *"SLA fields... NOT IMPLEMENTED."* | **`NOT_IMPLEMENTED`** | `S4-CONTRACT-05` |
| `S4-TC-029` | Conflict-of-interest validator (`trainerId === examinerId` / relative) (`NEW-17`) | Contract + Static | Inspect `S4-CONTRACT-05` | Hard block when trainer == examiner | Absent. `S4-CONTRACT-05`: *"conflict-of-interest validator: NOT IMPLEMENTED."* | **`NOT_IMPLEMENTED`** | `S4-CONTRACT-05`, `S4-RISK-003` |
| `S4-TC-030` | Self-approval blocked & human approval required (`qualStates`) | Dynamic VM | `approverCfg()` default; `YRules.propose` then `YRules.approve(id, 'APPROVED', ...)` as same user `'u-1'` | Proposer denied self-approval by default | **Default config failed**: `approverCfg()` defaults `separate_proposer: false` (`L9923`), so `YRules.approve` returned **`{ ok: true }`** on self-approval! Only after explicit `setApprovers({ separate_proposer: true })` was self-approval blocked. | **`FAIL`** | `S4-DEF-007`, `L9923`, `L9934` |
| `S4-TC-031` | Block inline base64 payloads inside `localStorage` evidence fields | Static Inspection | Inspect `addTrainingEvidence` (`L10153`) & `addEvidence` (`L9825`) | Reject `data:*;base64,` and enforce size cap | No regex or size guard against base64 binary strings on `document_ref`; arbitrary MB strings can exhaust `localStorage` quota. | **`FAIL`** | `S4-DEF-018`, `S4-RISK-009` |

### Domain 6 — Migration, Compatibility, Sync Conflicts & Integrity (`S4-TC-032` – `S4-TC-037`)

| Test ID | Title / Scenario | Method | Synthetic Input / Probe | Expected Result | Observed Result & Evidence | Verdict | Linked IDs |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| `S4-TC-032` | Non-destructive `MIG-0002` derivation + snapshot + rollback (`unmigrate`) | Dynamic VM | 17 legacy crew -> `YCrew.migrate()` -> verify counts/hashes -> `unmigrate()` | `34` assignments & `86` training records derived; snapshot stored; crew unchanged; rollback tombstones derived rows | `after1: {assignments:34, trainingRecords:86}`, 2 snapshots stored with `snapshotSha` & read-back check, `origCrewCount: 17` preserved, `unmigrate` tombstoned all derived rows (`assignmentsLive: 0`, total `34`/`86` kept for audit). | **`PASS`** | `S4-CONTRACT-08`, `L10108–10133` |
| `S4-TC-033` | Quarantine corrupt `localStorage` JSON without silent wipe; reject bad dates/enums | Dynamic VM | Seed `localStorage['YPTRMS_V1'] = '{corrupt-json!!'`; call `load()`, then `Store._db()`, then `YDate.isCal` | Corrupt payload quarantined to backup key; auto-save blocked until recovery | `load()` (`L446`) silently returned `{}` with zero quarantine key and zero user warning; `Store._db()` reseeded `17` default crew — ready to overwrite raw corrupt storage on next save! (`YDate.isCal` properly rejected `2026-02-30` & `2026-02-29`). | **`FAIL`** | `S4-DEF-005`, `S4-RISK-001`, `L446` |
| `S4-TC-034` | Quota exhaustion (>5 MiB), orphan detection (`integrity`), & migration retry idempotency | Dynamic VM | Simulate `QuotaExceededError` on `save` (`L447`); run `MIG-0002` twice; inspect `integrity()` | Quota error surfaces cleanly without silent eviction; retry creates 0 dupes | `MIG-0002` retry idempotent (`ALREADY_APPLIED`, `34`/`86` unchanged) and `integrity()` detects orphans. **However**, `save()` (`L447`) silently deletes `YPTRMS_GH`, `YPTRMS_GH_CFG`, `YPTRMS_GH_CACHE` on first quota failure and returns `true` without notifying user! | **`PARTIAL`** | `S4-DEF-010`, `S4-RISK-009`, `L447` |
| `S4-TC-035` | `YData.mergeRemote` preserves equal-rev local state, logs accurate conflict, prevents LWW regression | Dynamic VM + Static | Equal-rev local (`SYN-LOCAL`) vs newer-ts remote (`SYN-REMOTE-LATER`); legacy `crew` merge | Equal-rev local kept; accurate conflict log; revoked/suspended never reverted | **CRITICAL DEFECT**: `newer(a,b)` (`L9617`) + `unionById` (`L9618`) caused equal-rev remote (`rev:1`, newer `updatedAt`) to **OVERWRITE local** (`eqRevWinnerName: "SYN-REMOTE-LATER"`) while falsely logging `"1 record(s) with equal revision but different content; local version kept, remote copy not applied"`. Legacy `crew` replaced wholesale (`["c_rem"]`) with zero revocation monotonicity. | **`FAIL`** | `S4-DEF-001`, `L9617–9621` |
| `S4-TC-036` | Hash-chain tamper detection, clock-skew, and multi-tab split-brain resilience | Dynamic VM + Static | Tamper `note`, `actorName`/`role`, and break `prevHash` in `db.history` -> `YData.history.verify()`; inspect `storage` listeners | All field tampering & chain breaks detected; cross-tab conflict protected | `verify()` caught `note` tamper (`tampered:["xjuuel2381qqd"]`), **but FAILED to detect `actorName`/`role` tamper (`vTamperUnhashed.tampered: []`)** (`L9597`), leaves `let prev=null` unused (`L9598`), lacks cross-tab `storage` conflict handler, and equal-rev clock skew triggers `S4-DEF-001`. | **`FAIL`** | `S4-DEF-002`, `L9597–9600` |
| `S4-TC-037` | External rostering dual-source expiry reconciliation (`AVIENT`, `NEW-15`) | Contract + Static | Inspect `yforms_crew_ui_build.html` & `S4_CONTRACTS_FOR_GEMINI.md` | Field-level source-of-record & divergence alerts | No external rostering adapter or reconciliation table exists in production HTML. | **`NOT_IMPLEMENTED`** | `S4-CONTRACT-02`, `S4-RISK-015` |

### Domain 7 — S4↔S5 Integration Boundary (`S4-TC-038` – `S4-TC-039`)

| Test ID | Title / Scenario | Method | Synthetic Input / Probe | Expected Result | Observed Result & Evidence | Verdict | Linked IDs |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| `S4-TC-038` | Deterministic `RULE::` fingerprints & `legacyCovers` dedup with S5 Task Generator | Dynamic VM (stub `YTasks`) + Static | `YS4.VERSION`, `YS4.legacyCovers`, inspect `L10289–10323` | Zero duplicate S5 tasks; no unintended cloud sync suppression | `YS4` (`S4.1`) registers `rulesEngineController` on `window.__ybExtraCTL` (`L10312`) with deterministic `RULE::<KIND>::...` keys and `legacyCovers` dedup (`PASS`), **but** `enrich()` toggles `window.__skipCloudPush=true` (`L10323`) and `Brain9`/`YTasks` (`L3511, L7338`) was stubbed in Node VM. | **`PARTIAL`** | `S4-DEF-014`, `L10323` |
| `S4-TC-039` | S5 Task statuses reflect `On Hold`/`Pending`/SLA/evidence/gradeLock | Dynamic VM (stub `YTasks`) + Static | `YS4.hold(id, 'SYN-reason')` -> `'On Hold'` -> `YS4.resume(id)` -> `'Pending'` | Hold/Resume audited; SLA & gradeLocked reflected; UI clean | `hold` (requires reason) & `resume` transitioned `Pending <-> On Hold` cleanly in VM, **but** SLA (`S4-CONTRACT-05`) & `gradeLocked` (`S4-CONTRACT-06`) are `NOT IMPLEMENTED`, `verE`/`rejE` has dead `YS4.refresh&&0` (`L10245`), and hold/end actions use blocking `window.prompt`/`alert` (`L10332, L10238`). Stage S5 stays `0/42`. | **`PARTIAL`** | `S4-DEF-011`, `S4-DEF-013`, `L10245`, `L10332` |

### Domain 8 — Server-Side Security & Access Control (`S4-TC-040`)

| Test ID | Title / Scenario | Method | Synthetic Input / Probe | Expected Result | Observed Result & Evidence | Verdict | Linked IDs |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| `S4-TC-040` | Server-side RTDB/Firebase rules deny offline-revoked approver & client role escalation | Contract + Dynamic VM + Static | Non-admin `'Staff'` with `YAccess.can('crew')=true` calls `YCrew.recordTraining` & `YCrew.put`; inspect `S4-CONTRACT-02`/`06` | Server-side RTDB enforcement; client cannot self-authorize `OFFICIAL` writes | **FAIL + Live RTDB BLOCKED**: `S4-CONTRACT-06` declares *"Application-level only: there are no server-side rules in this repo"* and `S4-CONTRACT-02` declares RTDB paths/rules *"NOT verified live"*. Dynamic VM further proved `YCrew.put` passes `{allow:true}` to `YData.put` (`L10055`), allowing non-admin `crew`-permitted users to write to `OFFICIAL` collection `evidence` (`L10154`), while client auth relies on `YExposed` `[REDACTED_HEX]` hashes & client role flags. | **`FAIL`** | `S4-DEF-010`, `S4-DEF-019`, `S4-CONTRACT-02`, `S4-CONTRACT-06` |

---

## 3. Handoff Status Checklist
- Production HTML candidate hash verified: **YES** (`5182342935a97b30e80c3f4a7b5c61bed0f9fc8b61cdd39a40cfbf3410e90e9c`)
- Production contracts hash verified: **YES** (`16742d579224eae55d86c90b8c4252489e10c5fccfc2d8578200d5cebf5ebb1f`)
- S4 production test cases executed/evaluated: **40 / 40** (`6 PASS`, `10 PARTIAL`, `12 FAIL`, `12 NOT_IMPLEMENTED`, `0 Untested`)
- Baseline fixture-integrity tests (`16/16`): **Preserved, not repeated**
- Stage S5 production tests: **`0/42` (untouched)**
