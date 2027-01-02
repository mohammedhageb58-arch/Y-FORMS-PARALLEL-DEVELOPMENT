# S5 Training Planner
Isolated training-department planning demo. Fictional records only (`src/fixtures/s5.training-planner.synthetic.json`); contract in `src/contracts/s5-training-planner.contract.ts`; logic in `engine.ts` (single source, no JS/d.ts duplicate).

## Run
`npm install`, then `npm run dev`. The app has two tabs: Training Planner (default) and S8 Reporting (unchanged).

## Behaviour
- Week view (Mon–Sun, prev/next) and list view; filters: date range, course, instructor, status.
- Create / edit / cancel (with confirmation). Trainees are picked from the roster by ID; names are never turned into IDs.
- Live validation inside the form; Save is disabled while errors or conflicts exist. Instructor, room/device and trainee double-booking, capacity, time order, unknown IDs.
- Unscheduled requests (synthetic) and sessions without trainees are listed; "Plan" pre-fills a new session.
- Persists to `localStorage` (validated on load); "Reset demo data" restores the fixture.

## Boundaries
Overlap checks are scheduling warnings only. No Yemenia eligibility, licensing, duty/rest or qualification policy is implemented. `Completed` sessions still occupy their slot (configurable). Integration with production Y-FORMS is unverified; see `docs/INTEGRATION_HANDOFF.md`.

## Browser verification
`node tests/browser/s5-planner.browser.mjs [outDir]` drives the real entry (`src/main.tsx` → App → Training Planner and S8) in Chromium via Playwright. Without `BASE_URL` it bundles with esbuild and serves locally (unstyled); CI runs it against the styled `vite preview` build with `STYLED=1`. It writes `results.json` and screenshots. Workflow: `.github/workflows/s5-browser-verification.yml`.
