# Y-FORMS Stage S4 — Architecture, Contract & Migration Reconciliation

- **Document ID**: `YFORMS-S4-RECON-001`
- **Production HTML Candidate**: `qa/s4/production/yforms_crew_ui_build.html` (`5182342935a97b30e80c3f4a7b5c61bed0f9fc8b61cdd39a40cfbf3410e90e9c`)
- **Production Contracts**: `qa/s4/S4_CONTRACTS_FOR_GEMINI.md` (`16742d579224eae55d86c90b8c4252489e10c5fccfc2d8578200d5cebf5ebb1f`)
- **Scope Note**: Reconciles the pre-contract QA preparation (`S4_CREW_DATA_ARCHITECTURE_REVIEW.md`, `S4_MIGRATION_COMPATIBILITY_REVIEW.md`, `S4_TEST_PLAN.md`) with Claude's actual published implementation and `S4_CONTRACTS_FOR_GEMINI.md`. Stage S5 remains `0/42`.

---

## 1. Contract Numbering Crosswalk (`S4_TEST_PLAN.md` vs `S4_CONTRACTS_FOR_GEMINI.md`)

Claude grouped the delivered `S4-CONTRACT-01`–`08` topics slightly differently than our pre-contract test plan placeholders. Both remain traceable via this crosswalk:

| Contract ID | Delivered Topic (`S4_CONTRACTS_FOR_GEMINI.md`) | Pre-Contract Topic (`S4_TEST_PLAN.md`) |
| :--- | :--- | :--- |
| `S4-CONTRACT-01` | Crew Identity & Assignment | Identity, creation/edit, dedup, hard delete |
| `S4-CONTRACT-02` | Storage & Persistence (`localStorage` + RTDB) | Relationships, assignments, variants, delegation, hard delete |
| `S4-CONTRACT-03` | Fleet, Aircraft Type & Requirement Catalog | Training events, quals, history, expiry modes, cooling-off, grade-lock |
| `S4-CONTRACT-04` | Training Event, Qualification & History | Evidence, attestation, SLA, CoI, human approval |
| `S4-CONTRACT-05` | Evidence, Attestation & Approval | Migration, `localStorage` quarantine/quota, idempotency |
| `S4-CONTRACT-06` | RBAC, Audit & Retention | RBAC, audit, grade-lock, approval boundaries |
| `S4-CONTRACT-07` | Time, Clock & IDs | Sync conflict, LWW, clock skew, external rostering |
| `S4-CONTRACT-08` | Migration (`MIG-0001`/`0002`) & Task Generator (`YS4`) | Task Generator integration & external rostering |

---

## 2. Verbatim Contract Declarations Preserved (`NOT IMPLEMENTED`)

Per assignment governance, every `NOT IMPLEMENTED` declaration in `S4_CONTRACTS_FOR_GEMINI.md` is preserved verbatim and never marked `PASS`:

1. **`S4-CONTRACT-01`**: *"Soft merge/archive: NOT IMPLEMENTED for crew. New collections use tombstones (deletedAt) and are never hard-deleted."*
   - **Reconciliation**: Confirmed in `yforms_crew_ui_build.html`. Legacy `crew` uses hard delete (`delCrew` `L1148` -> `Store.remove` `L922`), producing `S4-DEF-003`; new collections use `YData.tomb` (`L9607`).
2. **`S4-CONTRACT-02`**: *"Exact RTDB paths and security rules are NOT documented here and NOT verified live."*
   - **Reconciliation**: Confirmed. RTDB paths/rules are absent from the local single-file HTML bundle and remain unverified live (`S4-TC-040`). Also reconciled `YData.mergeRemote` (`L9617–9621`), uncovering `S4-DEF-001`.
3. **`S4-CONTRACT-03`**: *"Variants, alias mapping, policy revision fields, expiryCalcMode, lapse brackets, retention rules: NOT IMPLEMENTED (no Yemenia policy is available; rule intervals are configured per rule in S3 with a basis, never defaulted)."*
   - **Reconciliation**: Confirmed (`S4-TC-013`, `S4-TC-019`, `S4-TC-023`). Note `YRules.computeExpiry` (`L9790–9794`) implements 5 interval units + `KEEPS_ORIGINAL_ANCHOR` early renewal, and `aircraftTypes` covers flat types (`L10060–10062`), while `currentRule` (`L9800`) has a dead `||true` filter (`S4-DEF-006`).
4. **`S4-CONTRACT-04`**: *"Attempts, supersession pointers, parentBundleId, validity windows beyond completed/expiry: NOT IMPLEMENTED. Qualification proposals: db.qualStates[] (engine proposes, a human approves)."* / *"Training records are read by the rules engine only as an unsupported legacy source (latest expiry among crew credentials and training records of the same name)."*
   - **Reconciliation**: Confirmed (`S4-TC-017`, `S4-TC-021`, `S4-TC-026`, `L9874`, `L10151`). Training evidence attaches with `rule_id: ""`, isolating it from `YRules.evaluate()`.
5. **`S4-CONTRACT-05`**: *"isQualifyingEvidence, attestation modes, SLA fields, conflict-of-interest validator: NOT IMPLEMENTED."*
   - **Reconciliation**: Confirmed (`S4-TC-025`, `S4-TC-027`, `S4-TC-028`, `S4-TC-029`). Furthermore, `approverCfg()` defaults `separate_proposer: false` (`L9923`), enabling self-approval (`S4-DEF-007`).
6. **`S4-CONTRACT-06`**: *"Application-level only: there are no server-side rules in this repo."* / *"Grade lock and retention: NOT IMPLEMENTED."*
   - **Reconciliation**: Confirmed (`S4-TC-022`, `S4-TC-040`). In addition, `YCrew.put` passes `{allow:true}` to `YData.put` (`L10055`), bypassing `OFFICIAL` admin guards (`S4-DEF-004`), and `YData.history.verify()` skips `actorName`/`role` & `prev` linking (`S4-DEF-002`).
7. **`S4-CONTRACT-07`**: No timezone conversion layer (`YYYY-MM-DD` strings); random base-36 IDs (`uid()` at `L869`, `L9582`), no ULIDs.
   - **Reconciliation**: Confirmed. `YDate.isCal` (`YRules.isCal`) accurately rejects invalid calendar dates like `2026-02-30` and `2026-02-29` (`PASS` in Dynamic VM).
8. **`S4-CONTRACT-08`**: *"No shadow or cutover flag exists."*
   - **Reconciliation**: Confirmed (`S4-TC-038`, `S4-TC-039`). Integration runs via `YS4` (`S4.1`, `L10274–10334`) pushing `rulesEngineController` to `window.__ybExtraCTL`.

---

## 3. Data Architecture Reconciliation

- **Collections Verified (`YData.NEW` after `YCrew` load)**:
  `departments`, `rules`, `programmes`, `reqInstances`, `evidence`, `qualStates`, `restrictions`, `formTemplates`, `formRevisions`, `orgConfig`, `history`, `migrations`, `assignments`, `trainingRecords`, `aircraftTypes`.
- **Rank & Family Coverage (`YRank.ROLES`)**:
  `["CAPT", "F/O", "F/A", "PURS", "F/D DISP", "G/E ENG", "OTHR"]` — covers Flight Deck, Cabin, Dispatch, Ground Engineering, and Other; maps to legacy UI `group` (`Flight`/`Ground`/`Cabin`) at `L1239`.
- **Assignment Multiplicity (`L10065–10076`)**:
  - `RANK`, `FLEET`, `BASE`: enforced single open record via auto-closure (`ended_by_assignment: true`). Good for active Rank, **but** prevents multi-base `TRI`/`DE` endorsements (`S4-TC-011`).
  - `AIRCRAFT_TYPE`: allows multiple simultaneous open assignments (`openTypes: ["SYN320","SYN330"]` verified in VM).
- **Split-Truth Architectural Gaps**:
  1. Legacy crew UI form (`L1239`) continues mutating scalar `c.rank`, `c.fleet`, `c.base`, and `c.creds[]` directly in `db.crew`, creating divergence after `MIG-0002` derives `assignments[]` and `trainingRecords[]` (`S4-DEF-016`).
  2. `YCrew.addTrainingEvidence` (`L10154`) sets `rule_id: ""` so verified training evidence does not flow into `YRules.evaluate()` (`S4-DEF-011`).
  3. Hard delete `delCrew` (`L1148`) removes `crew` entries while leaving child `assignments`, `trainingRecords`, `evidence`, and `qualStates` orphaned (`S4-DEF-003`).

---

## 4. Migration (`MIG-0001` / `MIG-0002`) & Sync Reconciliation

| Dimension | Pre-Contract Expectation | Observed Production Reality (Dynamic VM + Static) | Status |
| :--- | :--- | :--- | :---: |
| **`MIG-0002` Non-Destructive Derivation** | Preserve legacy `crew` counts & checksums | 17 legacy crew -> `34` assignments & `86` training records derived; `crewHash` and `legacyOthers` checksums matched identically; `origCrewCount: 17` untouched. | **MATCH** |
| **Snapshot & Idempotency** | Pre-migration snapshot w/ hash + idempotent retry | Snapshot saved to `YFORMS_MIGRATION_SNAPSHOT_S4_*` with read-back check & `snapshotSha`; 2nd run returns `ALREADY_APPLIED` (`0` dupes). | **MATCH** |
| **Reversible Rollback (`unmigrate`)** | Soft tombstone derived records only | `unmigrate()` tombstones all derived rows (`assignmentsLive: 0`, total `34`/`86` preserved for audit; `crewCount: 17` intact). | **MATCH** |
| **Corrupt `localStorage` Handling (`L446`)** | Quarantine raw string & block overwrite | `load()` returns `{}` silently, reseeds 17 crew on `_db()`, and risks overwriting corrupt data (`S4-DEF-005`). | **GAP (`FAIL`)** |
| **Quota Exhaustion (`L447`)** | Surface explicit error cleanly | First failure **silently deletes** `YPTRMS_GH*` keys and returns `true` (`S4-DEF-010`). | **GAP (`FAIL`)** |
| **Remote Conflict Merge (`L9617–9621`)** | Equal-rev conflict keeps local & never regresses revocations | Equal-rev newer timestamp **overwrites local** while falsely logging local kept; legacy `crew` replaced wholesale (`S4-DEF-001`). | **GAP (`CRITICAL`)** |
| **Hash Chain Tamper Check (`L9597–9600`)** | Detect tampering across all fields & chain order | Detects `note` tamper, **misses** `actorName`/`role` tamper; `prev` unused (`S4-DEF-002`). | **GAP (`CRITICAL`)** |

---

## 5. Priority Recommendations for Claude Before Cutover

1. **Fix `YData.mergeRemote` (`L9617–9621`) immediately** so equal-revision conflicts never silently overwrite local state (and align conflict log wording with actual behavior), plus protect `crew` and status revocations from wholesale replacement.
2. **Harden `YData.history.verify()` (`L9597–9600`)** to include `actorName`, `role`, and contextual fields in SHA-256 and validate `prevHash` continuity.
3. **Replace hard crew deletion (`delCrew` `L1148` / `Store.remove` `L922`)** with referential-integrity blocking and soft archival.
4. **Tighten RBAC & server enforcement**: remove `{allow:true}` from generic `YCrew.put` (`L10055`), default `separate_proposer: true` (`L9923`), remove `||true` from `currentRule` (`L9800`), remove hardcoded client hashes/passwords (`YExposed` `[REDACTED_HEX]`), and deploy/document real server-side Firebase rules.
5. **Fix `load()` corrupt JSON quarantine (`L446`) and `save()` silent `YPTRMS_GH*` eviction (`L447`)**, plus remove `&&0` dead no-op on `YS4.refresh` (`L10245`) and replace native `prompt`/`alert`/`confirm` (`L10238, L10245, L10332`).
