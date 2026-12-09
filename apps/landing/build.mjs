import { cp, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const root = new URL("./", import.meta.url);
const assets = new URL("public/", root);
const output = new URL("dist/", root);
// Eddy is free. The button downloads the installer attached to the newest GitHub release, which
// the Windows desktop workflow publishes under this fixed name whenever a version tag is pushed.
const downloadLink =
  process.env.EDDY_DOWNLOAD_URL?.trim() ||
  "https://github.com/Ham12-3/eddy/releases/latest/download/Eddy-Setup.exe";
const download = new URL(downloadLink);
if (download.protocol !== "https:" || download.username || download.password) {
  throw new Error("Use a public HTTPS download URL.");
}
const href = download.href
  .replaceAll("&", "&amp;")
  .replaceAll('"', "&quot;")
  .replaceAll("<", "&lt;");
const action =
  '<a class="button purchase" href="' +
  href +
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
