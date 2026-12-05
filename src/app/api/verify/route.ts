import { handleVerification } from "@/lib/verification";

export function POST(request: Request) {
  return handleVerification(request, {
    apiUrl: process.env.VERIFICATION_API_URL,
    apiKey: process.env.VERIFICATION_API_KEY,
  });
}
