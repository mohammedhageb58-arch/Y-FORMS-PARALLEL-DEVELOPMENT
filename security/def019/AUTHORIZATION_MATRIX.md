# DEF-019 — Role / permission authorization matrix (DRAFT, UNAPPROVED)

Status: **DRAFT — not an approved organisational matrix.** The grants below copy what the app's client-side access module (`YAccess`) grants today. They are a starting proposal for the organisation to approve or change; no job title is assumed to carry privileges beyond this table. The machine-readable source is `matrix.json`; `tools/gen_rules.js` generates `database.rules.json` from it so the two cannot drift.

Decisions already given (ChatGPT / owner): Firebase Authentication is the identity layer; the Firebase UID is the authoritative identity; default-deny; no database access for unauthenticated users; roles provisioned only by trusted administrative mechanisms; client-side role modification prohibited; rules enforce permissions server-side; audit history preserved; database-level isolation.

## 1. Roles x permissions (as proposed)

| Role (app label) | view | crew | sessions | comms | files | tasks | config | tests | users | audit | print | official |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| admin (Admin) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| tm (Manager) | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | — | ✔ | ✔ | — |
| staff (Staff) | ✔ | — | — | ✔ | ✔ | ✔ | — | — | — | — | ✔ | — |
| pilot (Pilot) | ✔ | — | — | — | — | — | — | — | — | — | — | — |
| inst (Instructor) | ✔ | — | — | — | ✔ | ✔ | — | ✔ | — | — | ✔ | — |
| examiner (Examiner) | ✔ | — | — | — | ✔ | ✔ | — | ✔ | — | — | ✔ | — |
| cama (CAMA (Civil Aviation Authority for Yemen)) | ✔ | — | — | — | — | — | — | — | — | ✔ | ✔ | — |
| ro (Read-Only / Auditor) | ✔ | — | — | — | — | — | — | — | — | ✔ | ✔ | — |

`official` is a new permission key. Today the app checks "is Administrator" for official rule/qualification records; a named permission lets the organisation decide who holds it. Proposed holder: `admin` only.

## 2. Collections: who may read and write
Read/write permission follows the app's existing `COL` mapping (`crew`→crew, `sessions`→sessions, `msgs/inbound/sent`→comms, `files/forms`→files, `tasks`→tasks, `managers`→users, `issued/tests/testResults`→tests; all others fall back to config, as in the app). `ANY_ACTIVE` write on `history`/`audit` means any active user may append an entry under their own UID.


| Collection | Mode | Read needs | Write needs | Hard delete |
|---|---|---|---|---|
| crew | standard | view | crew | denied |
| assignments | versioned | view | crew | denied |
| trainingRecords | versioned | view | crew | denied |
| sessions | standard | view | sessions | allowed with write perm |
| rosters | standard | view | config | allowed with write perm |
| msgs | standard | view | comms | allowed with write perm |
| inbound | standard | view | comms | allowed with write perm |
| sent | blob | view | comms | n/a (blob) |
| files | standard | view | files | allowed with write perm |
| forms | standard | view | files | allowed with write perm |
| tasks | standard | view | tasks | allowed with write perm |
| templates | standard | view | config | allowed with write perm |
| fleets | standard | view | config | allowed with write perm |
| rooms | standard | view | config | allowed with write perm |
| fss | standard | view | config | allowed with write perm |
| fssReqs | standard | view | config | allowed with write perm |
| contacts | standard | view | config | allowed with write perm |
| courses | standard | view | config | allowed with write perm |
| docTypes | standard | view | config | allowed with write perm |
| licenses | standard | view | config | allowed with write perm |
| venues | standard | view | config | allowed with write perm |
| departments | standard | view | config | allowed with write perm |
| aircraftTypes | standard | view | config | allowed with write perm |
| settings | blob | view | config | n/a (blob) |
| issued | standard | view | tests | denied |
| tests | standard | view | tests | denied |
| testResults | standard | view | tests | denied |
| managers | standard | users | users | denied |
| rules | official | view | official | denied |
| programmes | official | view | official | denied |
| reqInstances | official | view | official | denied |
| evidence | official | view | official | denied |
| qualStates | official | view | official | denied |
| restrictions | official | view | official | denied |
| formTemplates | official | view | official | denied |
| formRevisions | official | view | official | denied |
| orgConfig | official | view | official | denied |
| history | appendonly | audit | ANY_ACTIVE | denied |
| audit | appendonly | audit | ANY_ACTIVE | denied |
| migrations | appendonly | audit | official | denied |

Modes:
- **standard** — create/update with the write permission; stamped with `_by` (= caller UID) and `_at` (= server time); `id` must equal the key.
- **versioned** (`assignments`, `trainingRecords`) — no hard delete; once a record has `superseded_by` it is frozen (cannot be altered, un-superseded or removed). Matches the DEF-015 correction versions.
- **official** — written only with `official`; no hard delete.
- **appendonly** (`history`, `audit`, `migrations`) — create only; no update, no delete; history/audit entries must carry the caller's UID in `byUid`.
- **blob** (`settings`, `sent`) — object nodes written as a whole with the write permission and stamps.

## 3. Rules independent of role
- Root, `/authz/**` writes, `/yforms/v1/meta` writes and the legacy node `/yptrms_state` are closed to every client (read and write), administrators included.
- A request is "active" only if: signed in, the token carries a `role` claim, `/authz/users/<uid>/active` is `true`, and the server-side role equals the token role. A deactivated user, an unknown user or a stale/forged claim is denied everywhere; a role change or deactivation takes effect on the next request, not at token expiry.
- A user may read only their own `/authz/users/<uid>` record. Reads of the whole data tree are denied; clients read one collection at a time.
