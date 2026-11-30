/**
 * The age check (SPEC.md section 4.1, ADR-0032), for making a profile in the desktop app.
 *
 * Eddy asks for a month and year of birth, never the day, and stores nothing for anyone under
 * 13. After an under-13 answer a short-lived cookie stops an immediate retry, and nothing else
 * is kept.
 */
import "server-only";

import { cookies } from "next/headers";

const STOP_COOKIE = "eddy_age_stop";
export const MINIMUM_AGE = 13;

export async function stoppedByAge(): Promise<boolean> {
  return (await cookies()).get(STOP_COOKIE)?.value === "1";
}

/**
 * Stops an immediate retry after an under-13 answer. The desktop app is one browser shared by a
 * household, so it lasts a few minutes: a younger child's try must not shut an older brother or
 * sister out for long.
 */
export async function stopForAge(minutes: number): Promise<void> {
  (await cookies()).set(STOP_COOKIE, "1", {
    httpOnly: true,
    sameSite: "lax",
    // Eddy is served over plain HTTP on this computer only (127.0.0.1), where a secure cookie
    // would never be sent back.
    secure: false,
    path: "/",
    maxAge: minutes * 60,
  });
}

/**
 * Whole years, counting the birth month itself as not yet reached: with no day of birth, someone
 * is treated as 13 only from the month after they turn 13. Matches services/api `age_on`.
 */
export function ageOn(today: Date, birthYear: number, birthMonth: number): number {
  // UTC, as services/api counts it, so the two never disagree around midnight.
  let age = today.getUTCFullYear() - birthYear;
  if (today.getUTCMonth() + 1 <= birthMonth) age -= 1;
  return age;
}
