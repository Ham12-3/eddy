# Eddy

An adaptive GCSE Maths tutor for Windows that works with no internet. When a student gets something wrong, Eddy works out which misconception caused it and plays a short animation that starts from their own answer, shows why it fails and builds the right idea.

Eddy is free and open source under the [MIT licence](LICENSE). Download the Windows installer from the [newest release](https://github.com/Ham12-3/eddy/releases/latest). It needs a 64-bit Windows PC and no account, payment or internet once installed.

- [SPEC.md](SPEC.md): what we are building
- [PLAN.md](PLAN.md): milestones and definitions of done
- [DECISIONS.md](DECISIONS.md): architecture decision records
- [CLAUDE.md](CLAUDE.md): every command, port and gotcha
- [CONTRIBUTING.md](CONTRIBUTING.md): how to help, and the house rules
- [SECURITY.md](SECURITY.md): how to report a vulnerability privately

## Quick start

Needs Node 22, pnpm 10, uv and Docker.

```bash
pnpm install
uv sync
pnpm keys:dev
pnpm dev
```

Then open http://localhost:3300 and make a profile. To build the desktop app and its installer, see [apps/desktop/README.md](apps/desktop/README.md). Run `pnpm check` for every lint, typecheck and unit test, and `pnpm e2e` for the browser tests (after `pnpm e2e:install` once).

## Releasing

Set the version in `apps/desktop/package.json`, merge to `master`, then push a matching tag, for example `git tag v0.1.2 && git push origin v0.1.2`. The Windows desktop workflow builds and tests the installer and publishes a GitHub release with `Eddy-Setup-0.1.2.exe` and the same file as `Eddy-Setup.exe`, which the website's download button always fetches. The website itself (`apps/landing`) is hosted on Vercel as the project `eddy-gcse-maths`: run `node apps/landing/build.mjs`, then `vercel deploy --prod` from `apps/landing/dist`.

## Counting downloads

Eddy collects nothing about the people who use it, so downloads are counted where they happen:

- **Direct downloads:** GitHub counts every download of a release file. Run
  `gh api repos/Ham12-3/eddy/releases --jq '.[] | .tag_name as $t | .assets[] | "\($t) \(.name): \(.download_count)"'`.
- **Microsoft Store:** Partner Center, Apps and games, Eddy, Analytics, shows acquisitions and installs.

## Licence

The code is under the [MIT licence](LICENSE). The installer also carries third-party parts under their own licences, each shipped beside it: PostgreSQL, llama.cpp, the LiquidAI hint model and the fonts.
