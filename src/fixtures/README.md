# Synthetic Test Data (`src/fixtures/`)

This directory stores **strictly synthetic, fictional test fixtures** for independent module development and automated testing.

## Rules

- Never store real crew personal data (names, IDs, emails, phone numbers, licenses, or medical/training records).
- Never store credentials, tokens, API keys, or real airline operational policies.
- Every JSON fixture must include:
  - `"_synthetic": true`
  - `"_compatibility": "unverified-placeholder"`
  - `"_notice"` stating the data is fictional and placeholder-only.
- Use RFC 2606 reserved domains (`.invalid` or `.example`) for placeholder email addresses.
