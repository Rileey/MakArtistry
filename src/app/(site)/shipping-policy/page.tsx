import type { Metadata } from "next";
import { LegalPage } from "@/components/legal/LegalPage";
import { getLegalPage } from "@/lib/repositories/content";

export const metadata: Metadata = { alternates: { canonical: "/shipping-policy" }, title: "Shipping Policy" };

export default async function ShippingPolicyPage() {
  return <LegalPage content={await getLegalPage("shipping-policy")} />;
}
