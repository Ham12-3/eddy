# Eddy landing page

Run `node apps/landing/build.mjs` from the repository root. Serve `apps/landing/dist` with any static web server. The build also creates `dist/Eddy.html`, which includes the artwork, fonts and interactive lesson in one file and opens offline.

Eddy is free. The download button points at `Eddy-Setup.exe` on the newest GitHub release, which the Windows desktop workflow publishes when a version tag such as `v0.1.2` is pushed. Set `EDDY_DOWNLOAD_URL` to point the button somewhere else. Keep the installer out of the site directory: at about 450 MB it belongs on the release, not in the page.

The site is hosted on Vercel as the project `eddy-gcse-maths` (https://eddy-gcse-maths.vercel.app), deployed by hand: build, then run `vercel deploy --prod` from `dist`. `EDDY_DOWNLOAD_SOON=1` shows "Free download coming soon" in place of the button, for when no release exists yet.

`public/privacy.html` is the app's full privacy notice, word for word, for the Microsoft Store listing; `apps/web/src/content/privacy-website.test.ts` fails if it drifts from `apps/web/src/content/privacy-local.tsx`. `public/vercel.json` serves it at `/privacy`.
