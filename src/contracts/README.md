# Interface Contracts (`src/contracts/`)

This directory defines **explicit boundaries** between independently developed modules and any future host integration.

## Compatibility Notice

No compatibility with the existing Y-FORMS production application is claimed. Until the actual Y-FORMS source files and interface definitions are provided, contracts in this directory are **workspace-local drafts** intended solely for isolated development and testing.

## Rules

- Keep contracts minimal, typed, and free of unverified airline policy or production assumptions.
- Mark unverified contracts with `status: 'draft-unverified'`.
- Record breaking changes and open questions in `docs/INTEGRATION_HANDOFF.md`.
