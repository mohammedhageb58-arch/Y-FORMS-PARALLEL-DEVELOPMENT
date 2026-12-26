# Y-FORMS Stage S4 — Updated Production Risk Register

- **Document ID**: `YFORMS-S4-RISK-002`
- **Target Baseline**: Updated from `S4_RISK_REGISTER.md` (`S4-RISK-001` – `S4-RISK-020`) using empirical inspection & Dynamic VM verification against `qa/s4/production/yforms_crew_ui_build.html` (`5182342935a97b30e80c3f4a7b5c61bed0f9fc8b61cdd39a40cfbf3410e90e9c`) and `qa/s4/S4_CONTRACTS_FOR_GEMINI.md`.
- **Note on Preserved Baseline IDs**: All 20 original risk IDs (`S4-RISK-001`–`S4-RISK-020`) retain their exact IDs and are re-scored cleanly against production evidence, followed by **3 newly discovered production risks (`S4-RISK-021`–`S4-RISK-023`)**.

---

## 1. Reconciled Baseline Risks (`S4-RISK-001` – `S4-RISK-020`)

| Risk ID | Title | Pre-Contract Severity | Post-Inspection Severity | Status Against Candidate | Empirical Production Evidence / Defect Link |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `S4-RISK-001` | Corrupt `localStorage` silent wipe | `CRITICAL` | **`CRITICAL`** | **`MATERIALIZED`** | `L446` `load()` silently catches parse error and returns `{}` without quarantining raw `YPTRMS_V1`; reseeds 17 crew (`S4-DEF-005`, `S4-TC-033`). |
| `S4-RISK-002` | Offline LWW overwrite restores revoked/suspended status | `CRITICAL` | **`CRITICAL`** | **`MATERIALIZED`** | `L9617–9621` equal-rev remote newer timestamp overwrites local while falsely logging local kept; legacy `crew` replaced wholesale (`S4-DEF-001`, `S4-TC-035`). |
| `S4-RISK-003` | Client-only approval / CoI bypass | `CRITICAL` | **`CRITICAL`** | **`MATERIALIZED`** | Zero server-side rules (`S4-CONTRACT-06`); `YCrew.put` passes `{allow:true}` (`L10055`, `S4-DEF-004`); default `separate_proposer: false` allows self-approval (`L9923`, `S4-DEF-007`); CoI `NOT IMPLEMENTED`. |
| `S4-RISK-004` | Destructive migration without snapshot/delta guard | `CRITICAL` | **`LOW`** | **`MITIGATED (LOCAL)`** | `MIG-0002` (`L10108–10133`) takes read-back verified snapshot + SHA-256, preserves 17 crew hashes identically, and `unmigrate` tombstones derived rows (`S4-TC-032`). *(Cross-device RTDB rollback remains unverified.)* |
| `S4-RISK-005` | Hard delete destroys audit trail & orphans evidence | `CRITICAL` | **`CRITICAL`** | **`MATERIALIZED`** | `delCrew` (`L1148`) / `Store.remove` (`L922`) permanently deletes referenced crew, creating 6 orphans in VM (`S4-DEF-003`, `S4-TC-015`). |
| `S4-RISK-006` | Duplicate crew identity / unsafe auto-merge | `HIGH` | **`HIGH`** | **`PARTIALLY MITIGATED`** | Auto-merge absent (`S4-TC-009` PASS); exact/case/trim `staffId` blocked (`L10138`). **However**, `normSid` fails space collapse `"SYN 1001"` vs `"SYN1001"` (`S4-DEF-008`), passport/cred dupes only toast & save (`S4-DEF-009`), and email dedup is absent. |
| `S4-RISK-007` | Non-qualifying doc accepted as qualification evidence | `HIGH` | **`HIGH`** | **`OPEN — NOT IMPLEMENTED`** | `S4-CONTRACT-05`: `isQualifyingEvidence` & attestation modes `NOT IMPLEMENTED`; `L10153` accepts any non-empty `document_ref` (`S4-TC-025`). |
| `S4-RISK-008` | Appeal grade-lock overwrite | `HIGH` | **`HIGH`** | **`OPEN — NOT IMPLEMENTED`** | `S4-CONTRACT-06`: Grade lock & retention `NOT IMPLEMENTED` (`S4-TC-022`); `updateTraining` edits in place (`S4-DEF-015`). |
| `S4-RISK-009` | `localStorage` quota exhaustion silent drop | `HIGH` | **`HIGH`** | **`MATERIALIZED`** | `L447` silently deletes `YPTRMS_GH*` keys on 1st `QuotaExceededError` and returns `true` (`S4-DEF-010`); `L10153` lacks base64/length guard (`S4-DEF-018`). |
| `S4-RISK-010` | Comparative OM-D rules hardcoded as Yemenia policy | `HIGH` | **`LOW`** | **`MITIGATED`** | `YRules` enforces `requirement.interval.basis` (`CONFIRMED`/`UNVERIFIED`/`SYNTHETIC`), tags synthetic rules `SYNTHETIC_DEMO`, and preserves `S4-CONTRACT-03` no-default policy (`S4-TC-023` stays `NOT_IMPLEMENTED`). |
| `S4-RISK-011` | Timezone / clock-skew shifts expiry dates or ordering | `HIGH` | **`HIGH`** | **`PARTIALLY MITIGATED`** | `YDate.isCal` & `YRules.computeExpiry` use date-only `YYYY-MM-DD` strings (`PASS`), **but** `newer(a,b)` (`L9617`) lets client clock skew win equal-rev sync conflicts (`S4-DEF-001`). |
| `S4-RISK-012` | Dual-run Task Generator duplicate tasks during migration | `HIGH` | **`MEDIUM`** | **`PARTIALLY MITIGATED`** | `YS4` uses deterministic `RULE::` fingerprints & `legacyCovers` (`S4-TC-038`), **but** `enrich()` toggles `window.__skipCloudPush=true` (`L10323`, `S4-DEF-014`) and `verE` has dead `YS4.refresh&&0` (`L10245`, `S4-DEF-011`). |
| `S4-RISK-013` | Multi-tab lost updates on local state | `MEDIUM` | **`HIGH`** | **`OPEN — UNMITIGATED`** | No cross-tab `storage` event listener detects concurrent tab edits to `YPTRMS_V1`; silent overwrite remains (`S4-TC-036`). |
| `S4-RISK-014` | Scalar rank/fleet/seat overwrites historical context | `HIGH` | **`MEDIUM`** | **`PARTIALLY MITIGATED`** | Effective-dated `assignments` exist (`S4-TC-004`), **but** legacy crew save (`L1239`) still mutates scalar `rank`/`fleet`/`base` directly on `db.crew` (`S4-DEF-016`, `S4-TC-018`). |
| `S4-RISK-015` | External rostering dual-source divergence (`NEW-15`) | `HIGH` | **`HIGH`** | **`OPEN — NOT IMPLEMENTED`** | No external rostering connector or reconciliation workflow exists (`S4-TC-037`). |
| `S4-RISK-016` | Non-idempotent migration creates duplicates on retry | `HIGH` | **`LOW`** | **`MITIGATED`** | `MIG-0002` checks `key` uniqueness, records `APPLIED` state, and verified 0 duplicates on retry in Dynamic VM (`S4-TC-032`, `S4-TC-034`). |
| `S4-RISK-017` | Unknown enum/schema drift silently coerced by old client | `MEDIUM` | **`MEDIUM`** | **`OPEN — PARTIAL`** | Validators reject unknown `KINDS`/`STATUSES`, **but** `YData.mergeRemote` overwrites legacy `crew` wholesale (`S4-DEF-001`) and `qualStates` allows unguarded status strings (`S4-TC-020`). |
| `S4-RISK-018` | Type vs. Variant terminology mismatch (`NEW-07`) | `MEDIUM` | **`MEDIUM`** | **`OPEN — NOT IMPLEMENTED`** | `S4-CONTRACT-03`: Variants and alias mapping `NOT IMPLEMENTED` (`S4-TC-013`). |
| `S4-RISK-019` | Dual-role / multi-base instructor SPOF blind spot (`NEW-04`) | `MEDIUM` | **`MEDIUM`** | **`MATERIALIZED (BASE)`** | `L10073` forces single open `BASE` & `FLEET` assignment, preventing multi-base TRI/DE modeling (`S4-TC-011`). |
| `S4-RISK-020` | Unbounded sync listeners & lost-record replacement overwrite | `MEDIUM` | **`MEDIUM`** | **`OPEN — PARTIAL`** | RTDB paths/listeners unverified live (`S4-CONTRACT-02`); `replacement_statement` (`replacesEvidenceId`) is `NOT IMPLEMENTED` (`S4-CONTRACT-05`, `S4-TC-027`). |

---

## 2. Newly Identified Production Risks (`S4-RISK-021` – `S4-RISK-023`)

| Risk ID | Title | Area | Likelihood | Impact | Severity | Production Finding | Mitigation Owner |
| :--- | :--- | :--- | :---: | :---: | :---: | :--- | :--- |
| `S4-RISK-021` | Tamperable history chain omits actor metadata & sequential link check | Audit / Integrity | High | Critical | **`CRITICAL`** | `YData.history.verify()` (`L9597–9600`) omits `actorName` & `role` from SHA-256 and declares unused `let prev=null` (`S4-DEF-002`). An attacker altering audit attribution passes `verify()` cleanly. | Claude |
| `S4-RISK-022` | Retired rules continue triggering evaluations & task generation | Rules Engine (`YRules`) | High | High | **`HIGH`** | Dead filter `r.status!=='RETIRED'\|\|true` (`L9800`) and unfiltered `activeRules()` (`L9801`) leave retired rules active in `evaluate()` (`S4-DEF-006`). | Claude |
| `S4-RISK-023` | Hardcoded client credentials/hashes (`YExposed`) & unguarded `{allow:true}` `OFFICIAL` writes | Security / Auth | High | High | **`HIGH`** | Client bundle holds hardcoded `[REDACTED_HEX]` credential checks (`L9575`), no server RTDB rules (`S4-CONTRACT-06`), and `YCrew.put` `{allow:true}` (`L10055`, `S4-DEF-004`, `S4-DEF-019`). | Claude |

---

## 3. Risk Posture Summary

| Severity | Baseline Count | Post-Inspection Count | Notes |
| :--- | :---: | :---: | :--- |
| **`CRITICAL`** | 5 | **5** | `004` mitigated locally; `021` added (`001, 002, 003, 005, 021` remain `CRITICAL`). |
| **`HIGH`** | 10 | **9** | `010` & `016` mitigated; `013` raised to `HIGH`; `022` & `023` added (`006–009, 011, 013, 015, 022, 023`). |
| **`MEDIUM`** | 5 | **7** | `012` & `014` lowered from `HIGH` to `MEDIUM` after partial mitigations verified (`012, 014, 017–020` + unverified RTDB sync). |
| **`LOW`** | 0 | **2** | `004` (local migration snapshot/rollback), `010` (synthetic basis labeling). |
| **Total** | **20** | **23** | **All `CRITICAL` and `HIGH` production risks require resolution before production cutover.** |
