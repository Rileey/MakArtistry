import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { getLegalPage } from "@/lib/repositories/content";

export const metadata: Metadata = { alternates: { canonical: "/terms-of-service" }, title: "Terms of Service" };

export default async function TermsOfServicePage() {
  return <LegalPage content={await getLegalPage("terms-of-service")} />;
}
