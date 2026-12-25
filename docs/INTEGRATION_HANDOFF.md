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
