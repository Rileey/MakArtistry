import { z } from "zod";

export const CONTACT_MESSAGE_MIN = 20;

// One set of rules for the contact form and its API, with messages a visitor can act on.
export const contactSchema = z.object({
  firstName: z.string().trim().min(1, "Please enter your first name.").max(80, "That first name is too long."),
  lastName: z.string().trim().min(1, "Please enter your last name.").max(80, "That last name is too long."),
  email: z.string().trim().email("Please enter a valid email address."),
  subject: z.string().min(1, "Please choose a subject.").max(60, "Please choose a subject."),
  message: z.string().trim().min(CONTACT_MESSAGE_MIN, `Please write at least ${CONTACT_MESSAGE_MIN} characters so we know how to help.`).max(4000, "Please keep your message under 4,000 characters."),
  // A Get Inspired project the visitor came from. The server looks it up, so only the id is sent.
  portfolioId: z.string().trim().max(100).optional(),
});

// What a message was about, copied when it was sent, so it still reads right if the project changes later.
export const contactReferenceSchema = z.object({ kind: z.literal("portfolio"), id: z.string(), title: z.string(), image: z.string() });
export type ContactReference = z.infer<typeof contactReferenceSchema>;

export type ContactInput = z.infer<typeof contactSchema>;

export function contactProblem(form: Partial<Record<keyof ContactInput, string>>): string | null {
  const parsed = contactSchema.safeParse(form);
  return parsed.success ? null : parsed.error.issues[0]?.message ?? "Please check the form and try again.";
}
