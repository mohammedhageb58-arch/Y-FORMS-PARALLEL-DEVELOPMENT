# Y-FORMS Acceptance Register

Last updated: 2026-12-31

This register is the explicit record of acceptance decisions. A developer's completion claim, passing self-tests, or a verification report does not by itself constitute project acceptance.

| Work item | Candidate / reference | Current decision | Decision authority / next step |
|---|---|---|---|
| REM3 | Prior REM3 candidate | **REJECTED** | Gemini found residual Finding 3 defect. REM4 was authorized to address that residual finding. |
| REM4 | `claude/wpc-s8-rem4` @ `f58e0aa5a54d7756d146012ca62327ad387a9030`; `releases/wpc-rem4/yforms_wpc_rem4.html`; SHA-256 `50cae5699684bcbe286c206ccb0c52eb090cb0df94a261ecfae17e4439d10f9c` | **PENDING INDEPENDENT VERIFICATION — NOT ACCEPTED** | Gemini to verify the exact immutable candidate; ChatGPT/owner to decide after evidence review. |
| REM5 | Copilot candidate branch `copilot/rem5`, based on `f58e0aa5a54d7756d146012ca62327ad387a9030`; task `coordination/REM5_COPILOT_TASK.md` | **AUTHORIZED FOR COPILOT / NOT ACCEPTED** | Owner transferred implementation from Claude to Copilot on 2026-12-31. Copilot to implement bounded scope; Gemini to independently verify; ChatGPT to decide acceptance. |

## Decision rules

- **ACCEPTED:** explicit decision after reviewing candidate identity, source diff, test evidence, and limitations.
- **CONDITIONAL:** explicit decision with named outstanding conditions; not equivalent to unrestricted release approval.
- **REJECTED:** one or more material defects remain; each finding must include actionable correction instructions.
- **BLOCKED:** evidence or access is unavailable; do not report the blocked test as passed.
- **PENDING:** no final decision has been made.

## Update history

- 2026-12-31: Initialized register. REM3 remains rejected; REM4 remains pending verification; REM5 remains in progress and unaccepted.


## Verification update — 2026-12-31

- **REM4:** Gemini returned **CONDITIONAL PASS, NOT ACCEPTED**. Two Medium S8 defects remain: REM4-DEF-01 (resources.fss invalid crewId attribution) and REM4-DEF-02 (evidence_gaps.legacy matching without valid crew ID guard). Mutation R4-08 survived and is not equivalent. The 96/96 S8 result does not override these findings. 48 S2 regression tests are BLOCKED because the external baseline file is absent; other reported mismatches remain separately documented.
- **REM5:** Existing owner authorization explicitly covers REM4-DEF-01/02 and required tests T16/T17. Claude is directed to close only these two defects, add mutation coverage that kills R4-08, preserve the REM4 candidate, and submit a new immutable candidate for Gemini verification. D3 remains isolated; D1/D2 remain excluded.
- **Acceptance decision:** REM4 is **NOT ACCEPTED**. No release acceptance is implied by the conditional verification result.


## Ownership transfer — 2026-12-31

- Owner explicitly transferred REM5 implementation from Claude to GitHub Copilot CLI via GitHub Actions.
- Copilot candidate branch: `copilot/rem5`, created from the exact REM4 base commit `f58e0aa5a54d7756d146012ca62327ad387a9030`.
- Claude's REM5 implementation authorization is superseded; Claude must cease REM5 code changes and must not modify the Copilot candidate.
- Authorized scope remains unchanged: REM4-DEF-01/02, T16/T17, and mutation R4-08 coverage only.
- Gemini remains read-only verifier. REM5 remains **NOT ACCEPTED** pending candidate evidence and independent verification.
