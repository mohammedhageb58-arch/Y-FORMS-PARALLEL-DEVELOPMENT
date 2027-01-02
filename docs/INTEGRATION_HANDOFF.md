# Integration Handoff Template (Claude Review)

Copy this checklist into a module's review note or pull request description before handing off work for review and controlled integration.

## Module Summary

- **Module path**: `src/modules/<module-name>/`
- **Purpose**: (1–2 sentences describing what the isolated module does)
- **Contract version / status**: `draft-unverified` (update only after verifying against real Y-FORMS interfaces)

## Public Interface & Dependencies

- Exported types/functions/components:
- Contracts referenced in `src/contracts/`:
- External dependencies added (if any):

## Synthetic Data & Security Check

- [ ] Uses only synthetic fixtures from `src/fixtures/` (no real crew PII)
- [ ] Contains no credentials, tokens, API keys, or secrets
- [ ] Contains no invented airline policies or unverified production business rules

## Verification Performed

- Build (`npm run build`):
- Typecheck/Lint (`npm run lint`):
- Tests (`npm test`):
- Manual preview checks (if applicable):

## Open Questions & Integration Risks

List every assumption that must be validated against the real Y-FORMS repository before integration:

1. _TBD — awaiting actual Y-FORMS interfaces and source files._

## S5 Training Planner (`src/modules/crew-planning/`) — remediation note

Status: candidate for independent verification; not accepted, not merged, no production integration claimed.

Open assumptions (all unverified against the real Y-FORMS repository):
1. Roster (courses, instructors, rooms/devices, trainees) and "planning requests" are synthetic. Real entity IDs and the upstream task/course contract are unknown; requests are NOT derived from any Yemenia requirement or validity rule.
2. Sessions are same-day (start < end); overnight sessions are rejected by design.
3. `Completed` sessions still occupy their slot (only `Cancelled` releases it). This is configurable via the `nonBlocking` argument of `findConflicts`; the intended Yemenia behaviour is undefined.
4. Persistence is browser `localStorage` (`yforms.s5.planner.v2`), validated on load; corrupt data falls back to demo data. No cloud/auth.
5. Conflict checks detect time/resource overlaps only; they never assess eligibility, duty/rest, validity or qualification.

Verification performed: see the remediation report (node tests executed; `npm run lint` / `npm run build` / browser UI run were BLOCKED in the authoring sandbox — no `node_modules`, no network).
