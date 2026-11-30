/**
 * Eddy is a desktop app (ADR-0036): one computer, no internet, no email and no accounts. A
 * student picks a profile instead of signing in. These are the rules for who the web server
 * answers.
 */

const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * Whether a request's Host header names this computer. Eddy answers nothing else: a web page
 * that points its own domain name at 127.0.0.1 (DNS rebinding) would otherwise be the same
 * origin as Eddy and could open a profile.
 */
export function isLoopbackHost(host: string | null | undefined, port?: string): boolean {
  if (!host) return false;
  const value = host.trim().toLowerCase();
  const name = value.replace(/:\d+$/, "");
  if (!LOOPBACK.has(name)) return false;
  // When this server knows its own port (the desktop shell sets it), the Host must name it.
  return port ? value === `${name}:${port}` : true;
}
