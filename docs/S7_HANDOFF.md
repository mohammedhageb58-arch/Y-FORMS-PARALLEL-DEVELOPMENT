# S7 UI / Design System / RTL: handoff (candidate for independent verification; not accepted)

Branch `claude/s7-design-system`, base `claude/t11-rc4-integration` @ `de9f70701b7c92a26f2d9cf2c34705425eae31a1`.

## Run it
- Standalone, no network: open `releases/s7-design-system/yforms-s7-design-system-demo.html` (add `?lang=ar` for Arabic; deep links `#/schedule`, `#/directory`, `#/notices`, `#/tasks`, `#/settings`, `#/components`).
- Dev: `npm install && npm run dev`, then `/s7-design-system.html`. Build: `npm run build` (emits `dist/s7-design-system.html` plus the existing app). Standalone file: `npm run build:s7`.

## Verify
- `npm test` (includes `tests/s7-design-system.test.mjs`: tokens and WCAG contrast, logical-properties lint, icon mirroring, EN/AR parity, calendar logic, boundaries, fixtures).
- `npm run lint`, `npm run build`.
- `npm run build:s7 && S7_HTML=releases/s7-design-system/yforms-s7-design-system-demo.html npm run test:s7-browser` (Playwright; 126 checks across desktop 1280, tablet 820, phone 390, EN and AR).

## Scope notes
Notes-style screen not built (Mail, Reminders, Calendar, Finder and System Settings patterns are). Fonts are system stacks (no web-font download). Calendar week start is a display preference (Settings > General), not a rule.
Boundaries kept: S4/S5/S8/T11 source, Firebase, auth, security and production HTML untouched. Changed shared files: `vite.config.ts` (second HTML entry), `package.json` (two scripts).
