# Test Suites (`tests/`)

This directory holds independent automated tests for workspace boundaries, contracts, and isolated modules.

## Running Tests

```bash
npm test
```

Tests use Node's built-in test runner (`node --test`) so suites remain lightweight and dependency-free.

## Conventions

- Keep tests deterministic and isolated—no network calls, no production services, and no real credentials.
- Use synthetic fixtures from `src/fixtures/` only.
- Name workspace/module test files `*.test.mjs` (or add a dedicated module test directory under `tests/`).
- Record test outcomes and known coverage gaps in `docs/INTEGRATION_HANDOFF.md` before review.
