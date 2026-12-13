import { NextResponse } from "next/server";
import { siteConfig } from "@/config/site";
import { renderDetails, sendMail } from "@/lib/mail";

// Best-effort per-IP limit (per server instance) so the form can't be used to spam the inbox.
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>();

function rateLimited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) {
    for (const [key, times] of hits) {
      if (times.every((t) => now - t >= WINDOW_MS)) hits.delete(key);
    }
  }
  return recent.length > MAX_PER_WINDOW;
}

/** Header-safe single line (subject). */
function oneLine(value: string) {
  return value.replace(/[\r\n]+/g, " ").slice(0, 150);
}

type ContactPayload = {
  /** Honeypot: hidden from people, filled in by bots. */
  website?: string;
  name?: string;
  email?: string;
  phone?: string;
  interest?: string;
  interestLabel?: string;
  message?: string;
};

function isValidEmail(value: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

export async function POST(request: Request) {
  let body: ContactPayload;

  try {
    body = (await request.json()) as ContactPayload;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  // Bots fill the hidden field: pretend success, send nothing.
  if (body.website?.trim()) {
    return NextResponse.json({ ok: true });
  }

  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown";
  if (rateLimited(ip)) {
    return NextResponse.json(
      { error: "Too many enquiries from this connection. Please try again later." },
      { status: 429 },
    );
  }

  const name = body.name?.trim() ?? "";
  const email = body.email?.trim() ?? "";
  const phone = body.phone?.trim() ?? "";
  const interest = body.interest?.trim() ?? "";
  const interestLabel = body.interestLabel?.trim() ?? interest;
  const message = body.message?.trim() ?? "";

  if (!name || !email || !message) {
    return NextResponse.json(
      { error: "Name, email, and message are required." },
      { status: 400 },
    );
  }

  if (!isValidEmail(email)) {
    return NextResponse.json(
      { error: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  if (
    name.length > 120 ||
    email.length > 180 ||
    phone.length > 40 ||
    message.length > 4000
  ) {
    return NextResponse.json(
      { error: "One or more fields are too long." },
      { status: 400 },
    );
  }

  const { text, html } = renderDetails(
    "New website enquiry",
    `${name} sent an enquiry from the website contact form. Reply to this email to answer them.`,
    [
      ["Name", name],
      ["Email", email],
      ["Phone", phone],
      ["Interested in", interestLabel],
      ["Message", message],
      ["Received at", new Date().toISOString()],
    ],
  );

  try {
    const { sent } = await sendMail({
      to: siteConfig.contact.email,
      cc: siteConfig.contact.emailCc,
      replyTo: email,
      subject: oneLine(
        `Website enquiry from ${name}${interestLabel ? ` — ${interestLabel}` : ""}`,
      ),
      text,
      html,
    });
    if (!sent) throw new Error("Email transport is not configured");
  } catch (error) {
    console.error("[contact] Failed to send enquiry email", error);
    return NextResponse.json(
      {
        error: `We couldn't send your enquiry right now. Please email us at ${siteConfig.contact.email}.`,
      },
      { status: 502 },
    );
  }

  return NextResponse.json({ ok: true });
}
