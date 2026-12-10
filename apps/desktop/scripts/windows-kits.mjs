// Where to find the Windows SDK's packaging tools for the Store package (scripts/dist.mjs).
import { existsSync, readdirSync } from "node:fs";
import path from "node:path";

/**
 * The installed Windows SDK's packaging tools, newest first. electron-builder's own copies of
 * makeappx and makepri fail on some computers (makepri PRI191, or makeappx not starting), and
 * the SDK's work wherever it is installed, as on GitHub's Windows runners. Returns the setting
 * that points electron-builder at them, or nothing to let it use its own.
 * @returns {Record<string, string>}
 */
export function windowsKits(
  env = process.env,
  root = path.join(
    env["ProgramFiles(x86)"] ?? "C:\\Program Files (x86)",
    "Windows Kits",
    "10",
    "bin",
  ),
) {
  if (env.ELECTRON_BUILDER_WINDOWS_KITS_PATH) return {};
  if (!existsSync(root)) return {};
  const versions = readdirSync(root)
    .filter((name) => /^10\.0\.\d+\.\d+$/.test(name))
    .filter((name) => existsSync(path.join(root, name, "x64", "makeappx.exe")))
    .sort((a, b) => Number(b.split(".")[2]) - Number(a.split(".")[2]));
  const newest = versions[0];
  if (!newest) return {};
  return { ELECTRON_BUILDER_WINDOWS_KITS_PATH: path.join(root, newest, "x64") };
}
