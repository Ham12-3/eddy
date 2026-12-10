import { cp, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = new URL("./", import.meta.url);
const assets = new URL("public/", root);
const output = new URL("dist/", root);
/**
 * A public HTTPS link, escaped for an attribute.
 * @param {string} link
 * @param {string} what
 */
function safeHref(link, what) {
  const url = new URL(link);
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error("Use a public HTTPS " + what + " URL.");
  }
  return url.href.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}

// Eddy is free. The direct download is the installer on the newest GitHub release, which the
// Windows desktop workflow publishes under this fixed name whenever a version tag is pushed.
const download = safeHref(
  process.env.EDDY_DOWNLOAD_URL?.trim() ||
    "https://github.com/Ham12-3/eddy/releases/latest/download/Eddy-Setup.exe",
  "download",
);
// Once Eddy is on the Microsoft Store, set EDDY_STORE_URL to its listing
// (https://apps.microsoft.com/detail/<Store ID>). The Store copy is signed by Microsoft, so it
// installs with no warning and updates itself; the direct download stays for computers
// without the Store.
const storeLink = process.env.EDDY_STORE_URL?.trim();
// Before the first release exists the download link would answer "not found", so
// EDDY_DOWNLOAD_SOON=1 shows that the free download is on its way instead.
const soon = process.env.EDDY_DOWNLOAD_SOON === "1";
const action = soon
  ? '<p class="closed">Free download coming soon</p><p class="buy-note">Eddy will be free to download here very shortly.</p>'
  : storeLink
    ? '<a class="button purchase" href="' +
      safeHref(storeLink, "Microsoft Store") +
      '">Get it from the Microsoft Store</a><p class="buy-note">Free. Installs and updates through the Microsoft Store. No Store on your PC? <a href="' +
      download +
      '">Download the installer</a> (about 450 MB).</p>'
    : '<a class="button purchase" href="' +
      download +
      '">Download for Windows</a><p class="buy-note">Free. 64-bit Windows, about 450 MB.</p>';
await mkdir(output, { recursive: true });
await cp(assets, output, { recursive: true });
const template = await readFile(new URL("index.template.html", root), "utf8");
const html = template.replace("<!--DOWNLOAD-->", () => action);
await writeFile(new URL("index.html", output), html);

// The downloadable edition also works when forwarded as a single email attachment.
const readAsset = (filename) => readFile(new URL(filename, assets), "utf8");
async function dataUrl(filename, mime) {
  const bytes = await readFile(new URL(filename, assets));
  return "data:" + mime + ";base64," + bytes.toString("base64");
}
let css = await readAsset("style.css");
const fontRefs = [...css.matchAll(/url\((fonts\/[^)]+\.woff2)\)/g)];
for (const [url, path] of fontRefs)
  css = css.replace(url, "url(" + (await dataUrl(path, "font/woff2")) + ")");
const script = await readAsset("lesson.js");
const licenceFiles = (await readdir(new URL("fonts/", assets))).filter((name) =>
  name.endsWith("LICENSE.txt"),
);
const fontLicences = await Promise.all(licenceFiles.map((name) => readAsset("fonts/" + name)));
let standalone = html
  .replace('<link rel="stylesheet" href="style.css">', () => "<style>" + css + "</style>")
  .replace('<script src="lesson.js" defer></script>', () => "<script>" + script + "</script>")
  .replace(
    "</body>",
    () =>
      '<script type="text/plain" id="font-licences">' +
      fontLicences.join("\n") +
      "</script></body>",
  );
for (const [asset, mime] of [
  ["mark.svg", "image/svg+xml"],
  ["canal-sky.webp", "image/webp"],
  ["meadow.webp", "image/webp"],
  ["number-study.webp", "image/webp"],
  ["algebra-study.webp", "image/webp"],
  ["geometry-study.webp", "image/webp"],
  ["today-screen.webp", "image/webp"],
]) {
  const uri = await dataUrl(asset, mime);
  standalone = standalone.replaceAll('="' + asset + '"', '="' + uri + '"');
}
await writeFile(new URL("Eddy.html", output), standalone);
console.log("Built website and standalone page in " + fileURLToPath(output));
