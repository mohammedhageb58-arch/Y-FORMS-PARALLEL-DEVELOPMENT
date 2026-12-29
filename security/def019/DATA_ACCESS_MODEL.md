# DEF-019 — Firebase data-access model (proposal)

## Why the data layout must change
Today the app writes one whole-state JSON blob to `/yptrms_state.json` with no authentication, and that blob also carries the user table with password hashes (`auth`). Realtime Database rules cannot give different roles different write rights inside one blob, so least privilege is impossible on that layout. The rules therefore target a per-collection layout; the legacy node is closed.

## Layout (Realtime Database)
```
/authz/users/<uid>            {role, active, staffId, provisionedAt}   read: owner only · write: nobody (Admin SDK only)
/authz/rolePerms/<role>/<perm> boolean                               read: active users · write: nobody (Admin SDK only)
/yforms/v1/meta/...           schema version, migration markers       read: active · write: nobody
/yforms/v1/data/<collection>/<id>   one record per child (see AUTHORIZATION_MATRIX.md for modes)
/yptrms_state                 legacy open blob — closed (deny all) once migrated
```
Every record carries `id`, `_by` (writer UID) and `_at` (server timestamp, `ServerValue.TIMESTAMP`). History/audit entries also carry `byUid` and `action`. The app's local hash chain is kept inside the entries; rules cannot verify a hash chain.

## Identity and roles
- Firebase Auth issues the UID; the provider is **not yet selected** (see decisions). Rules depend only on `auth.uid` and the `role` custom claim, so any provider works.
- Roles are set only by `tools/provision.js` (Admin SDK: custom claim + `/authz/users/<uid>` + `/authz/rolePerms`). The browser cannot write `/authz/**`; there is no client-side role change path. The in-app role editor (`YAccess`) becomes display-only after migration.
- The role claim in the token must equal the server-side role, and the account must be `active`; this gives immediate effect for deactivation and role change.
- Permission grants are data (`/authz/rolePerms`), seeded from the approved `matrix.json`; changing the matrix is a provisioning action, not an app action.

## Accountability
`_by`/`_at` stamps are enforced on every write and cannot be forged (rules compare with `auth.uid` and `now`). History/audit are create-only. Corrections follow DEF-015: new version record; the previous version is frozen once superseded.

## Known limits (be explicit)
1. Rules cannot enforce per-field immutability on ordinary records or validate the history hash chain; a Cloud Function or server component would be needed (not designed here).
2. Record-level data validation is shape-only (`id`, stamps); business validation stays in the client and is not security.
3. The app is a browser-only application: the **client** still decides what to show. Rules are the enforcement point for data access; UI role hiding is convenience only.
4. Local `YPTRMS_V1` in localStorage remains readable by anyone with the device; cloud rules do not protect local data.
5. Per-user data isolation (for example, a pilot seeing only their own record) is **not** in this draft: the current app lets every viewer read all crew. If the organisation requires own-record-only access for pilots, the crew model needs a `staffId`↔UID link and extra rules (decision D-6).
6. Rules cannot rate-limit and do not replace App Check, quotas or abuse monitoring.
7. Binary media (Supabase) is outside Firebase rules and needs its own authorization decision (D-9).
8. Client integration (Firebase Auth sign-in, per-collection sync, stamping, token refresh, migration from the single blob) is **NOT STARTED** and is what actually makes the app work against these rules.
