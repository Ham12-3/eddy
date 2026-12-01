import type { Metadata } from "next";

import { Page } from "@/components/Page";
import { LocalChildPrivacyNotice, LocalDraftNote } from "@/content/privacy-local";

export const metadata: Metadata = { title: "Privacy notice" };

export default function PrivacyPage() {
  return (
    <Page title="Your privacy" lead="What Eddy keeps about you, why, and what you can do about it.">
      <LocalDraftNote />
      <LocalChildPrivacyNotice />
    </Page>
  );
}
