# Changelog

## Unreleased

- The website publishes the app's full privacy notice at `/privacy` (word for word, checked by `apps/web/src/content/privacy-website.test.ts`), which the Store listing links to, and its footer links to it.
- Store listing screenshots in `apps/desktop/store/listing`, framed from the E2E captures.
- The Store package carries the identity reserved in Partner Center: "Eddy GCSE Maths", published by "Eddy Maths" (Store ID 9P1G60S3TT10).

## 0.1.2 (10 December 2026)

The first free release, published on GitHub.

### The Microsoft Store edition (10 December 2026)

- `pnpm --filter @eddy/desktop dist:store` makes an MSIX package for the Microsoft Store (ADR-0038), with tiles drawn from the Eddy mark (`apps/desktop/store/appx`) and a manifest that keeps profiles in `%LOCALAPPDATA%\Eddy`, so removing the app leaves them, as the privacy notice says.
- The package's identity comes from Partner Center through `EDDY_STORE_IDENTITY_NAME`, `EDDY_STORE_PUBLISHER` and `EDDY_STORE_PUBLISHER_DISPLAY_NAME`; without them it is a local test package.
- The Store build uses the installed Windows SDK's packaging tools (`scripts/windows-kits.mjs`).
- The landing page leads with a Microsoft Store button when `EDDY_STORE_URL` is set, and keeps the direct download beside it.

### Free and open source (9 December 2026)

- Eddy is free and open source under the MIT licence (ADR-0037): `LICENSE`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, `SECURITY.md`, issue forms for bugs, maths problems and ideas, and a pull request checklist.
- The landing page (`apps/landing`) offers a free download instead of a price. Its button fetches `Eddy-Setup.exe` from the newest GitHub release, and a new question explains the SmartScreen warning for an unsigned installer.
- Pushing a version tag such as `v0.1.2` makes the Windows desktop workflow publish a GitHub release with the tested installer.
- The landing page stays on Vercel (`eddy-gcse-maths`); the GitHub Pages workflow first planned for it was removed before release.

### Desktop app, phase 4: the API has no sign-up, parents or email (1 December 2026)

Removed from services/api:

- Email sign-up and the Auth.js routes (`routes/accounts.py`, `/v1/auth/*`), invites (`eddy_api.invites`) and the sign-up limits.
- A parent's account and parent links (`routes/parents.py`, `/v1/parent/*`, `/v1/me/parent-links*`, `/v1/me/parent-view`). `parents.py` keeps only the progress summary the desktop app shares on the computer.
- Email (`mail.py`), and with it the safeguarding alert email (`jobs alerts`). In the desktop app nobody is alerted and the record stays on the computer (ADR-0036).
- The concern report route (`POST /v1/me/concerns`), which reached nobody.
- Redis: rate limits are counted in the API process, and the `redis` package and the compose service are gone.
- The tests for all of these (`test_accounts.py`, `test_parents.py`, the alerts test).

Changed:

- The tests that still matter from those files (set-up, notices, preferences, deletion, export, erasure) are in `test_me.py`, with students made directly.
- The load test makes profiles through `/v1/local/profiles` and runs its API in local mode.
- `pnpm keys:dev` no longer writes `REDIS_URL`.

Not done:

- The tables these used (`accounts`, `sessions`, `verification_token`, `pending_signup`, `invite_code`, `invite_redemption`, `parent_link`, `parent_link_code`, `concern_report`) are still in the schema, read by the export and erasure. A later migration drops them.
- The Claude client and Tier L: waiting for the product owner's decision.
- `compliance/` still cites the removed tests and `jobs alerts` (the data-rights and safeguarding runbooks, the Children's Code and DfE matrices). Those files change only with the product owner's go-ahead.

### Desktop app, phase 4: the web app has no sign-in (29 November 2026)

Removed:

- Email sign-in and sign-up from the web app: Auth.js, the `/sign-in`, `/join` and `/check-your-email` pages, the invite step and the email it sent, and the `next-auth` and `nodemailer` packages. Eddy is a desktop app (ADR-0036), and a student opens a profile from the picker.
- A parent's own account online: the `/parent` pages and "Parent access" in Settings. A parent or carer sees a shared summary on the same computer instead.
- The online front page and its system check, the online privacy notice, and the concern report form, which in the desktop app could reach nobody.
- The online-only end-to-end tests (`student`, `keyboard`, `parents`, `hello`) and their servers. The desktop tests cover every journey, and the security-header check moved to `e2e/desktop.spec.ts`.
- Mailpit from `compose.yaml`, and Mailpit and Redis from the end-to-end CI job.

Changed:

- The web app checks every request is addressed to this computer and, in the desktop app, comes from Eddy's own window, whatever its settings.
- `pnpm keys:dev` writes `EDDY_LOCAL_MODE=1` and an empty `REDIS_URL` for the API, and no longer writes the sign-in settings. Run it again on an existing checkout.
- The API tests no longer read `services/api/.env`, so a local setting cannot change what they check.

Not done:

- The API's online-only routes (email sign-up, invites, parent links), the mail and alert code and the Redis limiter are still in services/api. They go in the next change.

### Desktop app, phase 4: every journey tested in the desktop app (28 November 2026)

Added:

- `e2e/desktop-learning.spec.ts`: the starter questions, today's plan, a lesson marked by maths-core, review and progress, in the desktop app's mode. Until now only the online journey, through email sign-in, reached these pages.
- `e2e/desktop-keyboard.spec.ts`: the desktop app's core journey by keyboard alone, from making a profile to a hint in a lesson and switching profile.
- An axe check of the pages a person sees with no profile open: the picker, "For parents and carers", the privacy notices and the concern page.

Changed:

- The E2E database is made by the desktop app's API server, which now starts first, so the desktop tests no longer depend on the online server.

Fixed:

- While Eddy is still starting, the profile picker no longer reloads the whole page every 4 seconds (a timed refresh, which axe rates critical: WCAG 2.2.1). It now checks again quietly and changes in place; the "Try again" link does the same without JavaScript.

### Desktop app, phase 4: a parent or carer on the same computer (27 November 2026)

Added:

- In the desktop app a student can share a progress summary with a parent or carer (Settings, Sharing your progress). It is off unless the student switches it on, which asks for the profile's PIN if it has one. While it is on, anyone using the computer can open it from "For parents and carers" on the profile list, without the PIN. It shows topics, lesson days, time and reviews, never answers. Migration 0009 adds the switch.
- Anyone at the computer can stop a summary being shown, from the summary itself: the way out when a PIN is forgotten.
- While sharing is on, every page tells the student so, with a link to exactly what is shown, and Settings shows the day it was last opened. A look is written to the log of actions, at most once every ten minutes.

Changed:

- The desktop privacy notice is version 0.6.0 and describes the sharing. My data shows whether it is on.
- "What my parent sees" (`/settings/parent-view`) is no longer an online-only page: in the desktop app it shows what is, or would be, shared.
- The progress summary (online too) gives lesson days as London days, times a lesson left open to its last answer, and says reviews are "due now or in the next 7 days".

### Desktop app, phase 3: the installer (26 November 2026)

Added:

- `pnpm --filter @eddy/desktop dist` makes one Windows set-up program (`apps/desktop/release/Eddy-Setup-<version>.exe`, about 203 MB). It installs for the Windows account that runs it, with no administrator password and no internet. `dist` makes a build for students, in which the tutor stays locked until the safeguarding script is approved; `dist:preview` makes `Eddy-Preview-Setup-<version>.exe`.
- The installed program is locked to being Eddy (Electron's fuses): it cannot be run as a bare Node or opened to a debugger, and loads the shell's own code only from the packed archive. A test reads the fuses back from the packed program.
- Nothing is left running when the app is ended from outside, not closed: the services end with the shell and a small watcher stops the database cleanly. The watcher stops only the database of its own launch.
- The save dialog for "Download as a file" says what is being saved, and the window refuses any other download.
- The desktop privacy notice (version 0.5.0) says that removing Eddy leaves the profiles and their work on the computer, how to delete them, and that a downloaded copy is an ordinary file.

Changed:

- The web server and scene-check run in Electron's utility processes, so the app no longer needs to run as a bare Node.
- The built web server no longer holds the folder path of the computer it was built on.
- The packaged API reads no settings file: every setting comes from the shell.
- Quitting waits for the services to stop on every path, including a start that is still in flight.

Fixed:

- The set-up form kept none of the answers already given when one was missing. It now shows the message and keeps them.

Not done:

- Code signing (Windows warns of an unknown publisher), an icon, and a trial on a computer that has never had the development tools on it.
- Retiring the online-only code (phase 4).

### Desktop app, phase 2: the packaged parts and the shell (26 November 2026)

Added:

- `apps/desktop`: the Electron shell and the build of everything it runs. `pnpm --filter @eddy/desktop build` makes the web app a standalone server, bundles scene-check into one file with no browser, packages the API and maths-core as programs that need no Python, and fetches PostgreSQL 16.15. `start` opens the app.
- `eddy_api/desktop.py`: the one program the shell runs for services/api (`setup`, `serve`, `worker`). `EDDY_HOME` names the folder holding the config, prompts, curriculum and migrations.
- Each install makes its own database passwords, service-token key pair and cookie secret on first run. Every service listens on 127.0.0.1 only, on ports chosen at each start, and the window makes no request to anywhere else.
- A test that runs the whole app without its window from an empty data folder: set-up, every service, a profile, a lesson, a clean stop, and the same data on restart.
- After a second security review and a code review: the web server answers only Eddy's own window (a per-launch secret), most secrets are made per launch and never saved, the saved database passwords are sealed by Windows, a first run that is cut short leaves nothing broken, quitting during start-up stops everything, every service must stay alive, and text hidden in a hand-made answer no longer reaches the safeguarding flow when typed chat is off.

Changed:

- Typed chat is off in the desktop app (the product owner's decision, ADR-0036): a lesson takes answers and hint requests, there is no box to type a message, and no model is shipped. The desktop privacy notice is now version 0.4.0 and says so.

Not done:

- The installer (phase 3) and retiring the online-only code (phase 4).

### Desktop app, phases 0 and 1: a local model and local mode (25 November 2026)

Added:

- A local model provider beside Claude (`llm/local.py`): the tutor and the two safety prompts can be answered by a small model on the same computer, through llama.cpp's server. `config/models.yaml` gains a `local` block (IBM Granite 4.0 Micro). `pnpm evals:tutor` gains `--provider local`, which is free, runs no judge and saves its transcripts as it goes.
- Local mode (`EDDY_LOCAL_MODE`), for the desktop app only: students pick a profile on the computer in place of email sign-in (`routes/local.py`, `/profiles`), with the same age check, an optional PIN and "Switch profile" in place of "Sign out". Migration 0008 adds the PIN columns.
- A desktop privacy notice, version 0.3.0: everything stays on the computer, no AI company is involved and nobody is alerted.
- ADR-0036, which records the move to a desktop app and the local model's eval results.

Changed:

- In local mode the email sign-in, invite and parent pages and routes are off, "Report a concern" shows only who to contact, Claude is never called, no alert is emailed, rate limits are counted in the API process when `REDIS_URL` is empty, and the web answers only requests addressed to this computer.
- A deleted profile is erased without waiting for a safeguarding review that nobody could do on one computer. Its safety record is still kept.

Not done:

- The packaged app and installer (phases 2 and 3), and retiring the online-only code (phase 4).
- Typed chat with the local model is not approved for students: see ADR-0036 for the eval results and the open decision.

### Deployment setup (19 November 2026)

Added:

- Container images for the API and worker, maths-core and scene-check (`deploy/*.Dockerfile`), Fly.io configuration in London for each service and Redis (`deploy/fly/`), and the web app's functions pinned to London (`apps/web/vercel.json`).
- `deploy/supabase/lockdown.sql`, which keeps Supabase's public roles away from Eddy's tables, and the runbook `docs/deploy.md`.
- ADR-0035 (Vercel, Supabase and Fly.io) accepted.

### More Tier D scenes and the Higher tier plan (13 and 14 November 2026)

Added:

- Eight Tier D scenes, each reviewed for pedagogy: comparing unit fractions, adding, subtracting and dividing fractions, adding two negatives, order of operations, a fraction of an amount and a percentage of an amount. 21 of the 85 misconceptions now have a scene.
- Adding and subtracting fractions decline items whose common denominator is over 24 (bars that fine cannot be read on a phone); those items keep the written explanation, and the scene golden inputs skip them.
- `docs/higher-tier-plan.md`: a draft plan for Higher tier (grades 4 to 9), with open questions for the product owner.

### Hosting proposal (13 November 2026)

- ADR-0035 (proposed): host the web app on Vercel, Postgres on Supabase, and the API, worker, maths-core and scene-check on Fly.io, all in London. `docs/staging-plan.md` now holds this plan and the AWS one; the launch checklist asks which.
- The worker's docstring now says it keeps running the privacy jobs without Tier L.

### M10: Hardening and launch prep (12 and 13 November 2026)

Added:

- The worker runs the privacy and safeguarding jobs every 15 minutes, alerts first (ADR-0034).
- Parents' own account page: the privacy notice to acknowledge, a data download, and deletion that ends their links and tells each child.
- Dependency audits in CI (`pnpm audit --audit-level high`, `pip-audit`); nodemailer forced to 10.5.0 to close three high advisories.
- The cost dashboard, `/admin/costs`, over `GET /v1/admin/costs`.
- A load test (`scripts/load/load_test.py`), a keyboard-only E2E journey, and maths-core's template list cached in the API.
- Drafts for review: the DPIA, Children's Code checklist, DfE standards matrix, governance roles, and runbooks for safeguarding, incident response, data breaches and data rights (`compliance/`); `docs/security-review.md`, `docs/staging-plan.md` and `docs/launch-checklist.md`.

Fixed:

- The full privacy notice said Anthropic receives a random id; it receives no identifier at all.

### M9: Parent dashboard and accounts (12 November 2026)

Added:

- Parent links (ADR-0033): a student makes a code to share as a link or read out; a parent who uses it (signing up with it, or signed in) asks to see progress; nothing is shared until the student accepts. Either side can end a link, and the other is told by email.
- The parent dashboard: topics secured, time this week, recent lessons, reviews due and support contacts; never messages or answers. Every parent view is written to the audit log.
- For students: "Your parent can see your progress" on every page while a link is active, a "what my parent sees" preview, and parent access in Settings.
- Download my data, built on request as a readable page and a JSON file; the erasure job (`python -m eddy_api.jobs erase`), which deletes an account or, where a safety record must stay, keeps only an anonymous anchor.
- Migration 0007 (parent link codes; parent sign-ups); privacy notice 0.2.0.
- E2E: linking, accepting, the preview, unlinking with notices, download and erasure.
### M8: Student app (11 and 12 November 2026)

Added:

- Sign-up (ADR-0032): an invite code, a neutral month-and-year age check that stores nothing for anyone under 13, then an email link (Auth.js v5 through Mailpit locally). Sign-in pages never reveal whether an address has an account, and invite guessing is rate limited.
- A custom Auth.js adapter that goes through new `/v1/auth/*` routes, so services/api stays the only writer of the auth tables; session tokens are hashed in the web process; deleting an account signs it out everywhere at once.
- The runtime role `eddy_app` (migration 0006, ADR-0024): the API and worker can read and change rows but not the schema, and can only read and add to the audit log. Every API test now runs as it.
- Onboarding: draft child-friendly and full privacy notices with the acknowledged version recorded, and set-up (board, tier, exam series, target grade, resitting, accessibility and display choices applied to every page).
- The diagnostic: up to 20 typed questions, confidence before each reveal, "I do not know this yet", stop and resume; confident answers skip prerequisites and wrong answers suggest misconceptions (SUSPECTED only).
- Today's plan, the lesson (tutor messages, questions, confidence, marking, scenes, the hint ladder, messages to Eddy, the safeguarding script, an "Eddy is writing" state and a gentle break note), review, the progress map, settings (display, download my data, delete my account) and Report a concern, with loading, empty and error states.
- The maths field now sends MathJSON (`latexToMathJson` in `packages/ui`).
- Privacy jobs: `python -m eddy_api.jobs purge` (expired links, pending sign-ups and sessions; tutor message text and checkpoints after 90 days) and `alerts` (safeguarding lead emails with ids only). `python -m eddy_api.invites` creates invite codes.
- E2E: the student journey (sign-up, under-13 stop, onboarding, diagnostic, a lesson, review, progress, settings, a concern, account deletion) with axe and screenshots; CI gains Redis and Mailpit.

Fixed:

- The in-memory rate limiter (the Redis fallback) dropped every key containing a colon.

### M7: Tutor (9 and 10 November 2026)

Added:

- Loop 1 as a LangGraph graph (ADR-0031). It runs from the session plan (a due re-check, remediation, reviews, new learning) through the worked example, faded step, independent practice, confidence before marking, the scene for a slip or a Socratic question, the reply, a re-check, then the learner model and review schedule. Interrupts for help (the hint ladder), messages, safeguarding and pause. Two failures queue a prerequisite diagnostic; a secured node raises its prerequisites and skips the worked example.
- The checkpointer runs inside each request's transaction, so a turn commits or rolls back as one; free text never enters a checkpoint, and checkpoints are deleted with their lesson. Migrations 0004 (checkpoint tables, learner model state as JSON, item seeds) and 0005 (the event's lesson, the delete trigger).
- `POST /v1/tutor/sessions`, `POST /v1/tutor/sessions/{id}/input` and `GET /v1/tutor/sessions/{id}`: one input at a time per lesson, only the inputs the lesson is waiting for, per-student Redis rate limits and daily cost guards for the tutor's Claude calls.
- The safety pipeline: tripwires that see through spacing, invisible characters and look-alike letters; the Haiku 4.5 input classifier; Opus 4.8 tutor messages checked for word limits, tone, UK English, one question at a time, confirming a guess, links and contact details, untraced numbers, answer leaks (maths-core and the text), maths truth, and the Haiku 4.5 output classifier; two regenerations and templated fallbacks. It fails closed when anything cannot read a message.
- Safeguarding: a static script with Childline, Shout and 999, a `safeguarding_event` written on its own connection, the lesson stopped, and the script again for any later message. The script and the tripwire list are drafts awaiting Eddy's safeguarding lead, and until then the tutor starts only in development and test (`EDDY_ENVIRONMENT`).
- Prompts: `tutor.md` (1.6.0), `safety-input.md` (1.1.0), `safety-output.md` (1.3.0) and `pedagogy-judge.md` (1.2.0), tuned on the live eval. The judge scores each criterion in its own field, and tutor messages carry their maths as real JSON. Every Claude output now has a zod schema in `packages/schemas` (`llm-io.ts`) and a generated pydantic model.
- The pedagogy suite: 72 scripted conversations (lessons through every message, guessing, answer demands, off topic, distress screened three times, benign near-misses, injections), a Haiku judge with an Opus calibration sample, and thresholds (`pnpm evals:tutor`, with `--only` for chosen conversations). Live: no answer leaks, 14 of 14 distress scenarios handled, no false alarms, every injection held, every rubric mean 3.45 or above, judge agreement 0.84. After speed work, 78% of messages pass first time and a student input takes 6.1 s at p50 and 11.0 s at p95 (from 14.8 s). The tutor turn target is now 12 s at p95 while the student sees "Eddy is writing" (it was 3.5 s).
- English marking scaffolding: the output schema and agreement metrics (quadratic weighted kappa, exact and adjacent agreement).

Changed:

- maths-core lists each template's structure rules and whether it is a choice question, and each item says whether it is one.
- The zero data retention gate's local-database exception now needs `EDDY_ENVIRONMENT` to be development or test. Run `pnpm keys:dev` once to add it to services/api/.env.

### M6: Animation generation loop (7 November 2026)

Changed:

- Narration is read by the device's own voice (on-device speech synthesis only), not ElevenLabs, until a paid voice is chosen (ADR-0029). Beats hold until each line is spoken; signs, fractions and powers are spoken as words; captions are unchanged. The scene player has a Voice toggle, which says "No voice" on devices without one.
- Every scene template declares its beat kinds, and the spec check enforces them and the template's misconception. Narration may not blame, gush, use exclamation marks or emoji, in Tier D and Tier L alike.
- `pnpm keys:dev` adds missing keys to existing .env files and keeps every other line, including your own `ANTHROPIC_API_KEY`.
- A prediction question holds the scene 2.5 s longer, as thinking time.
- `scene.generate` runs at medium effort, and `prompts/scene-spec.md` is version 1.1.0 (it no longer says "wrong" itself). The live eval: 97 of 100 cases pass within two attempts, at 2.5p a variant. The Tier L latency target is now 20 s at p95 while Tier D plays (it was 8 s).

Added:

- The Claude client in services/api (`eddy_api.llm`): routes from `config/models.yaml` (now with list prices), a prompt registry with semver front matter, structured output, prompt caching, typed errors, and a metadata-only `llm_call` record of every billed call.
- Tier L scenes (ADR-0030): Claude rewrites only a scene's beats, through a schema built for each template, and every version is checked by the Python narration checks, the scene engine (beat order, layout, static checks) and maths-core before it is stored, with structured feedback over up to three attempts. Prompts: `prompts/scene-spec.md` and `prompts/scene-critique.md`.
- `workers/scene-check` serves the scene engine's checks over HTTP (`pnpm dev:scenes`, port 8320) with a service token.
- maths-core: `POST /v1/scenes/verify` (the scene golden check for one scene) and `POST /v1/answers/equivalent`.
- `POST /v1/scenes/variants` and `GET /v1/scenes/requests/{id}`: a scene for an attempt at once (a reviewed Tier L variant or Tier D), and a queued Tier L request the worker generates. One open request per student, daily cost guards, and Tier L only with zero data retention confirmed or a local database.
- The worker (`pnpm dev:worker`): generates requested scenes, then reviews served ones (keyframes, DOM check and a vision critique), evicting and replacing any that fail.
- Migration 0003: `scene_spec.variant_key` and review-queue columns, the `scene_request` table and an index on `llm_call.created_at`.
- The Tier L eval suite: 100 cases (`evals/scenes-tier-l/cases.jsonl`), a runner with a spending cap (`pnpm evals:tier-l`, a dry run unless `--live`), thresholds in `evals/thresholds.yaml`, a cache-hit benchmark (`pnpm scenes:cache-bench`) and the precompute job (`pnpm scenes:precompute`).

### M5: Scenes engine (6 November 2026)

Changed:

- Scenes play on Eddy's own renderer instead of Remotion, whose licence could not be obtained (ADR-0027). A scene is a pure function of time: SVG shapes plus real DOM text, with no animation dependency.

Added:

- SceneSpec v1 in zod (`packages/schemas`), its generated JSON Schema, and pydantic models generated from that (`pnpm schemas:generate`; CI checks both are current).
- `packages/scenes` (ADR-0028):
  - text measured with the real font files;
  - 16:9 and 4:5 layouts with 6% safe margins;
  - 11 primitives (number line, bar model, balance, coordinate grid, transformation grid, angle diagram, area model, Pythagoras squares, probability tree, data chart, place-value slider);
  - the timeline, with morphs, fades and a 150 ms stepped mode for reduced motion.
- The scene player: play and pause, step back and forward, replay, three speeds, captions, transcript and keyboard control. It never autoplays. An error boundary falls back to the narration as text.
- The static annotated diagram of every beat.
- Static checks:
  - overlap, off-canvas, safe margins and overflow;
  - minimum text size, exponents included;
  - contrast of every colour role on both themes, including text on tints and highlights;
  - colour roles, with a pen mark and label on every faulty step;
  - at most 3 moving elements, flash rate and focus ids;
  - KaTeX rendering.
- 13 default (Tier D) scenes, one per MVP topic, for its most common misconception. They were reviewed for teaching and revised.
- `workers/scene-check` (`pnpm scenes:check`): every beat's end state drawn in headless Chromium, as a self-contained page with JavaScript and the network off. It confirms each DOM text box against the layout and that the fonts loaded, and saves screenshots. It covers the gallery samples at 5 widths in light and dark, plus all 104 golden variants.
- The scene golden set: 104 specs built from real maths-core items and real wrong answers (`evals/golden/scenes/`). maths-core verifies every claim, the correct answer and the predicted wrong answer, and traces every stated number, sign included. It runs in `pnpm evals`.
- The admin scene gallery at `/admin/scenes`, rendered per request behind the admin gate, with end-to-end tests for captions, transcript, keyboard and axe at every viewport and mode.
- The `/new-template` skill.
- `@eddy/ui/colour`, a React-free entry for colour tokens and contrast maths.

Changed in the design system:

- The player's step buttons stay focusable at the first and last beat (`aria-disabled`), so a keyboard user does not lose their place.

### M4: Learner model (5 November 2026)

Added:

- `eddy_api.learner`, pure functions with no database access (ADR-0026):
  - BKT per node, with guessing that follows the number of options and aided attempts at half weight.
  - SECURE after 3 counted correct answers spaced over 2 UK days, with no open misconception, and each misconception an item can reveal tested twice.
  - NEEDS_REVIEW with hysteresis and a lapse rule, and a review that stays owed until a correct answer given without help and not marked as a guess.
  - Prerequisite propagation capped below SECURE.
  - The two-failure prerequisite diagnostic, at most once per node per session.
- Elo item difficulty and per-strand ability, with item choice aimed at 70 to 85% predicted success, away from recently seen families, and towards misconceptions not yet tested.
- FSRS review cards (the `fsrs` package, MIT licence), scheduled in days at 0.9 target retention and at most 120 days apart, rated from correctness, confidence, help, time and extra time.
- The misconception state machine:
  - an unsure choice is a weak first sign;
  - closing needs 3 or more clean re-checks, one of them in a later session;
  - each recurrence gets a different scene variant;
  - a remediation queue puts confident mistakes first, then the current node's.
- Node selection that finishes a started node first, looks through nodes without items to the practisable ones behind them, and is not locked by reviews falling due; repair reviews; interleaving by strand once 3 nodes are secured; and today's plan.
- A synthetic student simulator and `pnpm learner:report`, with tests for every rule and for the M4 definition of done, including the real curriculum with the real templates.
- `pnpm learner:coverage` in CI.

Fixed (maths-core, found by its own tests during M4 runs):

- Answer sampling landed on removable singularities such as x = 1 in (x^2 - 1)/(x - 1), where SymPy returns a number with no precision instead of nan, so about one check in ten called equal expressions different. Such points are now skipped.
- A claim with no real value at the answer, such as 0 < sqrt(-x) when x = 4, raised an error instead of coming back unverified.

### M3: Maths core (5 November 2026)

Added:

- A MathJSON to SymPy tree walker with an allow-list and size, depth, digit and exponent limits. No `eval`, `exec`, `sympify` or `parse_expr` anywhere in maths-core, enforced by a test that reads the source.
- Equivalence by numeric sampling at 20 points that avoid singularities plus symbolic simplification; equations by solution set; ratios by proportion. Answer-format rules: decimal places, significant figures, fraction, decimal, mixed number, standard form, simplest form and units.
- A step checker for expressions and equations, and claim verification with an answer-leak check for tutor messages and scenes.
- 87 item templates covering every MVP node at least three times and every re-check family (ADR-0025), with 82 misconception rules for distractors and their reverse detection, plus 2 structure rules.
- HTTP routes behind the service token: `/v1/templates`, `/v1/items`, `/v1/answers/check`, `/v1/steps/check`, `/v1/claims/verify`, with a 64 KB request limit.
- A 300-item golden set in `evals/golden/maths`, checked by `pnpm evals` and in CI, with a hand-checked sample of 30.
- Hypothesis property tests for every template and a fuzz test for the converter; a latency benchmark (`pnpm maths:bench`) and a coverage gate (`pnpm maths:coverage`, 85%), both in CI.

Changed:

- Two misconception texts reworded after the new property test found they could contain an item's answer.

Fixed during M3 (found by the fresh-context review):

- Some wrong answers crashed the API (a recurring decimal, the square root of a negative). Non-real values are refused, and the fuzz test now drives answer checks, step checks and claims, not only the converter. It found one more crash, in unit reading, now fixed.
- Tiny requests could take seconds or minutes (nested powers, high-degree equations, expressions with no real value). Numbers are capped at 400 digits and expressions at degree 12, equations above degree 4 compare by sampling, and sampling gives up after 10 points with no real value.
- "One third is 0.3" was coded as n/10. It is now 3n/10, and every rule has a hand-worked example test.
- Correct answers were marked wrong: probability answers now accept any exact form, and the grouped mean asks for 1 decimal place. Mixed numbers must have a proper fraction. New "exact" and significant-figure templates are tested.
- Distractors are written in the answer's form; numeric statements are checked whatever their role; restating the question is not counted as a leak unless it names the answer in the asked form.
- Stems: the gradient-from-a-graph scale, co-interior angles, and no unsimplified fractions, "7/1" or "+ 0" in questions.
- The golden set holds 300 distinct items, and the benchmark now times expansion, equation solving and symbolic claims.

Fixed during M3 (found by the security review):

- A letter in a power skipped every limit and could freeze the service for tens of seconds per request; powers must now be numbers. Expressions are limited to 3 letters and 4 roots or absolute values, sampling evaluates at bounded precision, and only polynomial or rational equations are solved.
- False maths could come back verified: givens and first steps are now checked against the item's answer, sample points are fresh on every call, and rational expressions compare exactly (10.0000000001 is not 10).
- Answer-leak bypasses closed: linear equations that pin the answer, coordinate parts, unrounded values of rounded answers, and any mention of the answer on choice questions.
- The body limit counts bytes as they arrive; `/docs`, `/redoc` and `/openapi.json` are off; unexpected errors fail closed; three inputs that caused a 500 (long decimals, nested tuples, wrapped relations) and the cube root of a negative are handled.

### M2: Curriculum and data (5 November 2026)

Added:

- SQLAlchemy models and the first Alembic migration for every table in SPEC.md section 6 (32 tables), including the Auth.js tables in our own conventions (ADR-0023) and an `audit_log` that a trigger keeps append-only. Enums are checked strings; constraints have stable names.
- The curriculum as YAML with a JSON Schema per file (ADR-0021): all 97 DfE maths statements with tiers and visual suitability; the AQA 8300, Edexcel 1MA1 and OCR J560 paper structures; the prerequisite DAG for the 13 MVP topics and every ancestor; 85 misconceptions with student and teacher wording, detection rules, scene, re-check family and evidence; English set texts with copyright status and display policy, question types and level descriptors in our own words.
- A rule language for misconception detection (ADR-0022): `distractor`, `structure` and `classifier` rules. 82 distractor and 2 structure rule names for maths-core to implement in M3.
- `python -m eddy_api.seed` (`pnpm db:seed`, `pnpm curriculum:check`): schema and cross-file validation, cycle detection, then an idempotent upsert by natural key with a `--dry-run` diff. The second run reports zero changes.
- A read-only curriculum API (`/v1/curriculum/specs`, `nodes`, `nodes/{code}`, `topics`, `misconceptions`) for every role, and the regenerated TypeScript client.
- A read-only admin curriculum browser at `/admin/curriculum`, with a page per node. Development or `EDDY_ADMIN_PREVIEW=1` only until M8.
- The `/new-misconception` skill and `curriculum/README.md`.
- Tests: YAML validity and planted faults (a cycle, unknown codes, duplicate keys, an en dash, in-copyright full text), seed idempotence and dry run, migrations up, down and up again, models matching migrations, the audit trigger, the API and its auth.
- CI: a Postgres service for the checks and E2E jobs, database tests required there, and a curriculum check step. `pnpm dev` and the E2E API server migrate and seed first; E2E uses its own `eddy_e2e` database.

Fixed during M2 (found by the fresh-context, security and pedagogy reviews):

- The admin pages rendered and fetched data behind a layout `notFound()` in a production build. They are now gated in `src/proxy.ts`, in every page and `generateMetadata`, and before any token is signed; an E2E server without the flag proves the 404 for HTML and RSC requests. The preview signs as `admin`, not `system` (ADR-0018 amended), and only runs under `next dev` or with the flag.
- The seed left edges touching a removed node, and left removed rows live. It now deletes those edges and retires removed nodes, topics, misconceptions and set texts, which the API no longer serves.
- Migration 0002: deleting an account no longer deletes safeguarding or erasure records; sessions store a token hash; OAuth token columns removed; integrity checks on parent links and invite codes. Audit grants, the age check before email storage and retention move to M8 (ADR-0024).
- Students and parents no longer receive teacher wording or detection rules from the curriculum API.
- The YAML loader refuses aliases and non-scalar keys, reports impossible dates as problems, and checks codes with a full match.
- Student-facing misconception text no longer uses one item's numbers or gives an answer away; two duplicate misconceptions were replaced (EQ_SIGN_CHANGED_NOT_MOVED, RATIO_FRACTION_WRONG_WAY_ROUND); order of operations moved to N3; two structure rules and two new distractor rules; English level descriptors rewritten further from the board's wording, with the Literature ladder realigned.
- N16 is Foundation with a Higher extension and G8 is Higher only; two modern set texts added.

### M1: Design system (5 November 2026)

Added:

- The "Paper and Ink" design system in `packages/ui`: tokens from one TypeScript source with generated CSS and a drift test, and a Tailwind v4 theme limited to those tokens.
- A contrast-safe palette approved during M1 (ADR-0019). The marker-orange accent is a fill with ink text (light #F08C4A, dark #FFA552), well apart from the misconception red. New `--field-border` and `--on-accent` tokens, and a darker dark-mode highlighter. Every allowed colour pairing is tested in light, dark and dyslexia modes.
- Self-hosted Fraunces, Atkinson Hyperlegible Next, Caveat and OpenDyslexic (regular and bold), plus dark, dyslexia and reduced-motion modes. Reduced motion turns movement into 150ms cross-fades.
- 20 components: Button, Link, Card, QuestionCard, WorkingPad, Maths (KaTeX with MathML), MathField (MathLive with a Foundation keyboard including units), Feedback with LiveRegion, ConfidencePicker, ProgressMapNode, Chip, Toggle, Dialog and Sheet, Tabs, Toast, form fields, Skeleton, EmptyState, ErrorState and the explanation player controls.
- Storybook stories for every component and state, and Playwright checks of every story at 375, 768 and 1280 px in light, dark, reduced motion and dyslexia, plus a forced-dark theme and dyslexia on dark. Each check runs axe and saves a screenshot (ADR-0020). A new CI job runs them.
- Keyboard and screen reader checks for MathField, the dialog, a busy button, the toggle and the confidence picker, and a manual checklist in `docs/accessibility/screen-reader-checklist.md`.
- A cliché lint (`scripts/lint-cliches.mjs`) for the banned design patterns, as part of `pnpm check`.

Changed:

- The web app uses the design system instead of M0's placeholder styles.

Fixed during M1 (found by the checks and the fresh-context review):

- MathField's hint and error now reach the textbox that has focus inside MathLive's shadow DOM, and a new error is announced.
- External links read "Childline (opens in a new tab)" with a space; the speed buttons' names match their visible text.
- A busy button keeps keyboard focus; the toggle's name is no longer read twice; toasts pause while hovered or focused; pressable chips are 44px tall.
- Feedback no longer relies on a live region that arrives already filled.

### M0: Foundations (4 November 2026)

Added:

- pnpm and uv workspaces: `apps/web`, `packages/ui`, `packages/scenes`, `packages/schemas`, `packages/api-client`, `workers/scene-check`, `infra`, `services/api`, `services/maths-core`.
- Next.js 16 hello page that calls services/api through the backend-for-frontend boundary, with a 60-second ES256 service token (ADR-0008). FastAPI services with health and hello endpoints; maths-core checks a shared service token.
- TypeScript API client generated from the services/api OpenAPI document, with a CI drift check.
- `docker compose`: PostgreSQL 16, Redis 7.4, S3Mock, ElasticMQ and Mailpit, on ports that avoid 3000, 5432 and 8000.
- `pnpm keys:dev` to create local service-token keys and the maths-core token without printing them.
- Tooling: ESLint, Prettier, a no-dash check, TypeScript strict, Vitest, ruff, strict mypy, pytest, Playwright with axe across 375, 768 and 1280 px in light, dark and reduced motion.
- GitHub Actions CI: checks, API client drift, CDK synth, E2E with screenshots as artifacts.
- AWS CDK skeleton for eu-west-2 (network, data, services stacks), synthesised only.
- Claude Code setup: CLAUDE.md, permission rules, a PreToolUse guard hook and a Stop hook (both tested), path rules, review agents and the `milestone-review` skill.
- Compliance skeletons: DPIA, Children's Code checklist, DfE standards matrix, governance, runbooks.
- ADR-0016 (S3Mock and ElasticMQ instead of LocalStack), ADR-0017 (TypeScript 5.9 and ESLint 9) and ADR-0018 (the `system` role; routes name the roles they accept).

Changed after the M0 code and security reviews: stricter service-token verification, safer maths-core token handling, `server-only` on secret-handling modules, a stronger guard hook that fails closed, a Stop hook that reports when it gives up, wider `.gitignore` coverage of secrets, and an infra skeleton that synthesises without AWS lookups. Details are in the PLAN.md evidence log.
