# Y-FORMS Agent Automation — Prototype

Status: DESIGN / NOT ENABLED

This branch isolates the automation design from `main`, REM5, and all release candidates.

## Objective

Replace manual copy/paste handoffs with a GitHub-controlled cycle:

1. Read the owner-authorized task from the coordination files.
2. Start a developer agent in a fresh candidate branch.
3. Run the existing project tests and required task-specific tests.
4. Ask a separate model/agent to inspect the exact immutable candidate and evidence.
5. If rejected, turn each actionable finding into the next bounded remediation input.
6. Repeat for a small, explicit number of cycles.
7. Stop immediately on quota/authentication failure, missing task authorization, scope drift, repeated/no-progress failure, or retry limit.
8. Leave a pull request and evidence for human/ChatGPT acceptance. Never auto-merge or declare project acceptance.

## What is actually automatable for $0

- GitHub Actions orchestration and test execution: public repository runner usage is free under GitHub's current policy.
- Copilot CLI: can run non-interactively in GitHub Actions using a fine-grained token with Copilot Requests permission; usage is still limited by the user's Copilot entitlement/credits.
- Gemini CLI: supports headless JSON mode with a Gemini API key; Google AI Studio has a free tier subject to model-specific quotas and terms.
- GitHub is the durable queue, state store, event bus, and evidence archive.

Sources:
- https://docs.github.com/en/copilot/how-tos/copilot-cli/automate-copilot-cli/automate-with-actions
- https://docs.github.com/en/actions/tutorials/develop-agentic-workflows-in-github-actions
- https://github.com/google-gemini/gemini-cli/blob/main/docs/cli/headless.md
- https://ai.google.dev/gemini-api/docs/pricing

## Important limits / no false promises

- The Copilot iOS app itself does not become an unattended worker. The workflow invokes Copilot CLI in a GitHub Actions runner.
- Gemini web chat sessions are not woken; the workflow invokes Gemini CLI using a separate API credential and its free-tier quota.
- Claude web chat sessions are not woken. Claude Code automation requires a supported Claude Code credential (API key or eligible OAuth token); this is not assumed to be free or available.
- ChatGPT web sessions cannot be invoked as a background worker by GitHub Actions using a ChatGPT subscription. OpenAI API/Codex automation has separate credential and billing requirements.
- Therefore, the free baseline can automate Copilot + Gemini, not literally all existing chat sessions. Claude can be added only if a supported credential is available. ChatGPT remains the supervisor/release authority in this configuration.
- AI quotas are external and can change. A free-tier label does not mean unlimited inference.

## Guardrails

- Work only on a fresh automation candidate branch; never write to `main`, REM4, REM5, D3, or any branch under independent verification.
- Task scope must be explicit in `TASK_BOARD.json`; no agent may invent the next task.
- Use isolated developer and verifier jobs. The verifier must not have write permission to the candidate.
- Maximum 3 developer→verification cycles per run by default.
- Stop on auth/quota/rate-limit errors; do not silently fall back to paid models.
- Stop if the same finding recurs twice, if the diff exceeds the authorized paths, or if tests fail for unrelated/pre-existing reasons.
- Record every cycle, model, commit, diff hash, test output, verifier result, quota/auth failure and stop reason.
- PASS means candidate is ready for human acceptance, not accepted. No automatic merge to production.
- No secrets in prompts, logs, artifacts, commits, or agent-readable files.

## Current implementation state

This branch currently contains the design only. No workflow has been enabled and no secret is required yet. The next engineering step is a deliberately bounded proof-of-concept workflow, followed by a dry-run on a harmless synthetic task before it is allowed to read or act on REM5.
