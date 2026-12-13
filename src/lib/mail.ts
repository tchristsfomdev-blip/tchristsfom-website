import nodemailer, { type Transporter } from "nodemailer";

export type MailMessage = {
  to: string | string[];
  cc?: string | string[];
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
};

let transporter: Transporter | null = null;

// Read per request (not inlined at build time), like VERIFICATION_API_URL.
function readEnv(name: string) {
  return process.env[name]?.trim() || "";
}

function getTransporter(): Transporter | null {
  const host = readEnv("SMTP_HOST");
  if (!host) return null;
  const user = readEnv("SMTP_USER");
  transporter ??= nodemailer.createTransport({
    host,
    port: Number(readEnv("SMTP_PORT") || 587),
    secure: readEnv("SMTP_SECURE") === "true",
    auth: user ? { user, pass: readEnv("SMTP_PASS") } : undefined,
  });
  return transporter;
}

export function adminNotifyRecipients(fallback: string): string[] {
  const list = (readEnv("ADMIN_NOTIFY_EMAIL") || fallback)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return list;
}

/**
 * Sends an email. Without SMTP_HOST, development logs the message and reports
 * success so local flows work; production reports failure.
 */
export async function sendMail(message: MailMessage): Promise<{ sent: boolean }> {
  const transport = getTransporter();
  if (!transport) {
    if (process.env.NODE_ENV === "production") {
      console.error("[mail] SMTP_HOST is not set; email not sent:", message.subject);
      return { sent: false };
    }
    console.info("[mail] SMTP not configured; logging email instead\n", {
      to: message.to,
      cc: message.cc,
      replyTo: message.replyTo,
      subject: message.subject,
      text: message.text,
    });
    return { sent: true };
  }
  await transport.sendMail({
    from: readEnv("MAIL_FROM") || "TchristsFoM <no-reply@tchrists.com>",
    ...message,
  });
  return { sent: true };
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderDetails(
  title: string,
  intro: string,
  rows: [string, string][],
): { text: string; html: string } {
  const text = [intro, "", ...rows.map(([k, v]) => `${k}: ${v || "-"}`)].join("\n");
  const html = `<div style="font-family:Arial,sans-serif;font-size:14px;color:#111">
<h2 style="font-size:18px;margin:0 0 12px">${escapeHtml(title)}</h2>
<p style="margin:0 0 16px">${escapeHtml(intro)}</p>
<table cellpadding="6" style="border-collapse:collapse">
${rows
  .map(
    ([k, v]) =>
      `<tr><td style="color:#555;border-bottom:1px solid #eee;white-space:nowrap;vertical-align:top">${escapeHtml(k)}</td><td style="border-bottom:1px solid #eee;white-space:pre-wrap">${escapeHtml(v || "-")}</td></tr>`,
  )
  .join("\n")}
</table></div>`;
  return { text, html };
}
