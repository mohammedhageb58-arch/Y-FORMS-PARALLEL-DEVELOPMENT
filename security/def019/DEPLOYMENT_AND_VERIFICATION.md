# DEF-019 — Deployment and independent verification procedure
**Nothing here has been deployed. No security acceptance is claimed.** Production deployment requires written authorization (D-13), an approved matrix (D-1) and a selected authentication provider (D-4).

## A. Verification (no live Firebase touched)
Requirements: Node, Java, Firebase CLI, and the npm packages in `package.json` (pin versions at install time). Use a demo project id (`demo-…`) so the emulator cannot reach production.
1. `node tools/gen_rules.js --check` — committed rules equal the output generated from `matrix.json`. (Run here: PASS.)
2. `node tests/sim_runner.js` — 777 cases against a purpose-built **simulated** evaluator. (Run here: 777 pass; see limits.)
3. `npm run test:emulator` — the same 777 cases against the Realtime Database emulator (positive and negative; per-case reset). **Not executed by the author.** The verifier must record the output verbatim. Any difference between steps 2 and 3 is a defect in the simulator or the rules and the emulator result wins.
4. Mutation check (recommended): weaken one rule, confirm step 3 fails; restore.
5. Review `matrix.json` and `UNRESOLVED_AUTHORIZATION_DECISIONS.md` with the organisation.

## B. Provisioning dry run on the emulator
`firebase emulators:start --only database` then `node tools/provision.js seed-roles --project demo-yforms --emulator --allow-draft` and `set-user …`. Confirm via an emulator-authenticated client that the role works and that a client write to `/authz/**` is rejected.

## C. Production sequence (only after authorizations; NOT performed)
1. Written authorization and approved matrix; set `status":"APPROVED"` and `approvedBy` in `matrix.json`; regenerate rules; re-run A.
2. Back up the live state (`/yptrms_state.json` export) and keep an offline copy.
3. Select the provider and create accounts for existing staff (owner decision D-4/D-5).
4. Deploy the **client** that signs in with Firebase Auth and uses the per-collection layout (NOT STARTED), plus a one-time authenticated migration from the blob, to a staging project first.
5. `node tools/provision.js seed-roles` then `set-user` for each account (production refuses an unapproved matrix).
6. Deploy rules (`firebase deploy --only database`) **after** step 4: the new rules close `/yptrms_state`, so the current app (unauthenticated whole-blob sync) stops syncing the moment they are live. Do not deploy rules before the client is ready.
7. Verify on staging with real accounts of each role (positive and negative), then production; record evidence.
8. Rollback: redeploy the previous rules file; restore the state export. Keep both until acceptance.

## D. What this does not prove
Rules logic only. Not tested: real Firebase Auth tokens/provider, custom-claim propagation delay, real devices, load, App Check, the client integration, media storage. Also verify that no API key or credential appears in any file of this package (none is required; `provision.js` uses Application Default Credentials).
