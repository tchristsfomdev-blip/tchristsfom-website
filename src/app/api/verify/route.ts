import { after } from "next/server";
import { siteConfig } from "@/config/site";
import { adminNotifyRecipients, renderDetails, sendMail } from "@/lib/mail";
import { handleVerification, type VerificationFailure } from "@/lib/verification";

function readServerEnv(name: string) {
  // A variable key is read on the server for this request. A direct
  // `process.env.NAME` access is baked in at build time, so a cached
  // Vercel redeploy keeps the empty value and the route stays on 503.
  return process.env[name];
}

const PURPOSE_LABEL: Record<string, string> = {
  employment: "Employment",
  admission: "Admission",
  other: "Other",
};

const STATUS_LABEL: Record<string, string> = {
  not_verified: "Not verified",
  unable_to_process: "Unable to process",
};

/**
 * Emails the admin about a check that needs attention, with the requester's
 * details so the team can follow up. The website sends these (not the API),
 * because the API's host cannot send email.
 */
function escalate(failure: VerificationFailure, ip: string) {
  const { requester, student } = failure.request;
  const { result } = failure;
  const statusLabel = result
    ? (STATUS_LABEL[result.status] ?? result.status)
    : "Unable to process (network / service issue)";
  const { text, html } = renderDetails(
    result
      ? "Certificate verification needs attention"
      : "Certificate verification could not be completed",
    result
      ? `A certificate check on the website came back as "${statusLabel}". Reply to this email to contact the requester.`
      : "Someone tried to verify a certificate on the website, but the check could not run. Reply to this email to contact the requester.",
    [
      ["Reference", result?.reference ?? ""],
      ["Result", statusLabel],
      ["Reason", failure.reason],
      ["Checked at", result?.checkedAt ?? new Date().toISOString()],
      ["Requester name", requester.name],
      ["Organisation", requester.organisation],
      ["Requester email", requester.email],
      ["Purpose", PURPOSE_LABEL[requester.purpose] ?? requester.purpose],
      ["Student name entered", student.fullName],
      ["Student ID entered", student.studentId],
      ["Date of birth entered", student.dateOfBirth],
      ["Requester IP", ip],
    ],
  );
  const subject = result
    ? `[Verification ${statusLabel}] ${student.fullName}${result.reference ? ` (${result.reference})` : ""}`
    : `[Verification unable to process] ${student.fullName} (network issue)`;

  after(async () => {
    try {
      const { sent } = await sendMail({
        to: adminNotifyRecipients(siteConfig.contact.emails.join(",")),
        subject,
        text,
        html,
        replyTo: requester.email,
      });
      if (!sent) console.error("[verify] Escalation email not sent:", subject);
    } catch (error) {
      console.error("[verify] Failed to email escalation", error);
    }
  });
}

export function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "";
  return handleVerification(
    request,
    {
      apiUrl: readServerEnv("VERIFICATION_API_URL"),
      apiKey: readServerEnv("VERIFICATION_API_KEY"),
    },
    fetch,
    (failure) => escalate(failure, ip),
  );
}
