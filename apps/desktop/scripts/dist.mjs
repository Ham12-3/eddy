// pnpm --filter @eddy/desktop dist            the set-up program for students
// pnpm --filter @eddy/desktop dist:preview    the same, as a preview build
// pnpm --filter @eddy/desktop dist:store      the Microsoft Store package (MSIX)
//
// Builds the current checkout before running electron-builder. The Store package takes its
// identity from EDDY_STORE_IDENTITY_NAME, EDDY_STORE_PUBLISHER and
// EDDY_STORE_PUBLISHER_DISPLAY_NAME (Partner Center, Product identity); without them it is a
// local test package that installs only in Developer Mode.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

import { LOCAL_TEST_IDENTITY, storeIdentity } from "../electron-builder.config.mjs";
import { desktopDir, resourcesDir } from "./paths.mjs";
import { windowsKits } from "./windows-kits.mjs";

const preview = process.argv.includes("--preview");
const store = process.argv.includes("--store");

if (process.platform !== "win32") {
  console.error("Build the Windows installer on Windows. For Mac development use pnpm dev:mac.");
  process.exit(1);
}

const rebuilt = spawnSync("pnpm", ["run", "build"], {
  cwd: desktopDir,
  stdio: "inherit",
  shell: true,
});
if (rebuilt.status !== 0) {
  console.error("dist: could not build Eddy. No installer was made.");
  if (rebuilt.error) console.error(rebuilt.error.message);
  process.exit(rebuilt.status ?? 1);
}

for (const part of [
  "web",
  "scene-check",
  "python",
  "postgres",
  "data",
  "hints/model.gguf",
  "hints/llama-completion.exe",
]) {
  if (!existsSync(path.join(resourcesDir, part))) {
    console.error(`dist: the build did not produce resources/${part}.`);
    process.exit(1);
  }
}

const built = spawnSync(
  "pnpm",
  [
    "exec",
    "electron-builder",
    "--config",
    "electron-builder.config.mjs",
    "--win",
    ...(store ? ["appx"] : []),
  ],
  {
    cwd: desktopDir,
    env: {
      ...process.env,
      EDDY_DESKTOP_PREVIEW: preview ? "1" : "0",
      ...(store ? windowsKits() : {}),
    },
    stdio: "inherit",
    shell: true,
  },
);
if (built.status === 0) {
  console.log(preview ? "dist: a preview build." : "dist: a build for students.");
  if (store && storeIdentity(process.env) === LOCAL_TEST_IDENTITY) {
    console.log(
      "dist: the Store package has the local test identity. Set the EDDY_STORE_* values from " +
        "Partner Center before uploading it.",
    );
  }
}
process.exit(built.status ?? 1);
