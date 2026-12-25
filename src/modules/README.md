# Modules (`src/modules/`)

This directory holds **isolated, independent components** developed for the Y-FORMS Training Management system.

## Rules

- Each module lives in its own subdirectory: `src/modules/<module-name>/`.
- Modules must remain standalone and depend only on declared contracts in `src/contracts/` and synthetic data in `src/fixtures/`.
- Do **not** rebuild the full Y-FORMS application here.
- Do **not** invent existing production source code, business rules, or airline policies.
- Any assumption about upstream behavior must be flagged in `docs/INTEGRATION_HANDOFF.md` for verification during review.
- Use `src/modules/_template/` as a neutral starting point for new modules.
