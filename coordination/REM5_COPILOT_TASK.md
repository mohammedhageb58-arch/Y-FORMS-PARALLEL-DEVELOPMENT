# REM5 — Copilot Implementation Authorization

**Owner decision:** On 2026-12-31, the owner explicitly transferred REM5 implementation from Claude to GitHub Copilot.

## Assignment and authority
- Developer: GitHub Copilot CLI running in GitHub Actions.
- Candidate branch: `copilot/rem5`.
- Exact base commit: `f58e0aa5a54d7756d146012ca62327ad387a9030` (the immutable REM4 starting point).
- Independent verifier: Gemini CLI, read-only.
- Technical supervisor / final acceptance authority: ChatGPT; project owner retains final decision.
- Claude's REM5 implementation authorization is superseded. Claude must stop REM5 code changes and must not edit this branch or create a competing REM5 candidate.

## Authorized scope — only these changes
1. **REM4-DEF-01:** In `source/src_v3/yf-s8.js`, guard `resources.fss` crew attribution with `okId(r.crewId)`. Invalid, missing, null, whitespace, and otherwise invalid crew references must produce `c_crew === ''`; valid crew IDs must still resolve correctly.
2. **T16:** Add focused tests covering mixed empty, whitespace, null, missing, literal `undefined`, and valid crew IDs. Prove invalid references remain unattributed and valid references resolve.
3. **REM4-DEF-02:** In `source/src_v3/yf-s8.js`, require `okId(c.id)` before legacy evidence matching for both credentials and course records.
4. **T17:** Add focused tests for literal `undefined` and missing-ID crew fixtures; verify `legacy.length` and `k_legacy` reflect the evidence gaps.
5. **Mutation R4-08:** Add/adjust mutation coverage so the mutation removing the DEF-01 guard is killed. Do not classify R4-08 as equivalent.

## Strict exclusions
- Do not change behavior outside these two defects and their tests/mutation coverage.
- Do not modify the immutable REM4 candidate, D3, D1, or D2.
- Do not change other S8 behavior, policy, UI, schema, Firebase behavior, or unrelated modules.
- Do not use real crew personal data, secrets, credentials, or tokens.
- Do not merge to `main`, publish a release, or overwrite any existing candidate.
- If a required test harness or dependency is unavailable, report BLOCKED with the exact reason; never invent a passing result.

## Required workflow
1. Read `coordination/MASTER_PLAN.md`, `coordination/TASK_BOARD.json`, `coordination/AGENT_MESSAGES.jsonl`, `coordination/ACCEPTANCE_REGISTER.md`, and this task file before editing.
2. Inspect the exact base commit and relevant source/tests. Do not infer implementation details from this task description alone.
3. Implement only the authorized scope on `copilot/rem5`.
4. Run T16, T17, R4-08, focused S8 suite, and available full regression. Report PASS/FAIL/BLOCKED separately with exact commands and raw results.
5. Produce a candidate HTML build only if the repository's existing build process supports it. Record exact path, SHA-256, and byte size.
6. Preserve the candidate as an immutable commit. Do not self-accept.
7. Gemini independently inspects the exact full commit SHA and candidate hash without modifying it. Every rejection must include finding ID, severity, exact reproduction, expected/actual behavior, implicated path/function, minimal correction, and retest criteria.
8. Stop after submitting the candidate and evidence. No automatic merge.

## Required handoff
- Full candidate branch and commit SHA.
- Exact changed paths and diff summary.
- Candidate HTML path, SHA-256, and byte size, if built.
- T16/T17 results; R4-08 mutation result; focused S8 and full regression results.
- Exact commands, raw logs/artifact paths, and PASS/FAIL/BLOCKED counts.
- Explicit limitations and tests not run.
- Gemini handoff identifying the exact immutable commit.

**Acceptance:** NOT ACCEPTED until independent verification is complete and ChatGPT records an explicit decision in the acceptance register.

<!-- Re-trigger after fixing the dependency installation step; implementation remains limited to the authorization above. -->
