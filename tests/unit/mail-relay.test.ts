import { describe, expect, it, vi } from "vitest";
import { handleMailRelay, isAuthorized } from "@/lib/mail-relay";

const SECRET = "relay-secret-at-least-32-characters-long";
const message = {
  to: "admin@example.com",
  subject: "Reset your TchristsFoM admin password",
  text: "Open the link",
  html: "<p>Open the link</p>",
};

function post(body: unknown, auth: string | null = `Bearer ${SECRET}`) {
  return new Request("http://localhost/api/internal/mail", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(auth ? { Authorization: auth } : {}),
    },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

describe("mail relay", () => {
  it("sends a valid message with the right secret", async () => {
    const send = vi.fn().mockResolvedValue({ sent: true });
    const response = await handleMailRelay(post(message), SECRET, send);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ sent: true });
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ to: ["admin@example.com"], subject: message.subject }),
    );
  });

  it("refuses a wrong or missing secret without sending", async () => {
    const send = vi.fn();
    expect(
      (await handleMailRelay(post(message, "Bearer nope"), SECRET, send)).status,
    ).toBe(401);
    expect((await handleMailRelay(post(message, null), SECRET, send)).status).toBe(401);
    expect(send).not.toHaveBeenCalled();
  });

  it("stays closed when the website has no secret, or a short one", () => {
    expect(isAuthorized(`Bearer ${SECRET}`, undefined)).toBe(false);
    expect(isAuthorized("Bearer short", "short")).toBe(false);
  });

  it("rejects bad messages", async () => {
    const send = vi.fn();
    const bad = [
      { ...message, to: "not-an-email" },
      { ...message, to: Array.from({ length: 11 }, (_, i) => `a${i}@example.com`) },
      { ...message, subject: "line one\nBcc: victim@example.com" },
      { ...message, text: "" },
      { ...message, replyTo: "nope" },
    ];
    for (const body of bad) {
      expect((await handleMailRelay(post(body), SECRET, send)).status).toBe(400);
    }
    expect((await handleMailRelay(post("{not json"), SECRET, send)).status).toBe(400);
    expect(send).not.toHaveBeenCalled();
  });

  it("reports 503 when mail is not configured and 502 when SMTP fails", async () => {
    const notConfigured = await handleMailRelay(
      post(message),
      SECRET,
      vi.fn().mockResolvedValue({ sent: false }),
    );
    expect(notConfigured.status).toBe(503);

    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const failed = await handleMailRelay(
      post(message),
      SECRET,
      vi.fn().mockRejectedValue(new Error("535 auth")),
    );
    expect(failed.status).toBe(502);
    expect(await failed.json()).not.toHaveProperty("stack");
    err.mockRestore();
  });
});
