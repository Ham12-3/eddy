import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { after, describe, it } from "node:test";

import { windowsKits } from "./windows-kits.mjs";

describe("the Windows SDK's packaging tools", () => {
  const root = mkdtempSync(path.join(tmpdir(), "eddy-kits-"));
  after(() => rmSync(root, { recursive: true, force: true }));
  for (const version of ["10.0.19041.0", "10.0.22621.0", "10.0.26100.0"]) {
    mkdirSync(path.join(root, version, "x64"), { recursive: true });
  }
  // The newest has no makeappx, so it cannot be used.
  writeFileSync(path.join(root, "10.0.19041.0", "x64", "makeappx.exe"), "");
  writeFileSync(path.join(root, "10.0.22621.0", "x64", "makeappx.exe"), "");
  mkdirSync(path.join(root, "x64"));

  it("are the newest installed set that has makeappx", () => {
    assert.deepEqual(windowsKits({}, root), {
      ELECTRON_BUILDER_WINDOWS_KITS_PATH: path.join(root, "10.0.22621.0", "x64"),
    });
  });

  it("leave a path that is already set, and need an SDK to be installed", () => {
    assert.deepEqual(windowsKits({ ELECTRON_BUILDER_WINDOWS_KITS_PATH: "D:\\kits" }, root), {});
    assert.deepEqual(windowsKits({}, path.join(root, "missing")), {});
  });
});
