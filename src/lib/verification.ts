export const verificationPurposes = ["employment", "admission", "other"] as const;

export type VerificationPurpose = (typeof verificationPurposes)[number];

export type VerificationStatus = "verified" | "not_verified" | "unable_to_process";

export type VerificationRequest = {
  requester: {
    name: string;
    organisation: string;
    email: string;
    purpose: VerificationPurpose;
  };
  student: {
    fullName: string;
    studentId: string;
    dateOfBirth: string;
  };
  consent: true;
};

export type VerificationResult = {
  reference: string;
  status: VerificationStatus;
  checkedAt: string;
};

type ParseResult =
  { ok: true; value: VerificationRequest } | { ok: false; error: string };

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const statuses = new Set<VerificationStatus>([
  "verified",
  "not_verified",
  "unable_to_process",
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function isPurpose(value: string): value is VerificationPurpose {
  return verificationPurposes.some((purpose) => purpose === value);
}

function isIsoDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const today = new Date().toISOString().slice(0, 10);

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day &&
    year >= 1900 &&
    value <= today
  );
}

export function parseVerificationRequest(body: unknown): ParseResult {
  if (!isRecord(body) || !isRecord(body.requester) || !isRecord(body.student)) {
    return { ok: false, error: "Requester and student details are required." };
  }

  if (body.consent !== true) {
    return { ok: false, error: "Consent is required." };
  }

  const name = text(body.requester.name);
  const organisation = text(body.requester.organisation);
  const email = text(body.requester.email);
  const purpose = text(body.requester.purpose);
  const fullName = text(body.student.fullName);
  const studentId = text(body.student.studentId);
  const dateOfBirth = text(body.student.dateOfBirth);

  if (
    !name ||
    !organisation ||
    !email ||
    !purpose ||
    !fullName ||
    !studentId ||
    !dateOfBirth
  ) {
    return { ok: false, error: "All verification fields are required." };
  }

  if (!emailPattern.test(email)) {
    return { ok: false, error: "Please enter a valid email address." };
  }

  if (
    name.length > 120 ||
    fullName.length > 120 ||
    organisation.length > 160 ||
    email.length > 180 ||
    studentId.length > 40
  ) {
    return { ok: false, error: "One or more fields are too long." };
  }

  if (!isPurpose(purpose)) {
    return { ok: false, error: "Select a purpose." };
  }

  if (!isIsoDate(dateOfBirth)) {
    return { ok: false, error: "Enter a valid date of birth." };
  }

  return {
    ok: true,
    value: {
      requester: { name, organisation, email, purpose },
      student: { fullName, studentId, dateOfBirth },
      consent: true,
    },
  };
}

function unableResult(): VerificationResult {
  return {
    reference: "",
    status: "unable_to_process",
    checkedAt: new Date().toISOString(),
  };
}

function readResult(value: unknown): VerificationResult | null {
  if (
    !isRecord(value) ||
    typeof value.status !== "string" ||
    !statuses.has(value.status as VerificationStatus)
  ) {
    return null;
  }

  return {
    reference: typeof value.reference === "string" ? value.reference : "",
    status: value.status as VerificationStatus,
    checkedAt:
      typeof value.checkedAt === "string" ? value.checkedAt : new Date().toISOString(),
  };
}

function readUpstreamError(value: unknown): { error: string; details?: unknown } {
  if (!isRecord(value) || typeof value.error !== "string" || !value.error.trim()) {
    return { error: "Unable to process verification." };
  }
  return {
    error: value.error,
    details: value.details,
  };
}

/**
 * A check that needs the team's attention: either the website could not get a
 * result from the verification API (no `result`), or the API answered
 * not_verified / unable_to_process (`result` set).
 */
export type VerificationFailure = {
  request: VerificationRequest;
  reason: string;
  result?: VerificationResult;
};

export async function handleVerification(
  request: Request,
  env: { apiUrl?: string; apiKey?: string },
  fetchImpl: typeof fetch = fetch,
  onFailure?: (failure: VerificationFailure) => void,
): Promise<Response> {
  let body: unknown;

  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }

  const parsed = parseVerificationRequest(body);
  if (!parsed.ok) {
    return Response.json({ error: parsed.error }, { status: 400 });
  }

  const escalate = (reason: string, result?: VerificationResult) => {
    try {
      onFailure?.({ request: parsed.value, reason, result });
    } catch {
      // Escalation must never change the response.
    }
  };

  const apiUrl = env.apiUrl?.trim() ?? "";
  const apiKey = env.apiKey?.trim() ?? "";
  if (!apiUrl || !apiKey) {
    escalate(
      "The website is not configured to reach the verification API (missing URL or key).",
    );
    return Response.json(unableResult(), { status: 503 });
  }

  try {
    const upstream = await fetchImpl(apiUrl, {
      method: "POST",
      headers: {
        Accept: "application/json",
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(parsed.value),
      cache: "no-store",
    });

    let upstreamBody: unknown = null;
    try {
      upstreamBody = await upstream.json();
    } catch {
      upstreamBody = null;
    }

    if (upstream.status === 400) {
      const error = readUpstreamError(upstreamBody);
      return Response.json(error, { status: 400 });
    }

    if (upstream.status === 401) {
      return Response.json(
        { error: readUpstreamError(upstreamBody).error || "Unauthorized" },
        { status: 401 },
      );
    }

    if (upstream.status === 429) {
      return Response.json(
        { error: readUpstreamError(upstreamBody).error || "Too many requests" },
        { status: 429 },
      );
    }

    if (!upstream.ok) {
      // Never leak raw upstream 5xx payloads to the browser.
      escalate(`The verification API answered with HTTP ${upstream.status}.`);
      return Response.json(unableResult(), { status: 502 });
    }

    const result = readResult(upstreamBody);
    if (!result) {
      escalate("The verification API sent a response the website could not read.");
      return Response.json(unableResult(), { status: 502 });
    }

    // The website emails the team about every check that is not verified.
    // (The API runs on a host that cannot send email.)
    if (result.status === "not_verified") {
      escalate(
        "The student ID, name and date of birth entered do not match an active student record.",
        result,
      );
    } else if (result.status === "unable_to_process") {
      escalate("The verification API could not process this check.", result);
    }
    return Response.json(result);
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    escalate(
      `The website could not reach the verification API (network error: ${detail}).`,
    );
    return Response.json(unableResult(), { status: 502 });
  }
}
