# S4 Synthetic Fixtures

**Status**: `unverified-placeholder` — strictly fictional QA fixtures for Y-FORMS Stage S4 (Crew & Training Records).  
**Production Compatibility**: **NOT VERIFIED** (`S4-CONTRACT-01` through `S4-CONTRACT-08` have not yet been supplied by Claude).

## Privacy & Isolation Guarantees

- Every JSON file carries `"_synthetic": true` and `"_compatibility": "unverified-placeholder"`.
- Every entity identifier uses the `SYN-*` prefix.
- Every email address uses a reserved RFC domain (`.invalid` or `.example`).
- Zero real personnel names, airline credentials, API keys, cloud project IDs, or production records appear anywhere in this directory.
- Storage references use placeholder `object://syn-bucket/...` or `snapshot://syn-...` URIs only.
- All OM-D citations (`NEW-01`–`NEW-17`) refer solely to comparative design patterns in `docs/OMD_ENGINEERING_QA_IMPLICATIONS.md`, never to Yemenia policy.

## Files

| File | Valid Controls | Negative Traps / Conflict Scenarios | Primary Coverage |
|---|---|---|---|
| `crew-identity.synthetic.json` | 11 crew across `flight_crew`, `cabin_crew`, `dispatch`, `ground`, dual-role/multi-base trainer (`NEW-04`), ab-initio, re-hire lineage, plus 1 `RoleDelegation` (`NEW-06`) | 6 traps (`SYN-TRAP-ID-001` to `006`) | Surrogate IDs, duplicate detection, transliteration no-automerge, soft-delete guard, null vs. empty license |
| `training-qualifications.synthetic.json` | 5 requirement definitions, 2 alias configs (`NEW-07`), 4 append-only events (`NEW-05`/`08`/`14`/`16`), 6 qualification windows across all expiry modes (`NEW-09`), 1 cooling-off lock (`NEW-10`/`17`) | 6 traps (`SYN-TRAP-TRN-001` to `006`) | Revision pinning, supersession chain, temporal history, remote eval guard, appeal grade-lock |
| `evidence-approvals.synthetic.json` | 6 evidence records (incl. tombstone & `awaiting_evidence` within `72h` SLA `NEW-11`, `authenticated_digital_id` `NEW-12`, `replacement_statement` `NEW-13`), 1 two-tier human approval (`NEW-17`) | 9 traps (`SYN-TRAP-EVD-001` to `009`) | Confidential report guard, CoI separation, self-approval block, human-approval gate, base64-in-localStorage guard |
| `migration-localstorage-legacy.synthetic.json` | Legacy v0 array, legacy v1 object, deterministic `legacyIdMap`, pre/post reconciliation counts | 9 traps (`SYN-TRAP-MIG-001` to `009`) | Corrupt JSON quarantine, calendar & DMY/MDY dates, orphans, quota breach, idempotency |
| `sync-conflict-scenarios.synthetic.json` | 10 conflict scenarios with explicit expected safe resolutions | `SYN-SYNC-001` to `010` | LWW regression, grade-lock unlock, clock skew, split-brain, partial batch, echo loop, `NEW-15` dual-source divergence, offline revocation, RBAC escalation |

## Automated Validation

These fixtures are validated locally (read-only) by `tests/s4-fixture-integrity.test.mjs` via `npm test`.  
Passing fixture-integrity tests **does not** mean production S4 code is tested or integrated.
