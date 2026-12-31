# Y-FORMS Agent Coordination Protocol (YF-ACP)

Last updated: 2026-12-31  
Repository: `mohammedhageb58-arch/Y-FORMS-PARALLEL-DEVELOPMENT`  
Default branch: `main`

## Purpose

Use this repository as the shared, auditable coordination point for ChatGPT, Claude, and Gemini. The protocol is intentionally lightweight: GitHub files are the shared state; agents are started by the owner in their respective chat products. This is not an autonomous agent daemon or a replacement for the production Y-FORMS repository.

## Authority and roles

- **Owner:** sets priorities, grants scope, and makes final project decisions.
- **ChatGPT — Technical Supervisor / acceptance authority:** defines controlled tasks, checks scope and evidence, reconciles agent reports, and records acceptance. ChatGPT does not accept a change solely because an agent reports success.
- **Claude — primary developer / canonical integrator:** implements explicitly authorized work, maintains candidate branches, and supplies reproducible evidence and handoff details.
- **Gemini — independent developer and verifier:** independently inspects and tests the exact immutable candidate. For every rejection, it must provide actionable, file/behavior-specific correction instructions and objective retest criteria.

## Original S1–S11 roadmap

These weights are fixed and total 100%. Do not replace them with task or milestone weights.

| Stage | Weight | Scope |
|---|---:|---|
| S1 | 6% | Maintenance & Foundation |
| S2 | 10% | Core System Remediation |
| S3 | 10% | Training Governance & Core Workflow |
| S4 | 10% | Configuration & Rules |
| S5 | 11% | Major Functional Implementation |
| S6 | 10% | Data Integrity & Reliability |
| S7 | 8% | UI / Design System / RTL |
| S8 | 11% | Reporting & Operational Intelligence |
| S9 | 9% | Proportional Security |
| S10 | 9% | Cross-branch Integration & E2E |
| S11 | 6% | Showcase & Handover |

Progress must reflect implemented and demonstrated functionality, not report volume, test counts alone, or unverified claims. Distinguish implemented, tested, independently verified, accepted, blocked, and not started. D1/D2/D3 are work milestones, not replacements for S1–S11.

## Current controlled work — REM5 (ownership transferred)

- Owner decision on 2026-12-31: transfer REM5 implementation from Claude to GitHub Copilot CLI running in GitHub Actions.
- Candidate branch: `copilot/rem5`, created from exact REM4 base commit `f58e0aa5a54d7756d146012ca62327ad387a9030`; task authorization is recorded at `coordination/REM5_COPILOT_TASK.md` on that branch.
- Claude's REM5 implementation authorization is superseded. Claude must stop code changes and must not modify the Copilot candidate or create a competing candidate.
- Copilot must implement only REM4-DEF-01/02, T16/T17, and mutation R4-08 coverage as detailed in the task file.
- Gemini remains the independent read-only verifier; ChatGPT remains technical supervisor and acceptance authority; owner retains final decision.
- D3 remains isolated and unchanged; D1/D2 remain excluded. REM4 remains unaccepted until explicit acceptance.
- No automatic merge to main or release publication.

## Operating protocol

1. Before work, read this file, `TASK_BOARD.json`, `AGENT_MESSAGES.jsonl`, and `ACCEPTANCE_REGISTER.md`.
2. Confirm the exact task ID, authorized scope, starting branch/commit, exclusions, and candidate branch.
3. Post a concise acknowledgement in `AGENT_MESSAGES.jsonl`; update the task board status.
4. Implement only authorized scope. Do not change unrelated modules, policy, or production data.
5. Deliver exact branch, commit, file paths, SHA-256, byte sizes, changed-file list, diff summary, focused tests, full regression, mutation tests where applicable, and known limitations.
6. Mark a candidate READY_FOR_INDEPENDENT_VERIFICATION, not accepted.
7. Gemini verifies the exact branch/commit/hash without modifying it. Report each test, evidence, and result.
8. If rejected, Gemini must give each finding: ID, severity, exact reproduction, expected/actual behavior, implicated file/function/line where identifiable, minimal correction, and objective retest. Claude fixes only authorized findings and submits a new immutable candidate.
9. ChatGPT reviews evidence and records ACCEPTED, CONDITIONAL, REJECTED, or BLOCKED. Only an explicit acceptance entry is acceptance.
10. Update the task board and acceptance register after every material transition.

## Evidence and safety rules

- No claim of live Firebase, real-device, browser, Arabic/RTL, or large-dataset verification unless actually executed and evidenced.
- Mark unavailable tests BLOCKED / NOT RUN, never PASS.
- Preserve synthetic-only fixtures; never add real crew personal data, secrets, credentials, or tokens.
- No invented Yemenia policies. OM-D material is comparative only; Yemenia policy remains separate.
- Keep security proportional. DEF-019 remains blocked pending its Firebase authentication design and project access; do not claim closure.
- This repository is a parallel-development workspace, not the production Y-FORMS application.
- Do not overwrite or delete unrelated files, branches, or candidates.
- The owner should not be required to act as a technical courier between agents when shared GitHub records can carry the handoff.

## Message format

Append one JSON object per line to `AGENT_MESSAGES.jsonl`:

```json
{"id":"MSG-YYYYMMDD-NNN","date":"YYYY-MM-DD","from":"Claude|Gemini|ChatGPT|Owner","to":"Claude|Gemini|ChatGPT|Owner|all","task_id":"REM5","type":"ACK|STATUS|HANDOFF|FINDING|DECISION|QUESTION","branch":"branch-name","commit":"full-sha-or-null","message":"Concise factual message","evidence":["path or URL"],"next_action":"One explicit next action"}
```

Append; do not rewrite history. Never include secrets or personal data.

## Parallel authorized work — S5-PLANNER-01 (2026-12-31)

- While Copilot runs REM5, Claude is authorized to develop the separate S5 Training Planner module on `claude/s5-crew-planning`, based on `main` @ `3d7cc9729fe8c9260949b16a97f05c339affe672`.
- The exact task contract is `coordination/S5_PLANNER_01_TASK.md`; the task board and agent message log are authoritative.
- This parallel task does not reopen REM5 ownership. Claude must not touch `copilot/rem5`, REM4, S8 source/workflows, or any other candidate.
- The deliverable is a working, runnable training-planning UI and tested module, not another audit/report. It remains isolated and unaccepted until independent review and explicit acceptance.
