# Unified RC4 + T11 (S8 crew-ID guards) — READY FOR INDEPENDENT VERIFICATION (not accepted)

Start: `copilot/s5-consolidated` @ `53cc388b816f82883d1eeeedfa33400f856dba66`. Original `releases/unified-rc4/yforms_unified_rc4.html` (SHA-256 `1be8b1c52678348e5046fe2dbe34efcd25e0ab8caa0d3ab50fa517c5528639c5`) is byte-identical and untouched.
New file: `releases/unified-rc4-t11/yforms_unified_rc4_t11.html`.

## Change (3 string substitutions in the inline S8 engine, ported from REM5 `74ae605`)
1. `okId` now rejects null/undefined/blank/whitespace and the text "undefined" (any case); `crewById` is built only from valid IDs.
2. `itemsOf`: legacy `crew.creds` and `crew.courseRecs` are read only when the crew ID is valid.
3. Legacy-evidence list: crew with an invalid ID are skipped.
The REM5 FSS `c_crew` hunk was not needed: RC4 already guards it with `okId(r.crewId)`.

## Known contract change (owner decision needed)
The existing `s8_suite.js` (REM4 contract) asserts that invalid-ID crew KEEP their own legacy credentials. T11 requires the opposite. 16 of its 96 assertions therefore fail on the new build (T01-T03, T06, T06-order, T07a, T07a-order, T07, T07-order, T09-T12, F-3b, T12b, T14); all are blank/undefined-ID fixtures. They pass 96/96 on the original RC4. They were NOT edited to pass.
