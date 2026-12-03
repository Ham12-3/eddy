// The web server the desktop app ships: it must start with plain Node from its own folder, with
// its packages laid out as ordinary folders, and behave as the desktop app (local mode).
// Skips when it has not been built (`pnpm --filter @eddy/desktop build:web`).
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, lstatSync, readdirSync, readFileSync } from "node:fs";
import { createServer } from "node:net";
import path from "node:path";
import { after, before, describe, it } from "node:test";

import { repoRoot, resourcesDir } from "./paths.mjs";

const root = path.join(resourcesDir, "web");
const app = path.join(root, "apps/web");

/** @returns {Promise<number>} a port nothing is listening on */
function freePort() {
  return new Promise((resolve, reject) => {
    const probe = createServer();
    probe.once("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const address = probe.address();
      const port = typeof address === "object" && address ? address.port : 0;
      probe.close(() => resolve(port));
    });
  });
}

/** @param {string} dir @returns {string[]} every link under `dir` */
function links(dir) {
  const found = [];
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry);
    const stats = lstatSync(full);
    if (stats.isSymbolicLink()) found.push(full);
    else if (stats.isDirectory()) found.push(...links(full));
  }
  return found;
}

describe("the web server bundle", { skip: !existsSync(app) && "not built" }, () => {
  /** @type {import("node:child_process").ChildProcess} */
  let child;
  let base = "";
  let port = 0;

  before(async () => {
    port = await freePort();
    base = `http://127.0.0.1:${port}`;
    child = spawn(process.execPath, ["server.js"], {
      cwd: app,
      env: {
        PATH: process.env.PATH,
        SystemRoot: process.env.SystemRoot,
        PORT: String(port),
        HOSTNAME: "127.0.0.1",
        // Random-looking and long enough; nothing here is a real secret.
        AUTH_SECRET: "bundle-test-secret-bundle-test-secret-0123",
      },
      stdio: ["ignore", "pipe", "pipe"],
    });
    let output = "";
    child.stdout?.on("data", (chunk) => (output += chunk));
    child.stderr?.on("data", (chunk) => (output += chunk));
    for (let tries = 0; tries < 200; tries += 1) {
      if (output.includes("Ready")) return;
      if (child.exitCode !== null) break;
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    throw new Error(`The web server did not start:\n${output}`);
  });

  after(() => {
    child?.kill();
  });

  it("carries no links: an installer can pack it as plain files", () => {
    assert.deepEqual(links(root), []);
  });

  it("says nothing of the computer it was built on", () => {
    // Next records its build folder, which holds the developer's Windows user name.
    const here = repoRoot.replaceAll("\\", "/").toLowerCase();
    for (const file of ["server.js", ".next-desktop/required-server-files.json"]) {
      const text = readFileSync(path.join(app, file), "utf8")
        .replaceAll("\\\\", "/")
        .replaceAll("\\", "/")
        .toLowerCase();
      assert.ok(!text.includes(here), `${file} names ${repoRoot}`);
    }
  });

  it("carries no settings file of the developer's", () => {
    /** @param {string} dir @returns {string[]} */
    const envFiles = (dir) =>
      readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) return envFiles(full);
        return entry.name.startsWith(".env") ? [full] : [];
      });
    assert.deepEqual(envFiles(root), []);
  });

  it("serves the desktop privacy notice and its styles", async () => {
    const page = await fetch(`${base}/privacy`);
    assert.equal(page.status, 200);
    const html = await page.text();
    assert.match(html, /You can write a reply in English/);
    assert.match(html, /Your words stay in the lesson window/);
    const stylesheet = /\/_next\/static\/[^"]+\.css/.exec(html)?.[0];
    assert.ok(stylesheet, "the page links a stylesheet");
    assert.equal((await fetch(`${base}${stylesheet}`)).status, 200);
  });

  it("has no sign-in: the picker is the way in", async () => {
    for (const path of ["/sign-in", "/join", "/parent", "/api/auth/session"]) {
      assert.equal((await fetch(`${base}${path}`)).status, 404, path);
    }
    // The start of this very server sends a visitor on within it (the window refuses any other
    // origin): to their next step, which with no profile open is the picker.
    const start = await fetch(`${base}/`, { redirect: "manual" });
    assert.equal(start.status, 307);
    assert.equal(new URL(start.headers.get("location") ?? "", base).href, `${base}/welcome`);
    // No API is running here, so the picker says it is still starting, and does not crash.
    const picker = await fetch(`${base}/profiles`);
    assert.equal(picker.status, 200);
    assert.match(await picker.text(), /Eddy is still starting/);
  });

  it("answers only requests addressed to this computer", async () => {
    // fetch() will not send a different Host, so this one request is made by hand.
    const { request } = await import("node:http");
    const status = await new Promise((resolve, reject) => {
      const call = request(
        { host: "127.0.0.1", port, path: "/profiles", headers: { host: "attacker.example" } },
        (response) => {
          response.resume();
          resolve(response.statusCode);
        },
      );
      call.on("error", reject);
      call.end();
    });
    assert.equal(status, 400);
  });
});
