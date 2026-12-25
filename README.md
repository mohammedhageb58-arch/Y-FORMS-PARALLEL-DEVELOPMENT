# Y-FORMS-PARALLEL-DEVELOPMENT
Parallel AI development workspace for Y-FORMS. Google AI Studio component development, independent testing, and controlled integration with Claude.

## Workspace Purpose & Boundaries

This repository is an **isolated parallel-development workspace** for Y-FORMS Training Management components. It is **not** the production Y-FORMS application repository.

- **No production rebuild**: Do not recreate or replace the full Y-FORMS application here.
- **No invented rules**: Do not invent existing source code, business rules, or airline policies.
- **No secrets or real PII**: Keep this workspace free of credentials, API keys, and real crew personal data. Use synthetic fixtures only.
- **Unverified compatibility**: No compatibility with the existing Y-FORMS application is claimed until its actual interfaces and source files are provided and reconciled.

## Directory Structure

```text
.
├── docs/
│   ├── ARCHITECTURE_BOUNDARIES.md   # Workspace scope, non-goals, compatibility status
│   ├── INTEGRATION_HANDOFF.md       # Review & handoff template for Claude integration
│   └── MODULE_CHECKLIST.md          # Pre-review checklist for independent modules
├── src/
│   ├── contracts/
│   │   ├── README.md                # Contract rules and draft-unverified notice
│   │   └── module.contract.ts       # Neutral module boundary types
│   ├── fixtures/
│   │   ├── README.md                # Synthetic test data rules
│   │   └── synthetic.crew.example.json # Fictional placeholder fixture (.invalid emails)
│   ├── modules/
│   │   ├── README.md                # Isolated module conventions
│   │   └── _template/
│   │       └── index.ts             # Neutral starter module descriptor
│   ├── App.tsx                      # Minimal workspace overview shell
│   ├── index.css                    # Tailwind CSS entry
│   └── main.tsx                     # React entry point
├── tests/
│   ├── README.md                    # Test suite conventions
│   └── workspace-boundary.test.mjs  # Executable workspace boundary sanity tests
├── .env.example                     # Empty environment variable template
├── index.html                       # HTML entry point
├── metadata.json                    # App metadata
├── package.json                     # Dependencies and npm scripts
├── tsconfig.json                    # TypeScript configuration
└── vite.config.ts                   # Vite config (0.0.0.0:3000)
```

## Scripts

- `npm run dev` — Start the Vite development server on port `3000`.
- `npm run build` — Build the workspace shell with Vite.
- `npm run lint` — Type-check TypeScript files (`tsc --noEmit`).
- `npm test` — Run independent workspace tests via Node's built-in test runner (`node --test tests/*.test.mjs`).

## Review & Integration Workflow

1. Develop each component inside its own folder under `src/modules/<module-name>/`.
2. Define explicit draft interfaces in `src/contracts/` marked `'draft-unverified'`.
3. Test independently under `tests/` using synthetic fixtures from `src/fixtures/`.
4. Complete `docs/MODULE_CHECKLIST.md` and prepare notes using `docs/INTEGRATION_HANDOFF.md` for Claude review and controlled integration once real Y-FORMS interfaces are supplied.
