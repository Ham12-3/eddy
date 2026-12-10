# Contributing to Eddy

Thank you for helping. Eddy is a free, open source GCSE Maths tutor for Windows that works offline. Bug reports, maths fixes, new misconceptions, scene improvements, accessibility fixes and documentation are all welcome.

## Before you start

- Read [SPEC.md](SPEC.md) (what Eddy is), [DECISIONS.md](DECISIONS.md) (why it is built this way) and [CLAUDE.md](CLAUDE.md) (every command, port and gotcha).
- For anything bigger than a small fix, open an issue first so we can agree the approach before you spend time on it.
- Look for issues labelled `good first issue` if you are new to the project.

## Setting up

You need Node 22, pnpm 10, uv and Docker. Windows, macOS and Linux all work for development; the installer itself is built on Windows.

```bash
pnpm install
uv sync
pnpm keys:dev
pnpm dev
```

Then open http://localhost:3300 and make a profile. `pnpm keys:dev` writes local secrets to git-ignored `.env` files. Never commit an `.env` file or any key.

## Making a change

1. Fork the repository and branch from `master`.
2. Keep each pull request to one change, with tests that cover it.
3. Run `pnpm check` (lint, formatting, typecheck, unit tests, ruff, mypy, pytest) and, for anything a student sees, `pnpm e2e`.
4. Use a [conventional commit](https://www.conventionalcommits.org/) message, such as `fix(web): keep the hint button visible on small screens`.
5. Add a line to [CHANGELOG.md](CHANGELOG.md) under Unreleased.
6. Open a pull request and fill in the template.

## House rules

These keep Eddy safe and correct for students, and CI checks several of them:

- **UK English.** No en or em dashes anywhere (`scripts/check-dashes.mjs` fails the build) and no emoji in the interface.
- **Maths is verified.** Student input is never evaluated directly, and no maths reaches a student without maths-core checking it.
- **No exam board material.** Nothing from AQA, Pearson (Edexcel) or OCR, including past paper questions, in code, prompts or evals.
- **Safeguarding wording is fixed.** The safeguarding script and tripwires (`services/api/src/eddy_api/tutor/safeguarding.py`, `config/safeguarding/tripwires.yaml`) change only with the safeguarding lead's approval. Open an issue instead.
- **Privacy first.** Eddy keeps a student's work on their own computer and makes no network requests while they learn. Changes must not add tracking, accounts or calls to the internet.
- **Accessibility.** Pages must pass the axe checks in `pnpm e2e` and work at 375, 768 and 1280 px, in light, dark and reduced motion.
- **Model IDs** live only in `config/models.yaml`.

## Reporting a security problem

Please do not open a public issue. Follow [SECURITY.md](SECURITY.md).

## Licence

By contributing you agree that your work is released under the [MIT licence](LICENSE) that covers the project.
