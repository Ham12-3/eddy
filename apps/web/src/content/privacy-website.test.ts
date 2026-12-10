import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// The website publishes the app's full privacy notice (apps/landing/public/privacy.html), which
// the Microsoft Store links to. Every sentence of the notice in the app must appear there word
// for word, so the two cannot drift apart.

const read = (path: string) => readFileSync(new URL(path, import.meta.url), "utf8");

/** Visible text: tags, JSX whitespace and entities removed, spaces collapsed. */
function text(markup: string) {
  return markup
    .replace(/\{" "\}/g, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim();
}

function fullNoticeSentences() {
  const source = read("./privacy-local.tsx");
  const body = source.slice(source.indexOf("export function LocalFullPrivacyNotice"));
  const titles = [...body.matchAll(/<Section title="([^"]+)">/g)].map((match) => match[1] ?? "");
  const jsx = body.slice(body.indexOf("return ("));
  const sentences = text(jsx.replace(/^return \(/, "").replace(/\);\s*}\s*$/, ""))
    .split(/(?<=[.:])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 0);
  return { titles, sentences };
}

describe("the privacy notice on the website", () => {
  const page = text(read("../../../landing/public/privacy.html"));
  const { titles, sentences } = fullNoticeSentences();

  it("has every section of the app's full notice", () => {
    expect(titles.length).toBeGreaterThan(5);
    for (const title of titles) expect(page).toContain(title);
  });

  it("says everything the app's full notice says, word for word", () => {
    expect(sentences.length).toBeGreaterThan(20);
    for (const sentence of sentences) expect(page).toContain(sentence);
  });
});
