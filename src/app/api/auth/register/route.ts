import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { rateLimited } from "@/lib/rate-limit";
import { passwordProblem } from "@/lib/password-policy";

const registrationSchema = z
  .object({
    name: z.string().trim().min(2).max(100),
    email: z.string().trim().toLowerCase().email().max(254),
    password: z.string().superRefine((password, context) => {
      const problem = passwordProblem(password, "CUSTOMER");
      if (problem) context.addIssue({ code: "custom", message: problem });
    }),
    confirm: z.string(),
    terms: z.literal(true),
  })
  .refine((value) => value.password === value.confirm, {
    path: ["confirm"],
    message: "Passwords do not match",
  });

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) {
    return NextResponse.json({ error: "Unsupported request." }, { status: 415 });
  }

  const parsed = registrationSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Check the form and try again." },
      { status: 400 },
    );
  }

  const limited = await rateLimited(request, "register");
  if (limited) return limited;

  const exists = await prisma.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true },
  });
  if (exists) {
    return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
  }

  const customerRole = await prisma.role.findUnique({ where: { key: "USER" } });
  if (!customerRole) {
    return NextResponse.json({ error: "Account registration is temporarily unavailable." }, { status: 503 });
  }

  const passwordHash = await bcrypt.hash(parsed.data.password, 12);
  await prisma.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      passwordHash,
      userType: "CUSTOMER",
      status: "ACTIVE",
      roles: { create: { roleId: customerRole.id } },
    },
  });

  return NextResponse.json({ ok: true }, { status: 201 });
}
