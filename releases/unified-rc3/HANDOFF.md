# Y-FORMS Unified RC3 — candidate (NOT accepted, NOT merged, NOT production-ready)

`yforms_unified_rc3.html` — SHA-256 `a63be82306584d19063cd3cf92fb3097be80c13b98c702fd039c65d2b1c5f37f`, 1,473,683 bytes. RC1 and RC2 are preserved unchanged.

## Change from RC2 (T08, in `build_s2.py`, two substitutions in the crew-import module)
The import PREVIEW now marks a row as Skipped when its Staff ID is already in use after normalisation (spaces, hyphens, dots, slashes and case are ignored, e.g. `IM 001` vs `IM-001`), and marks a second normalised copy of the same ID inside one file as "Duplicate row in file". Before, the preview showed such rows as "New" and Apply silently skipped them, so the preview counts and the result disagreed. No second crew record could ever be created (the Apply-time guard already existed); this fix corrects the preview and feedback.

## Executed (headless Chromium, Firebase MOCKED)
Existing 13 suites unchanged (s2 48/48, s3 47/47, crew 24/24, crew_ui2 36/36, crew_ui2_new 23/23, remediation 20/20, sync 9/9, ds 15/15, consolidated 3/3, wpa 4/4, firstsync 9/9, s8 96/96, wpb_auth 5/5, s4 29/30) plus new real-UI suites from this phase:
- T06 `crew_form_e2e_suite.js` 12/12 (commit b1d2833)
- T07 `comms_e2e_suite.js` 13/13 (commit f3450c6); mailto/wa.me navigation intercepted, no message delivered
- T08 `import_e2e_suite.js` 14/14; fails 2/14 on RC1/RC2 (IM-9, IM-10). SheetJS replaced by a CSV shim: real .xlsx parsing NOT tested.
Pre-existing failures, identical on R1-C2/RC1/RC2: `S4-GEN-3` (fixed-date fixture), older `crew_ui` suite `UI-SET-2` (click timeout).

## Not tested
Live Firebase, real devices, .xlsx parsing, actual e-mail/WhatsApp delivery, Arabic wording.
