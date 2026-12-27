# DEF-019 — Unresolved organisational authorization decisions
None of these are decided in the code. Each needs a named decision-maker at Yemenia / the project owner. The draft matrix does not settle them.

| ID | Decision needed | Why it matters | Draft behaviour (placeholder only) |
|---|---|---|---|
| D-1 | Approve, change or replace every grant in `matrix.json` (role × permission) | No job title is assumed to confer privilege | Copies the app's current client-side defaults; marked DRAFT_UNAPPROVED; production provisioning refuses an unapproved matrix |
| D-2 | Who may write official rule / qualification records (`official`) | Qualification status is an approval decision | Administrator only (the app's current check) |
| D-3 | Who may administer users and roles, and how many administrators; any dual control for creating an administrator | Role provisioning is the root of trust | Provisioning tool run by whoever holds Firebase Admin credentials; no dual control implemented |
| D-4 | Authentication provider and sign-in method (e.g. email/password, SSO), account-recovery process, MFA requirement | Selection is pending per ChatGPT | Rules are provider-neutral |
| D-5 | How Firebase accounts are tied to existing Staff IDs / crew records | Needed for accountability and for D-6 | `staffId` stored in `/authz/users/<uid>` only |
| D-6 | Whether pilots/crew may see only their own record, or all crew | Current app lets any viewer read all crew | All viewers read all crew (as today) |
| D-7 | Whether CAMA / external auditors get read access to everything or a subset, and how external accounts are vetted | External regulator accounts | Same grants as the app today (view, audit, print) |
| D-8 | Whether hard deletes are ever allowed for crew and training records; who may archive | Retention and accountability | Denied (archive/version instead); other business collections allow delete with the write permission |
| D-9 | Authorization and retention for media files (Supabase) and for exported reports | Outside Firebase rules | Not covered |
| D-10 | Retention period and who may read the audit log | Audit accountability | `audit` permission holders read; nobody deletes |
| D-11 | Role-change and deactivation procedure (who approves, how fast) | Orphaned access | `provision.js deactivate` revokes tokens; no approval workflow |
| D-12 | Whether instructors/examiners may write assessment results for their own trainees only | Least privilege | Any holder of `tests` may write any test record |
| D-13 | Production deployment authorization (who may deploy rules, change window, rollback owner) | Pending per ChatGPT | Nothing deployed |
