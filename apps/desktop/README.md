# Eddy desktop

Eddy runs on Windows. Lessons and hint selection work offline.

## What runs

| Part        | What it is                                      | Built by            |
| ----------- | ----------------------------------------------- | ------------------- |
| Shell       | Electron: one locked-down window                | `src/main.mjs`      |
| Web         | `apps/web` as a standalone Next.js server       | `build:web`         |
| API, worker | `services/api` as `eddy-api.exe`                | `build:python`      |
| Maths       | `services/maths-core` as `eddy-maths.exe`       | `build:python`      |
| Hints       | LiquidAI model with the llama.cpp CPU runtime   | `build:hints`       |
| Scenes      | `workers/scene-check` as one file, no browser   | `build:scene-check` |
| Database    | PostgreSQL 16.15, a private copy                | `build:postgres`    |
| Data        | `config/`, `prompts/`, `curriculum/`, migrations | `build:python`      |

Everything listens on `127.0.0.1` only, on ports chosen at each start. Nothing secret is in the
build (`src/secrets.mjs`): each install makes its own database passwords on first run and keeps
them sealed by Windows, and every launch makes a new token key pair, cookie secret and window
secret that are never written down. The web server answers only requests that carry the window
secret, so another program or Windows account on the computer gets nothing from it.

## Commands

| Task                         | Command                                 |
| ---------------------------- | --------------------------------------- |
| Build every part             | `pnpm --filter @eddy/desktop build`     |
| Run the app                  | `pnpm --filter @eddy/desktop start`     |
| Test the built parts         | `pnpm --filter @eddy/desktop test`      |
| Test the whole app, no window | `pnpm --filter @eddy/desktop test:app`  |
| Make the set-up program      | `pnpm --filter @eddy/desktop dist`      |
| The same, as a preview       | `pnpm --filter @eddy/desktop dist:preview` |
| The Microsoft Store package  | `pnpm --filter @eddy/desktop dist:store` |

The build needs Python 3.12 and uv. It checks that PyInstaller can run before replacing the
Python programs. The build writes to `resources/` and keeps downloads in `.cache/`.
`build:hints` verifies the model, licences and Windows runtime against pinned checksums.
Git ignores both folders. `build:postgres` downloads the official Windows binaries (317 MB) once and checks
them against a SHA-256 fixed in `scripts/fetch-postgres.mjs`. The tests skip any part that has
not been built, so `pnpm check` passes on a fresh clone. `test:app` starts a database and every
service, so it is not part of `pnpm check`: run it by itself, on a quiet machine.

## Running the desktop app on a Mac for development

Use a fresh checkout on a Mac with Xcode Command Line Tools, the project's Node and pnpm versions, uv and Homebrew. Install PostgreSQL 16 and a native llama.cpp build that provides `llama-completion`. If it is outside your PATH, set `EDDY_LLAMA_COMPLETION` to its full executable path. The Windows build uses llama.cpp revision `79c69f4b0`.

```sh
brew install postgresql@16 llama.cpp
pnpm install --frozen-lockfile
uv sync --locked
pnpm --filter @eddy/desktop dev:mac
```

The first run builds the Python services for the Mac's processor and downloads the checked hint model. Eddy starts a private database using the Homebrew PostgreSQL tools. To test the services in production mode with a temporary profile, use `pnpm --filter @eddy/desktop dev:mac --test`.

A downloadable Mac edition needs self-contained copies of PostgreSQL and llama.cpp in the app bundle. The development build links to the tools installed on the Mac. Before shipping, build a DMG on macOS, sign the app and its native helpers, notarise it with Apple and test the lesson on a Mac without development tools.

## The Windows set-up program

`dist` packs the shell and `resources/` into `release/Eddy-Setup-<version>.exe`.
`dist:preview` makes `Eddy-Preview-Setup-<version>.exe`.
Both commands rebuild Eddy before packaging. If the build fails,
they leave any existing installer in `release/` in place. The installer uses
`%LOCALAPPDATA%\Programs\eddy` for the Windows account that runs it, with no administrator
password, and adds Start menu and desktop shortcuts. `Eddy-Setup-<version>.exe /S` installs
without showing anything. Removing Eddy leaves the data folder below.

- **It is not code-signed,** so Windows warns of an unknown publisher before it runs.
- **Both builds offer offline maths lessons.** Students can start and resume lessons, use hints
  and watch explanations without individual or script approval. Typed chat is off.
- **The installed program is locked to being Eddy** (`electronFuses` in
  `electron-builder.config.mjs`): no running as a bare Node, no `NODE_OPTIONS`, no debugger, and
  the shell's own code only from the packed archive. The services under `resources/eddy` are
  plain files and are not checked. `scripts/release.test.mjs` reads the fuses back.
- **To try the installed copy, start it from the Start menu.** A copy started from a Claude
  session's shell keeps its data in that app's private folder, not in the folder below.

## The Microsoft Store package

`dist:store` packs the same parts into `release/Eddy-Store-<version>.appx`, an MSIX package for
the Microsoft Store (ADR-0038). The Store signs it after certification, so students see no
unknown-publisher warning, and the Store installs updates.

- **Identity.** Reserve the name in Partner Center, then copy the three values on the app's
  Product identity page into `EDDY_STORE_IDENTITY_NAME` (Package/Identity/Name),
  `EDDY_STORE_PUBLISHER` (Package/Identity/Publisher, `CN=...`) and
  `EDDY_STORE_PUBLISHER_DISPLAY_NAME` before building. They are public, not secrets. Without
  them the package has a local test identity: it installs in Developer Mode but the Store
  refuses it.
- **The same data folder.** `store/AppxManifest.xml` turns off file-system write
  virtualisation (the restricted capability `unvirtualizedResources`), so profiles live in
  `%LOCALAPPDATA%\Eddy` exactly as with the set-up program, and removing the app leaves them, as
  the privacy notice says. In the Partner Center submission, explain the capability: "Eddy keeps
  each student's work in %LOCALAPPDATA%\Eddy and its privacy notice promises that removing the
  app does not delete it."
- **Tiles** are in `store/appx`, drawn from the Eddy mark.
- **Packaging tools.** `dist:store` uses the newest Windows SDK installed (the Windows SDK, or
  Visual Studio's Windows SDK component), as on GitHub's Windows runners. electron-builder's
  own copies of makeappx and makepri failed on the development machine. Set
  `ELECTRON_BUILDER_WINDOWS_KITS_PATH` to choose another SDK folder.
- **To try a package on this computer,** turn on Developer Mode, unpack it with
  `makeappx unpack /p release\Eddy-Store-<version>.appx /d <folder>` (from the SDK's `bin`
  folder) and run `Add-AppxPackage -Register <folder>\AppxManifest.xml` in PowerShell. Start
  Eddy from the Start menu. `Get-AppxPackage Eddy* | Remove-AppxPackage` removes it, and leaves
  `%LOCALAPPDATA%\Eddy` in place. This was tried on 10 December 2026: the services started, the
  profile picker opened on the existing profiles' folder, and removing the package left the data.

## Where a student's data lives

`%LOCALAPPDATA%\Eddy\data`: the database (`postgres/`), its sealed passwords (`secrets.json`)
and logs (`logs/`, begun again at each start). Deleting that folder removes everything Eddy holds
on the computer. Outside an installed copy, `EDDY_DESKTOP_DATA` names another folder (the build
check uses it).

## Things to know

- **Preview builds.** `"eddy": { "preview": true }` in `package.json` (for `start`; a set-up
  program carries the flag only from `dist:preview`) runs the API in its development environment.
  The standard installer runs in production mode.
- **Local hints.** Choose **Give me a hint** in a lesson. The bundled model reads the curriculum
  question and topic and selects a written hint. It exits after each request. If it is busy or
  cannot run, the lesson uses its usual hint. Typed chat stays off. The model and runtime
  licences are included in `resources/eddy/hints`.
- **Build check.** `EDDY_DESKTOP_SMOKE=<file.png>` opens the app, saves one picture of the
  window and closes it. An installed copy ignores it.
- **Ended, not closed.** If the shell is ended from outside (Task Manager, a crash), Windows ends
  the services with it and a small watcher (`eddy-api watch-database`) stops the database
  cleanly. If the watcher is ended too, the database can be left running from
  `resources/postgres`, and the next build cannot replace those files. Stop it with
  `resources/postgres/bin/pg_ctl stop -D <its data folder>`.
- **Not done yet:** code signing, an icon, a trial on a computer without the development tools,
  and Mac and Linux builds.
