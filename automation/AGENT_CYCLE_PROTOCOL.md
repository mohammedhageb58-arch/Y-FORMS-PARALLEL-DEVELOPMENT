# Agent cycle protocol

## Roles

| Role | Worker | Authority |
|---|---|---|
| Developer | Copilot CLI in GitHub Actions | May edit only the authorized task paths on an isolated branch |
| Independent verifier | Gemini CLI in read-only/plan mode | May inspect source, tests, diff and evidence; cannot edit candidate |
| Optional developer/verifier | Claude Code CLI | Only after a supported credential is confirmed; never assume web chat access |
| Supervisor | ChatGPT | Reviews shared evidence and records final acceptance; not an unattended Actions worker |
| Owner | User | Authorizes scope and final release decisions |

## State machine

`QUEUED → DEVELOPING → TESTING → VERIFYING`

- Verification PASS: `READY_FOR_SUPERVISOR` (not ACCEPTED).
- Verification REJECT: `REMEDIATION_REQUIRED`, carrying structured finding IDs, file paths, reproduction, expected/actual, minimal fix, and retest.
- Auth/quota/rate limit: `PAUSED_QUOTA`.
- Missing credential/unsupported entitlement: `BLOCKED_CREDENTIAL`.
- Unrelated test failure, scope drift, same finding twice, or no code progress: `STOPPED_SAFE`.
- Maximum attempts reached: `PAUSED_RETRY_LIMIT`.

## Required structured verifier response

```json
{
  "verdict": "PASS | REJECT | BLOCKED",
  "candidate_commit": "full git SHA",
  "candidate_sha256": "sha256",
  "findings": [
    {
      "id": "stable-id",
      "severity": "critical | high | medium | low",
      "file": "path",
      "symbol_or_location": "function/line",
      "reproduction": "exact steps or test",
      "expected": "expected behavior",
      "actual": "observed behavior",
      "minimal_fix": "specific correction",
      "retest": "objective passing condition"
    }
  ],
  "tests": [{"command":"...", "result":"PASS | FAIL | BLOCKED", "evidence":"path"}],
  "scope_ok": true,
  "limitations": []
}
```

The controller must reject malformed output, mismatched candidate commit/hash, missing test evidence, or any scope violation. A textual claim of PASS is not enough.

## Cycle controller

1. Read and validate all four coordination files.
2. Select exactly one task with an explicit owner authorization and status that permits automation. For the initial proof-of-concept, use a synthetic task only.
3. Snapshot starting commit and authorized file allowlist.
4. Create a unique candidate branch.
5. Run developer with task prompt, task constraints, and no unrelated task history.
6. Check changed paths against allowlist; reject scope drift.
7. Run mandatory tests and save raw logs.
8. Freeze candidate commit and compute SHA-256 for each deliverable.
9. Run verifier on the frozen commit with read-only permissions.
10. Validate structured response and candidate identity.
11. On REJECT, append findings and return only those findings to developer for the next bounded cycle.
12. On PASS, create a draft PR and mark `READY_FOR_SUPERVISOR`.
13. On any quota/auth/rate-limit failure, stop and preserve all artifacts. Do not retry rapidly or switch to a paid engine.
14. Never auto-merge, edit protected candidate branches, or update acceptance register to ACCEPTED.

## First proof-of-concept acceptance

- Triggered manually; no scheduled or self-triggering loop initially.
- Runs on an isolated synthetic task that edits only a disposable test fixture.
- Demonstrates Copilot CLI headless execution and Gemini CLI headless verification.
- Shows one complete developer→test→verifier handoff.
- Demonstrates a deliberate rejection and one bounded remediation round.
- Demonstrates quota/auth failure stops safely.
- Leaves main and all REM branches untouched.
- Raw logs, run ID, commit hashes, and stop reason are inspectable.
- Only after this passes can the owner authorize a REM5 trial.
