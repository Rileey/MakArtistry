import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { getLegalPage } from "@/lib/repositories/content";

export const metadata: Metadata = { alternates: { canonical: "/privacy-policy" }, title: "Privacy Policy" };

export default async function PrivacyPolicyPage() {
  return <LegalPage content={await getLegalPage("privacy-policy")} />;
}
