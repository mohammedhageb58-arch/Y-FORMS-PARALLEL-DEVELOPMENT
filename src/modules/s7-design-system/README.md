# S7 design system (`src/modules/s7-design-system/`)

Reusable Y-FORMS tokens, components and demo screens. Isolated: imports only React and files inside this folder; no Firebase, no network, no other stage module.

- `styles/tokens.css` is the single source for colour, type, spacing, radius, hit-target and layout tokens (light and dark). Scoped to `.ys`.
- `styles/*.css` use logical properties only (`inline`/`block`/`start`/`end`), so one stylesheet serves LTR and RTL. Tests fail on `left`/`right`.
- `components/` Icon (directional icons mirror in RTL), Button, IconButton, Field, Switch, Segmented, Badge, Card, Avatar, DataTable (sortable, keyboard), Dialog (focus trap, Escape, focus restore), Menu/MenuButton (arrow keys), Toasts, Shell (sidebar / rail / tab bar, toolbar) and Workspace (content plus inspector: docked, slide-over, or bottom sheet).
- `screens/` Overview, Schedule (calendar), Directory (Finder style), Notices (Mail style), Tasks (Reminders style), Settings (System Settings style), Components (gallery).
- `i18n.ts` EN/AR dictionaries (parity-tested), Intl date/number formatting with Western or Arabic-Indic numerals. `calendar.ts` pure UTC date logic. `fixtures.ts` fictional data.
- Embedding: wrap in `<S7Provider>` and render `<Shell>` with your own screens, or use `<S7App/>`. Entry for the demo: `s7-design-system.html` → `src/s7-main.tsx` (added to the Vite build as a second page; the existing `index.html` entry and `src/App.tsx` are untouched).

Upstream interface boundary: screens read only `fixtures.ts`. To connect real data later, replace the provider state (sessions, notices, tasks, people) behind `useS7()`; no component reads storage or network.
Not a Yemenia policy source: the demo contains no qualification, validity, duty or approval rules.
