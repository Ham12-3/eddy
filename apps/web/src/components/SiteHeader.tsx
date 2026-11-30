import { linkClassName } from "@eddy/ui";
import NextLink from "next/link";

import { SignOutButton } from "./SignOutButton";

const NAV = [
  { href: "/home", label: "Today" },
  { href: "/review", label: "Review" },
  { href: "/progress", label: "Progress" },
  { href: "/settings", label: "Settings" },
] as const;

/**
 * The wordmark and, with a profile open, the places a student goes, the profile's name and the
 * way back to the picker. While the student shares their progress with whoever is at the
 * computer, every page says so, with a way to see exactly what is shown (ADR-0036).
 */
export function SiteHeader({
  open,
  shared,
  name = null,
}: {
  /** Whether a profile is open. */
  open: boolean;
  /** Whether the open profile shares its progress on this computer. */
  shared: boolean;
  /** The open profile's nickname. */
  name?: string | null;
}) {
  return (
    <header className="border-b border-rule">
      <div className="px-4 py-3 md:px-8">
        <div className="flex max-w-[68ch] flex-wrap items-center justify-between gap-x-6 gap-y-2 md:ml-[10vw]">
          <NextLink
            href={open ? "/home" : "/profiles"}
            className="inline-flex min-h-11 items-center font-display text-h4 font-semibold text-ink no-underline"
          >
            Eddy
          </NextLink>
          {open ? (
            <nav aria-label="Main" className="flex flex-wrap items-center gap-x-5 gap-y-1">
              {NAV.map((item) => (
                <NextLink
                  key={item.href}
                  href={item.href}
                  className={`${linkClassName} inline-flex min-h-11 items-center`}
                >
                  {item.label}
                </NextLink>
              ))}
              {name ? (
                <span className="inline-flex min-h-11 items-center text-ink-muted">{name}</span>
              ) : null}
              <SignOutButton />
            </nav>
          ) : null}
        </div>
      </div>
      {open && shared ? (
        <p
          role="note"
          className="m-0 border-t border-rule bg-paper-raised px-4 text-caption md:px-8"
        >
          <span className="md:ml-[10vw]">
            Your progress is shared with people using this computer.{" "}
            <NextLink
              href="/settings/parent-view"
              className={`${linkClassName} inline-flex min-h-11 items-center`}
            >
              See what they see
            </NextLink>
          </span>
        </p>
      ) : null}
    </header>
  );
}
