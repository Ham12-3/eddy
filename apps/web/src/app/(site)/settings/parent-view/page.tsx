import { ErrorState } from "@eddy/ui";
import type { Metadata } from "next";

import { Page } from "@/components/Page";
import { ParentDashboard } from "@/components/ParentDashboard";
import { requireStudent } from "@/lib/session";

export const metadata: Metadata = { title: "What a parent or carer sees" };

/**
 * Exactly what anyone who opens "For parents and carers" on this computer sees, once the student
 * has switched sharing on (SPEC.md section 4.4, ADR-0036).
 */
export default async function ParentViewPage() {
  const { api } = await requireStudent({ onboarding: true });
  const mine = (await api.GET("/v1/local/me/parent-view")).data;
  const lead =
    mine === undefined
      ? "What a parent or carer at this computer would see."
      : mine.on
        ? "This is exactly what anyone who opens For parents and carers on this computer sees. Nothing else is shown."
        : "Sharing is off, so nobody sees this. It is what would be shown if you switched sharing on in Settings.";
  return (
    <Page title="What a parent or carer sees" lead={lead}>
      {mine ? (
        <ParentDashboard data={mine.progress} />
      ) : (
        <ErrorState title="This could not be loaded" headingLevel={2}>
          <p className="m-0">Try again in a moment.</p>
        </ErrorState>
      )}
    </Page>
  );
}
