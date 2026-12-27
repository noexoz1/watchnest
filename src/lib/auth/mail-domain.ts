import "server-only";

import { Resolver } from "node:dns/promises";

/**
 * Whether the part after the @ can receive mail at all, from its public DNS
 * records. Whether one mailbox exists can't be asked reliably; the code we send
 * finds that out. When in doubt (no answer in time) the address is accepted.
 */
export async function canReceiveMail(email: string): Promise<boolean> {
  const domain = email.slice(email.lastIndexOf("@") + 1);
  // The automatic tests use addresses that never exist (see lib/mail.ts).
  if (process.env.NODE_ENV !== "production" && domain.endsWith(".test")) return true;

  const dns = new Resolver({ timeout: 2000, tries: 1 });
  try {
    const servers = await dns.resolveMx(domain);
    // A single empty server name means "this domain takes no mail" (RFC 7505).
    return servers.some((server) => server.exchange !== "" && server.exchange !== ".");
  } catch (error) {
    if (codeOf(error) === "ENOTFOUND") return false;
    if (codeOf(error) !== "ENODATA") return true;
  }
  // No mail server listed: mail then goes to the domain's own address, if it has one (RFC 5321).
  const found = await Promise.allSettled([dns.resolve4(domain), dns.resolve6(domain)]);
  return found.some((r) => r.status === "fulfilled" || !["ENOTFOUND", "ENODATA"].includes(codeOf(r.reason)));
}

const codeOf = (error: unknown) => (error as NodeJS.ErrnoException).code ?? "";
