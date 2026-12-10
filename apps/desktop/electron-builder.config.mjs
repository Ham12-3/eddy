// pnpm --filter @eddy/desktop dist           a build for students
// pnpm --filter @eddy/desktop dist:preview   a preview build for the people making Eddy
// pnpm --filter @eddy/desktop dist:store     the Microsoft Store package (ADR-0038)
//
// Packs the shell and the built parts (`resources/`, made by `pnpm build`) into one Windows
// set-up program (ADR-0036), or into an MSIX package for the Microsoft Store. Either installs
// for the person who runs it, with no administrator rights, and needs no internet then or
// afterwards.

/**
 * The Store package's identity. Partner Center gives all three on the app's Product identity
 * page once the name "Eddy" is reserved; they are public, not secrets. Until they are set the
 * package carries a local test identity: it installs on a computer in Developer Mode, but the
 * Store refuses it.
 * @param {NodeJS.ProcessEnv} env
 */
export function storeIdentity(env) {
  const identityName = env.EDDY_STORE_IDENTITY_NAME?.trim();
  const publisher = env.EDDY_STORE_PUBLISHER?.trim();
  const publisherDisplayName = env.EDDY_STORE_PUBLISHER_DISPLAY_NAME?.trim();
  if (identityName && publisher && publisherDisplayName) {
    return { identityName, publisher, publisherDisplayName };
  }
  return LOCAL_TEST_IDENTITY;
}

export const LOCAL_TEST_IDENTITY = Object.freeze({
  identityName: "Eddy.LocalTest",
  publisher: "CN=Eddy Local Test",
  publisherDisplayName: "Eddy",
});

/**
 * @param {{ preview: boolean }} options A preview uses the development environment and
 *   identifies itself in the installer name.
 * @returns {import("electron-builder").Configuration}
 */
export function configFor({ preview }) {
  return {
    appId: "uk.eddy.desktop",
    productName: "Eddy",
    copyright: "Eddy",
    // `store/` holds the Microsoft Store package's manifest and tiles (`appx`, below).
    directories: { output: "release", buildResources: "store" },
    // The installed folder and its entry in Windows are named after `name`, not after the
    // workspace package ("@eddy/desktop"). The preview flag in package.json is for running from
    // source; what is packed carries the one chosen here.
    extraMetadata: { name: "eddy", eddy: { preview } },
    // The shell itself: a handful of files with no dependencies of their own.
    files: [
      "package.json",
      "src/*.mjs",
      "src/starting.html",
      "src/tokens.css",
      // Tests, and the two helpers only the tests use.
      "!src/*.test.mjs",
      "!src/run-services.mjs",
      "!src/node-child.mjs",
    ],
    // Everything the shell runs: the web server, the scene service, the two Python programs,
    // PostgreSQL and the curriculum. The shell finds it as `<resources>/eddy`.
    extraResources: [{ from: "resources", to: "eddy" }],
    asar: true,
    npmRebuild: false,
    // Eddy never looks for a newer copy of itself: that would be a request to the internet.
    publish: null,
    win: {
      target: [{ target: "nsis", arch: ["x64"] }],
    },
    nsis: {
      // One step, for this Windows account only: no administrator password is asked for, so the
      // helper that asks for one is left out.
      oneClick: true,
      perMachine: false,
      packElevateHelper: false,
      artifactName: preview
        ? "Eddy-Preview-Setup-${version}.${ext}"
        : "Eddy-Setup-${version}.${ext}",
      shortcutName: "Eddy",
      // Removing the program leaves the student's work where it is: the data folder under the
      // Windows account's local app-data folder (apps/desktop/README.md). The full privacy
      // notice says how to remove that too.
      deleteAppDataOnUninstall: false,
    },
    // The Microsoft Store package (`pnpm dist:store`). The Store signs it after certification,
    // so it needs no certificate of ours and Windows shows no unknown-publisher warning.
    appx: {
      ...storeIdentity(process.env),
      applicationId: "Eddy",
      displayName: preview ? "Eddy Preview" : "Eddy",
      backgroundColor: "#223d36", // cliche-lint-allow: raw-colour (the Store tile matches the Eddy mark, not a page)
      languages: ["en-GB"],
      artifactName: preview
        ? "Eddy-Preview-Store-${version}.${ext}"
        : "Eddy-Store-${version}.${ext}",
      // Write virtualisation is off so profiles stay in %LOCALAPPDATA%\Eddy, as with the set-up
      // program, and survive removing the app (store/AppxManifest.xml says why).
      customManifestPath: "AppxManifest.xml",
      capabilities: ["runFullTrust", "unvirtualizedResources"],
      // Windows 10 version 2004, the first to read desktop6:FileSystemWriteVirtualization.
      minVersion: "10.0.19041.0",
      maxVersionTested: "10.0.26100.0",
    },
    // The shell is only ever Eddy. It cannot be turned into a general script runner, told what
    // to load by an environment variable, or opened to a debugger, and its own code is loaded
    // only from the packed archive, checked against what was packed.
    //
    // That check covers the shell's few files and nothing else. The services under
    // `resources/eddy` are plain files in a folder the Windows account can write to, and nothing
    // is code-signed, so none of this stops a program already running as that person from
    // changing Eddy. It stops Eddy being misused through its environment or command line.
    electronFuses: {
      runAsNode: false,
      enableNodeOptionsEnvironmentVariable: false,
      enableNodeCliInspectArguments: false,
      enableEmbeddedAsarIntegrityValidation: true,
      onlyLoadAppFromAsar: true,
      enableCookieEncryption: true,
      // grantFileProtocolExtraPrivileges stays on. With it off the packed app could not load its
      // starting page from the archive (ERR_FILE_NOT_FOUND, tried on 26 November 2026). The
      // window may load exactly that page and its stylesheet from a file and nothing else
      // (src/window-policy.mjs).
    },
  };
}

export default configFor({ preview: process.env.EDDY_DESKTOP_PREVIEW === "1" });
