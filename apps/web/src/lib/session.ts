/**
 * The open profile, for server components and actions (ADR-0036).
 *
 * There is no sign-in: `currentUser` is the profile opened from the picker, read from its signed
 * cookie (`lib/local-profile.ts`). A profile is a student account, so every call carries a
 * 60-second token with the account id as the subject and the role `student` (ADR-0018), and
 * services/api still refuses one that has been deleted.
 */
import "server-only";

import type { ApiClient, components } from "@eddy/api-client";
import { redirect } from "next/navigation";
import { cache } from "react";

import { apiClientFor } from "./api";
import { readProfile } from "./local-profile";
import { PRIVACY_NOTICE_VERSION } from "./notices";

export type Me = components["schemas"]["MeOut"];
export type Preferences = components["schemas"]["Preferences"];

export interface SignedIn {
  id: string;
  role: string;
}

/** Where someone with no profile open is sent. */
export const PICKER = "/profiles";

export const currentUser = cache(async (): Promise<SignedIn | null> => {
  const id = await readProfile();
  return id ? { id, role: "student" } : null;
});

export async function studentApi(user: SignedIn): Promise<ApiClient> {
  return apiClientFor({ subject: user.id, role: "student" });
}

/** The open profile's account, or null when none is open. */
export const currentStudent = cache(async (): Promise<{ user: SignedIn; me: Me } | null> => {
  const user = await currentUser();
  if (!user) return null;
  const api = await studentApi(user);
  const { data } = await api.GET("/v1/me");
  return data ? { user, me: data } : null;
});

/**
 * For the layout and header: the open profile, or null, never an error. A page with no profile
 * open must still render when the API is down or still starting.
 */
export async function signedInStudent(): Promise<{ user: SignedIn; me: Me } | null> {
  try {
    return await currentStudent();
  } catch {
    return null;
  }
}

/** What a student must do before learning, in order, or null when they are ready. */
export function onboardingStep(me: Me): "/welcome/privacy" | "/welcome/set-up" | null {
  const acknowledged = me.notices.some(
    (notice) => notice.notice_key === "privacy" && notice.version === PRIVACY_NOTICE_VERSION,
  );
  if (!acknowledged) return "/welcome/privacy";
  if (!me.profile.setup_completed_at) return "/welcome/set-up";
  return null;
}

/**
 * For pages a student uses: sends anyone with no profile open to the picker, and a student who
 * has not acknowledged the privacy notice or set up yet to that step first.
 */
export async function requireStudent(options: { onboarding?: boolean } = {}): Promise<{
  user: SignedIn;
  me: Me;
  api: ApiClient;
}> {
  const current = await currentStudent();
  if (!current) redirect(PICKER);
  if (!options.onboarding) {
    const step = onboardingStep(current.me);
    if (step) redirect(step);
  }
  return { ...current, api: await studentApi(current.user) };
}
