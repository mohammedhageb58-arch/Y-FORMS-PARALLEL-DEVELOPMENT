# Y-FORMS Unified RC4 — candidate (NOT accepted, NOT merged, NOT production-ready)

`yforms_unified_rc4.html` — SHA-256 `af10a86ba8e63b4d7f85367fd97d8e01030270cfa5d9ebc757cac0008d651544`, 1,475,462 bytes. RC1–RC3 are preserved unchanged.

## Change from RC3 (T09)
The D3 evaluation-snapshot feature (branch `claude/s3-d3-snapshot` @ `8057f7e`) merged into the unified source: `YData.batch` (single persist), idempotent `YRules.run({store:true})` with administrator guard, and the snapshot button/info line in the S3 screen. `yf-s2-core.js` was 3-way merged (base R1, ours WP-B core, theirs D3) with zero conflicts; `yf-s3-rules.js` / `yf-s3-ui.js` are the D3 versions (unified had the R1 versions). D3's `S4-GEN-3` fix (date-relative expiry) comes with its `s4_suite.js`.

## Executed (headless Chromium, Firebase MOCKED)
s2 48/48, s3 54/54 (47 + S3-SNAP-1..7), s4 30/30, crew 24/24, crew_ui2 36/36, crew_ui2_new 23/23, remediation 20/20, sync 9/9, ds 15/15, consolidated 3/3, wpa 4/4, firstsync 9/9, s8 96/96, wpb_auth 5/5, crew_form_e2e 12/12, comms_e2e 13/13, import_e2e 14/14, mobile_smoke 11/11 (390px viewport, no horizontal overflow on 9 tabs, no page errors; Chromium phone emulation, NOT real Safari/iPhone).
Only remaining failure: older `crew_ui` suite `UI-SET-2` (click timeout; pre-existing, identical on R1-C2).

## Training Planner (T04) — decision
The unified app already contains an operational Training Planner on real data (Day/3-Day/Week/Month/List views, room, instructor and trainee double-booking, flight-vs-class clash, capacity, live errors in the form). The separate React S5 planner (`claude/s5-planner-remediation`) uses synthetic data and a different stack; embedding it would duplicate and risk this module, so it is NOT embedded. It stays a verified standalone demo.

## Not tested
Live Firebase, real devices/Safari, .xlsx parsing, actual e-mail/WhatsApp delivery, Arabic wording, DEF-019 (not included).
