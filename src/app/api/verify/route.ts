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

/**
 * The API could not be reached, so it could not escalate on its own: email
 * the admin from the website with the requester's details.
 */
function escalate(failure: VerificationFailure, ip: string) {
  const { requester, student } = failure.request;
  const { text, html } = renderDetails(
    "Certificate verification could not be completed",
    "Someone tried to verify a certificate on the website, but the check could not run. Reply to this email to contact the requester.",
    [
      ["Result", "Unable to process (network / service issue)"],
      ["Reason", failure.reason],
      ["Attempted at", new Date().toISOString()],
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

  after(async () => {
    try {
      await sendMail({
        to: adminNotifyRecipients(siteConfig.contact.emails.join(",")),
        subject: `[Verification unable to process] ${student.fullName} (network issue)`,
        text,
        html,
        replyTo: requester.email,
      });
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
