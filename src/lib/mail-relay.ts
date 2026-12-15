import { timingSafeEqual } from "node:crypto";
import type { MailMessage } from "@/lib/mail";

/**
 * Mail relay for the API. The API runs on Render, which blocks outgoing SMTP,
 * so it posts its emails (password resets, invites) here and the website
 * sends them through Zoho. Protected by a shared secret, MAIL_RELAY_SECRET,
 * set to the same value on Vercel and on Render.
 */

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_RECIPIENTS = 10;

export type RelayParse = { ok: true; value: MailMessage } | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isEmail(value: unknown): value is string {
  return (
    typeof value === "string" && value.length <= 254 && emailPattern.test(value.trim())
  );
}

/** True when the Authorization header carries the relay secret. */
export function isAuthorized(header: string | null, secret: string | undefined): boolean {
  const expected = secret?.trim() ?? "";
  // A short or missing secret disables the relay rather than leaving it open.
  if (expected.length < 32 || !header?.startsWith("Bearer ")) return false;
  const given = Buffer.from(header.slice("Bearer ".length).trim());
  const want = Buffer.from(expected);
  return given.length === want.length && timingSafeEqual(given, want);
}

export function parseRelayMessage(body: unknown): RelayParse {
  if (!isRecord(body)) return { ok: false, error: "Invalid body." };

  const to = (Array.isArray(body.to) ? body.to : [body.to]).map((v) =>
    typeof v === "string" ? v.trim() : v,
  );
  if (to.length === 0 || to.length > MAX_RECIPIENTS || !to.every(isEmail)) {
    return {
      ok: false,
      error: `"to" must be 1-${MAX_RECIPIENTS} valid email addresses.`,
    };
  }

  const subject = typeof body.subject === "string" ? body.subject.trim() : "";
  if (!subject || subject.length > 200 || /[\r\n]/.test(subject)) {
    return { ok: false, error: '"subject" must be one line of at most 200 characters.' };
  }

  const text = typeof body.text === "string" ? body.text : "";
  if (!text || text.length > 20_000) {
    return { ok: false, error: '"text" is required (at most 20000 characters).' };
  }

  if (
    body.html !== undefined &&
    (typeof body.html !== "string" || body.html.length > 100_000)
  ) {
    return { ok: false, error: '"html" must be a string of at most 100000 characters.' };
  }

  if (body.replyTo !== undefined && !isEmail(body.replyTo)) {
    return { ok: false, error: '"replyTo" must be a valid email address.' };
  }

  return {
    ok: true,
    value: {
      to: to as string[],
      subject,
      text,
      html: body.html as string | undefined,
      replyTo: typeof body.replyTo === "string" ? body.replyTo.trim() : undefined,
    },
  };
}

/**
 * Handles one relay request. `send` is injected so tests never send mail.
 * Never returns message contents or SMTP details to the caller.
 */
export async function handleMailRelay(
  request: Request,
  secret: string | undefined,
  send: (message: MailMessage) => Promise<{ sent: boolean }>,
): Promise<Response> {
  if (!isAuthorized(request.headers.get("authorization"), secret)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid body." }, { status: 400 });
  }

  const parsed = parseRelayMessage(body);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });

  try {
    const { sent } = await send(parsed.value);
    if (!sent) {
      console.error(
        "[mail-relay] SMTP is not configured; email not sent:",
        parsed.value.subject,
      );
      return Response.json(
        { sent: false, error: "Mail is not configured on the website." },
        { status: 503 },
      );
    }
    return Response.json({ sent: true });
  } catch (error) {
    console.error("[mail-relay] Failed to send email:", parsed.value.subject, error);
    return Response.json(
      { sent: false, error: "The mail server rejected the message." },
      { status: 502 },
    );
  }
}
