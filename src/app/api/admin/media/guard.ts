import { NextResponse } from "next/server";
import { getStaffPrincipal } from "@/lib/auth/dal";

export async function requireUploader() {
  const principal = await getStaffPrincipal();
  if (!principal) return { response: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };
  if (!principal.permissions.includes("media.upload")) return { response: NextResponse.json({ error: "Permission denied." }, { status: 403 }) };
  return { principal };
}
