import { after, NextResponse } from "next/server";
import { z } from "zod";
import { sendEmail } from "@/lib/email";
import { issuePasswordReset, resetEmail } from "@/lib/password-reset";
import { rateLimited } from "@/lib/rate-limit";
import { parseJsonBody } from "@/lib/request";

const schema = z.object({ email: z.string().trim().toLowerCase().email().max(254) });

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request, schema);
  if (!parsed.data) return parsed.response;
  const limited = await rateLimited(request, "passwordReset");
  if (limited) return limited;
  const { email } = parsed.data;
  // The lookup and the email happen after the answer is sent, so a known address takes no longer than an unknown one.
  after(async () => {
    try {
      const reset = await issuePasswordReset(email);
      if (reset) await sendEmail({ to: reset.to, ...resetEmail(reset.name, reset.link) });
    } catch (error) {
      console.error("[password-reset] Could not issue a reset link.", error);
    }
  });
  return NextResponse.json({ ok: true });
}
