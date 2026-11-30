import { Button } from "@eddy/ui";

import { switchProfile } from "@/app/(site)/profiles/actions";

/** Back to the profile picker: the next person chooses their own profile (ADR-0036). */
export function SignOutButton() {
  return (
    <form action={switchProfile}>
      <Button type="submit" variant="quiet" className="px-0!">
        Switch profile
      </Button>
    </form>
  );
}
