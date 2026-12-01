import { redirect } from "next/navigation";

import { onboardingStep, requireStudent } from "@/lib/session";

/** Where a student lands after opening a profile: their next step, or today. */
export default async function WelcomePage() {
  const { me } = await requireStudent({ onboarding: true });
  redirect(onboardingStep(me) ?? "/home");
}
