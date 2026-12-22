# Contributing to Kallubi

Thank you for your interest in contributing to Kallubi open-source projects. Every improvement — from a typo fix to a critical bug patch — helps make Bitcoin SV tooling more reliable and accessible.

This document applies to all Kallubi repositories:

- **Kallubi Wallet** (Desktop & Android)
- **Kallubi BSV Explorer**
- **Kallubi AI Hub**

---

## How to Contribute

1. **Fork** the repository you want to work on.
2. **Create a branch** from `main` with a descriptive name (e.g., `fix/dust-output-validation`).
3. **Make your changes** — keep them focused and clean.
4. **Test thoroughly** (see [Testing Expectations](#testing-expectations)).
5. **Open a pull request** against `main` with a clear description of what changed and why.

Issues and pull requests may be written in **English or German**. Code, commit messages, and primary documentation use English. German README mirrors (`README.de.md`) are maintained where available.

---

## Reporting Bugs

Open a GitHub Issue with:

- A clear, descriptive title.
- Steps to reproduce the behavior.
- Expected vs. actual result.
- Environment details (OS, version, device if relevant).
- Screenshots or logs if applicable.

Before opening an issue, search existing issues to avoid duplicates.

---

## Security Vulnerabilities

**Do NOT open a public issue or pull request for security vulnerabilities.**

Report security issues privately:

- Via GitHub: go to the **Security** tab → **Report a vulnerability**.
- Or email: **Kallubi@proton.me**

See the repository's `SECURITY.md` for full details.

**Never share real private keys, recovery words, or funded wallet data** in any issue, pull request, or discussion. Use test-only data with no real value.

---

## Pull Request Guidelines

- **One concern per PR.** Don't bundle unrelated changes.
- **Write a clear description** explaining the problem, the solution, and any trade-offs.
- **Reference related issues** (e.g., `Fixes #123`).
- **Keep commits clean** — each commit message should describe *what* changed and *why*.
- **No external tracking, analytics, or unapproved third-party CDNs** in frontend assets.
- **Never commit secrets**, API tokens, private keys, or test seeds with real funds.

---

## Code & Privacy Standards

- Write clean, readable code. Prefer clarity over cleverness.
- No telemetry, tracking, or analytics of any kind.
- All network calls must be transparent and auditable.
- Frontend assets must not load resources from unapproved external sources.
- Wallet code must never transmit private keys or sensitive material outside the device.

---

## Testing Expectations

All contributions must be well-tested. Special attention is required for:

### Wallet Changes

If your change touches **transaction construction, fees, dust thresholds (< 55 sats), or key handling**, you must:

- Include **unit tests** covering the changed logic.
- **Clearly describe verification steps** in your PR — how you tested it, what edge cases you covered, and what manual testing was performed.

### General

- Run existing tests before submitting.
- Add new tests for new functionality.
- Ensure no regressions in existing test suites.

---

## Licensing

All Kallubi projects are licensed under the **Apache License 2.0**.

By submitting a contribution (code, documentation, or other material), you agree that your contribution is submitted under the same **Apache License 2.0**. You confirm that you have the right to grant this license.

---

Thank you for helping build Kallubi. Every contribution matters.
