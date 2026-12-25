# Architecture Boundaries

## Workspace Purpose

This repository (`Y-FORMS-PARALLEL-DEVELOPMENT`) is an **isolated parallel-development workspace** for Y-FORMS Training Management components. It is **not** the production Y-FORMS repository.

## In Scope

- Developing isolated, self-contained modules under `src/modules/`.
- Drafting explicit interface contracts under `src/contracts/`.
- Creating synthetic, fictional fixtures under `src/fixtures/`.
- Writing independent tests under `tests/`.
- Producing review and handoff documentation under `docs/`.

## Out of Scope

- Rebuilding or replacing the complete Y-FORMS application.
- Inventing production source code, business rules, or airline policies.
- Storing real crew personal data, operational records, credentials, or API keys.
- Claiming drop-in compatibility with production Y-FORMS prior to receiving its real source files and interfaces.

## Compatibility Status

**Status: Unverified / Pending Upstream Interfaces.**

No compatibility with the existing Y-FORMS application is claimed or implied until the actual production interfaces, schemas, and source files are provided and reconciled during review.
