import { NextResponse } from "next/server";
import { z } from "zod";
import { completePasswordReset } from "@/lib/password-reset";
import { rateLimited } from "@/lib/rate-limit";
import { parseJsonBody } from "@/lib/request";

const schema = z.object({ token: z.string().min(20).max(100), password: z.string().min(1).max(200), confirm: z.string().max(200) });

export async function POST(request: Request) {
  const parsed = await parseJsonBody(request, schema);
  if (!parsed.data) return parsed.response;
  const limited = await rateLimited(request, "passwordResetSave");
  if (limited) return limited;
  if (parsed.data.password !== parsed.data.confirm) return NextResponse.json({ error: "The two passwords don't match." }, { status: 400 });
  const outcome = await completePasswordReset(parsed.data.token, parsed.data.password);
  if (outcome.ok) return NextResponse.json({ ok: true });
  if (outcome.reason === "weak") return NextResponse.json({ error: outcome.problem }, { status: 400 });
  return NextResponse.json({ error: "This link has expired or was already used. Ask for a new one." }, { status: 410 });
}
