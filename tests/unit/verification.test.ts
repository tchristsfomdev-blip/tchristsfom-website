import { describe, expect, it, vi } from "vitest";
import { handleVerification } from "@/lib/verification";

const validBody = {
  requester: {
    name: "Amina Rahman",
    organisation: "Harbour College",
    email: "amina@harbour.example",
    purpose: "employment",
  },
  student: {
    fullName: "Lina George",
    studentId: "TF-10428",
    dateOfBirth: "2004-03-12",
  },
  consent: true,
};

function post(body: unknown) {
  return new Request("http://localhost/api/verify", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

describe("verification proxy", () => {
  it("returns 400 for missing fields and does not call upstream", async () => {
    const fetchImpl = vi.fn();
    const response = await handleVerification(
      post({ requester: { name: "Amina" }, student: {}, consent: true }),
      { apiUrl: "https://verify.example/v1/verifications", apiKey: "secret" },
      fetchImpl,
    );

    expect(response.status).toBe(400);
    expect(fetchImpl).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toEqual({
      error: "All verification fields are required.",
    });
  });

  it("returns 400 for an invalid email and does not call upstream", async () => {
    const fetchImpl = vi.fn();
    const response = await handleVerification(
      post({
        ...validBody,
        requester: { ...validBody.requester, email: "not-an-email" },
      }),
      { apiUrl: "https://verify.example/v1/verifications", apiKey: "secret" },
      fetchImpl,
    );

    expect(response.status).toBe(400);
    expect(fetchImpl).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toEqual({
      error: "Please enter a valid email address.",
    });
  });

  it("returns unable to process when the service is not configured", async () => {
    const fetchImpl = vi.fn();
    const response = await handleVerification(post(validBody), {}, fetchImpl);

    expect(response.status).toBe(503);
    expect(fetchImpl).not.toHaveBeenCalled();
    await expect(response.json()).resolves.toMatchObject({
      status: "unable_to_process",
      reference: "",
    });
  });

  it("returns only the result fields from a verified upstream response", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(
      Response.json({
        reference: "SV-2026-000123",
        status: "verified",
        checkedAt: "2026-11-30T12:00:00.000Z",
        dateOfBirth: "2004-03-12",
        address: "Should not leave the service",
      }),
    );

    const response = await handleVerification(
      post(validBody),
      { apiUrl: "https://verify.example/v1/verifications", apiKey: "secret" },
      fetchImpl,
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toEqual({
      reference: "SV-2026-000123",
      status: "verified",
      checkedAt: "2026-11-30T12:00:00.000Z",
    });
    expect(fetchImpl).toHaveBeenCalledOnce();
    const [, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(init.headers).toMatchObject({ Authorization: "Bearer secret" });
  });

  it("escalates when the API cannot be reached", async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new TypeError("fetch failed"));
    const onFailure = vi.fn();
    const response = await handleVerification(
      post(validBody),
      { apiUrl: "https://verify.example/v1/verifications", apiKey: "secret" },
      fetchImpl,
      onFailure,
    );

    expect(response.status).toBe(502);
    expect(onFailure).toHaveBeenCalledOnce();
    expect(onFailure.mock.calls[0]![0]).toMatchObject({
      request: { requester: { email: "amina@harbour.example" } },
      reason: expect.stringContaining("network error"),
    });
  });

  it("escalates on an upstream 5xx", async () => {
    const onFailure = vi.fn();
    await handleVerification(
      post(validBody),
      { apiUrl: "https://verify.example/v1/verifications", apiKey: "secret" },
      vi.fn().mockResolvedValue(Response.json({ error: "boom" }, { status: 500 })),
      onFailure,
    );
    expect(onFailure).toHaveBeenCalledOnce();
    expect(onFailure.mock.calls[0]![0].result).toBeUndefined();
  });

  it("escalates not_verified and unable_to_process results, but not verified", async () => {
    const env = { apiUrl: "https://verify.example/v1/verifications", apiKey: "secret" };
    const run = async (status: string) => {
      const onFailure = vi.fn();
      const response = await handleVerification(
        post(validBody),
        env,
        vi
          .fn()
          .mockResolvedValue(
            Response.json({
              reference: "SV-1",
              status,
              checkedAt: "2026-12-16T10:00:00Z",
            }),
          ),
        onFailure,
      );
      expect(response.status).toBe(200);
      return onFailure;
    };

    for (const status of ["not_verified", "unable_to_process"]) {
      const onFailure = await run(status);
      expect(onFailure).toHaveBeenCalledOnce();
      expect(onFailure.mock.calls[0]![0]).toMatchObject({
        request: { requester: { email: "amina@harbour.example" } },
        result: { reference: "SV-1", status },
      });
    }

    expect(await run("verified")).not.toHaveBeenCalled();
  });

  it("still answers when escalation throws", async () => {
    const response = await handleVerification(
      post(validBody),
      { apiUrl: "https://verify.example/v1/verifications", apiKey: "secret" },
      vi
        .fn()
        .mockResolvedValue(
          Response.json({ reference: "SV-1", status: "not_verified", checkedAt: "x" }),
        ),
      () => {
        throw new Error("mail down");
      },
    );
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ status: "not_verified" });
  });
});
