import { NextResponse, type NextRequest } from "next/server";

import { isAdminPreviewEnabled } from "@/lib/admin-preview";
import { isLoopbackHost } from "@/lib/local-mode";
import { isOwnWindow, WINDOW_COOKIE, windowSecret } from "@/lib/window-secret";

/**
 * Checks every request before any layout, page, action or metadata runs, for HTML and RSC
 * requests alike (ADR-0036).
 *
 * - Eddy answers only requests addressed to this computer by name: a profile opens without a
 *   password, so a web page must not be able to pose as Eddy's own origin by pointing a domain
 *   name at 127.0.0.1.
 * - In the desktop app Eddy answers only its own window: another program or Windows account on
 *   the computer can reach a local port, so every request must carry the secret the shell gave
 *   its window at this launch (`lib/window-secret.ts`).
 * - Admin pages have no sign-in, so outside the preview they are a 404.
 * - Eddy has no front page: the start sends a student to their next step, which is the profile
 *   picker when no profile is open.
 */
export function proxy(request: NextRequest): NextResponse {
  if (!isLoopbackHost(request.headers.get("host"), process.env.PORT)) {
    return new NextResponse(null, { status: 400 });
  }
  const secret = windowSecret();
  if (secret && !isOwnWindow(request.cookies.get(WINDOW_COOKIE)?.value, secret)) {
    return new NextResponse(null, { status: 403 });
  }
  const path = request.nextUrl.pathname;
  if (path === "/") return NextResponse.redirect(new URL("/welcome", request.url));
  if ((path === "/admin" || path.startsWith("/admin/")) && !isAdminPreviewEnabled()) {
    return new NextResponse(null, { status: 404 });
  }
  return NextResponse.next();
}

// Every page, action and route handler, so the checks cover them all. Only the built static
// files are left out: they hold nothing about anyone.
export const config = { matcher: ["/((?!_next/static|_next/image).*)"] };
