# Eddy landing page

Run `node apps/landing/build.mjs` from the repository root. Serve `apps/landing/dist` with any static web server. The build also creates `dist/Eddy.html`, which includes the artwork, fonts and interactive lesson in one file and opens offline.

Eddy is free. The download button points at `Eddy-Setup.exe` on the newest GitHub release, which the Windows desktop workflow publishes when a version tag such as `v0.1.2` is pushed. Set `EDDY_DOWNLOAD_URL` to point the button somewhere else. Keep the installer out of the site directory: at about 450 MB it belongs on the release, not in the page.

The landing page workflow (`.github/workflows/landing.yml`) builds this folder and publishes it to GitHub Pages on every push to `master` that changes it.

