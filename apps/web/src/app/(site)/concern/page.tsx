import type { Metadata } from "next";

import { Page } from "@/components/Page";

export const metadata: Metadata = { title: "If you are worried about something" };

/**
 * Always reachable from the footer and the lesson (SPEC.md section 4.5). Eddy runs only on this
 * computer and cannot pass a report to anyone, so this page must not look as if it can: it says
 * who can help (ADR-0036).
 */
export default function ConcernPage() {
  return (
    <Page
      title="If you are worried about something"
      lead="Eddy runs only on this computer, so it cannot pass a message on to anyone. These people can help."
    >
      <section aria-labelledby="now" className="mb-8">
        <h2 id="now" className="m-0 mb-3 text-h3">
          If you need help now
        </h2>
        <ul className="m-0 flex flex-col gap-2 pl-6">
          <li>In an emergency, call 999.</li>
          <li>Childline: call 0800 1111, free, any time.</li>
          <li>Shout: text SHOUT to 85258, free, any time.</li>
        </ul>
      </section>
      <p className="m-0">
        If something in Eddy worried you or felt wrong, tell an adult you trust, such as a teacher,
        your school nurse or someone in your family.
      </p>
    </Page>
  );
}
