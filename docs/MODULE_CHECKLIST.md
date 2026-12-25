# Module Development Checklist

Before submitting any module in `src/modules/` for review:

- [ ] Lives inside its own folder (`src/modules/<module-name>/`) with a local `README.md` or clear doc header.
- [ ] Declares inputs and outputs via explicit types in `src/contracts/`.
- [ ] Does not duplicate or assume unverified Y-FORMS application internals.
- [ ] Uses only synthetic fixtures marked `"_synthetic": true`.
- [ ] Includes independent tests under `tests/`.
- [ ] Passes `npm run lint`, `npm run build`, and `npm test`.
- [ ] Includes a completed `docs/INTEGRATION_HANDOFF.md` note listing open assumptions.
- [ ] Does not claim production compatibility without real upstream interface verification.
