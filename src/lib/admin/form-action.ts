import { Prisma } from "@prisma/client";
import { unstable_rethrow } from "next/navigation";
import { ZodError, type ZodIssue } from "zod";
import { FormError } from "@/lib/form-error";

export type FormResult = { error?: string };

const humanize = (name: string) => {
  const words = name.replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

// Zod's own wording is for developers. A message set in a schema is kept as written.
function describeIssue(issue: ZodIssue) {
  if (!/^(Too (small|big)|Invalid)\b/.test(issue.message)) return issue.message;
  // An array index names nothing a person would recognise, so fall back to the nearest named key.
  const named = issue.path.filter((part) => typeof part !== "number" && !/^\d+$/.test(String(part)));
  const field = humanize(String(named.at(-1) ?? "this field"));
  if (issue.code === "too_small") return `${field} is too short.`;
  if (issue.code === "too_big") return `${field} is too long.`;
  if (field === "Slug") return "Slug can only use lowercase letters, numbers and hyphens.";
  return `${field} isn’t valid.`;
}

function describe(error: unknown) {
  if (error instanceof FormError) return error.message;
  if (error instanceof ZodError) return describeIssue(error.issues[0]);
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return String(error.meta?.target).includes("slug") ? "That slug is already in use. Choose another." : "That already exists. Use a different value.";
  }
  console.error("[admin] Save failed", error);
  return "That didn’t save, so nothing was changed. Please try again.";
}

// Runs a save and returns anything that went wrong, so the form can stay on screen with its contents.
// Redirects and not-found pass straight through.
export async function formAction(save: () => Promise<unknown>): Promise<FormResult> {
  try {
    await save();
    return {};
  } catch (error) {
    unstable_rethrow(error);
    return { error: describe(error) };
  }
}
