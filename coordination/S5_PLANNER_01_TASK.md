# S5-PLANNER-01 — Functional Training Planner Module

**Owner:** GitHub Copilot (primary developer)  
**Status:** AUTHORIZED / READY FOR COPILOT  
**Branch:** `copilot/s5-training-planner`  
**Base:** `main` @ `3d7cc9729fe8c9260949b16a97f05c339affe672`  
**Stage:** S5 — Major Functional Implementation  
**Isolation:** This task is independent of REM5. Do not touch `copilot/rem5`, REM4, or any S8 source/workflow.

## Objective

Deliver a genuinely interactive, browser-runnable **Y-FORMS Training Planner** module. This is training-department planning (courses, classes, sessions, dates, instructors, crew trainees, and training resources), not an operational flight crew pairing/roster engine.

## Required user-visible behavior

1. Show a usable planning workspace with a date-range/week view and a clear list or board of planned sessions.
2. Allow a user to create/edit/cancel a training session and assign:
   - course/class,
   - training date and time,
   - instructor,
   - one or more crew trainees,
   - training room/device/resource.
3. Show live validation for schedule overlaps and resource/instructor/crew double-booking.
4. Show capacity and unassigned/unscheduled items; allow filtering by date, course, instructor, and status.
5. Display a clear session detail view with its planning status and linked entities.
6. Use fictional synthetic records only. Include a small, realistic demo dataset and meaningful empty states.
7. Persist changes locally for the demo if the existing workspace pattern supports it; otherwise use explicit in-memory state and document the limitation. Do not introduce cloud/auth changes.

## Rules and safety boundaries

- Do not invent Yemenia policy, licensing validity, duty/rest limits, regulatory minima, or automatic qualification decisions.
- Any scheduling constraints not explicitly defined in verified project contracts must be configurable or marked **Not configured**. A conflict checker may detect time/resource overlaps, but must not label a person legally eligible or compliant.
- Treat AIMS and other airline documents as comparative references only; do not copy another airline's policy as Yemenia policy.
- Keep this module isolated under `src/modules/crew-planning/`; declare explicit TypeScript contracts under `src/contracts/`; synthetic fixtures under `src/fixtures/`.
- Follow `src/modules/README.md`, `docs/ARCHITECTURE_BOUNDARIES.md`, and `docs/MODULE_CHECKLIST.md`.
- Do not edit REM4/REM5, S8, security rules, main production HTML, or unrelated modules.

## Acceptance evidence required

- Exact branch and full commit SHA.
- Changed file list and concise diff summary.
- `npm test`, `npm run lint`, and `npm run build` results.
- Focused tests for create/edit/cancel, overlaps, instructor/crew/resource conflicts, capacity, filters, and empty states.
- A runnable UI route/demo and screenshots or Playwright evidence demonstrating the actual interactions (not just a static mockup).
- SHA-256 and byte size for any built deliverable.
- Explicit limitations and any unverified upstream integration assumptions.
- Do not merge to main or claim production integration. Submit for independent review.

## First action

Read the coordination files and module conventions, inspect the existing contracts/fixtures and the S5 test plan, then implement this module on the assigned branch. Avoid spending the task on another planning report: the primary deliverable is working software. Claude's previous assignment is superseded; do not modify `claude/s5-crew-planning`.
