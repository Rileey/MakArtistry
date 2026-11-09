import "server-only";

export type Email = { to: string; subject: string; text: string; html: string };
export type EmailResult = "sent" | "logged" | "not-configured" | "failed";

// Sends through Resend's API. Without a key, development prints the email to the server log so the flow
// can be tested, and production sends nothing and says so. Production never prints an email's contents.
export async function sendEmail(email: Email): Promise<EmailResult> {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!key || !from) {
    if (process.env.NODE_ENV !== "production") {
      console.info(`[email] Not sent, because RESEND_API_KEY or EMAIL_FROM is missing. To: ${email.to}. Subject: ${email.subject}.\n${email.text}`);
      return "logged";
    }
    console.error("[email] Set RESEND_API_KEY and EMAIL_FROM to send email. Nothing was sent.");
    return "not-configured";
  }
  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [email.to], subject: email.subject, text: email.text, html: email.html }),
      signal: AbortSignal.timeout(10_000),
    });
    if (response.ok) return "sent";
    console.error(`[email] Resend refused the email (${response.status}).`, (await response.text()).slice(0, 300));
    return "failed";
  } catch (error) {
    console.error("[email] Could not reach Resend.", error);
    return "failed";
  }
}
