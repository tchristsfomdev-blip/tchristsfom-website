import { sendMail } from "@/lib/mail";
import { handleMailRelay } from "@/lib/mail-relay";

/** Sends emails on behalf of the API (password resets, invites). See lib/mail-relay.ts. */
export function POST(request: Request) {
  // Read per request, not inlined at build time.
  const secret = process.env["MAIL_RELAY_SECRET"];
  return handleMailRelay(request, secret, sendMail);
}
