import "server-only";
import { headers } from "next/headers";
import { clientIp } from "@/lib/request";

export async function requestAuditMetadata() {
  const requestHeaders = await headers();
  return {
    requestIp: clientIp(requestHeaders),
    userAgent: requestHeaders.get("user-agent")?.slice(0, 500) ?? null,
  };
}
