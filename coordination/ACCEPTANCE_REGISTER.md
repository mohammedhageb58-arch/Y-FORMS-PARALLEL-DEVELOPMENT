# Y-FORMS Acceptance Register

Last updated: 2026-12-31

This register is the explicit record of acceptance decisions. A developer's completion claim, passing self-tests, or a verification report does not by itself constitute project acceptance.

| Work item | Candidate / reference | Current decision | Decision authority / next step |
|---|---|---|---|
| REM3 | Prior REM3 candidate | **REJECTED** | Gemini found residual Finding 3 defect. REM4 was authorized to address that residual finding. |
| REM4 | `claude/wpc-s8-rem4` @ `f58e0aa5a54d7756d146012ca62327ad387a9030`; `releases/wpc-rem4/yforms_wpc_rem4.html`; SHA-256 `50cae5699684bcbe286c206ccb0c52eb090cb0df94a261ecfae17e4439d10f9c` | **PENDING INDEPENDENT VERIFICATION — NOT ACCEPTED** | Gemini to verify the exact immutable candidate; ChatGPT/owner to decide after evidence review. |
| REM5 | Authorized starting point `claude/wpc-s8-rem4` @ `f58e0aa5a54d7756d146012ca62327ad387a9030` | **IN PROGRESS / NOT ACCEPTED** | Claude to implement only authorized REM5 scope and submit a new immutable candidate; Gemini to independently verify. |

## Decision rules

- **ACCEPTED:** explicit decision after reviewing candidate identity, source diff, test evidence, and limitations.
- **CONDITIONAL:** explicit decision with named outstanding conditions; not equivalent to unrestricted release approval.
- **REJECTED:** one or more material defects remain; each finding must include actionable correction instructions.
- **BLOCKED:** evidence or access is unavailable; do not report the blocked test as passed.
- **PENDING:** no final decision has been made.

## Update history

- 2026-12-31: Initialized register. REM3 remains rejected; REM4 remains pending verification; REM5 remains in progress and unaccepted.
