import type { Metadata } from "next";
import { CustomOrderWizard } from "@/components/custom-order/Wizard";
import { PageHero } from "@/components/shared/PageHero";

export const metadata: Metadata = { alternates: { canonical: "/custom-order" }, title: "Custom Order" };

export default function CustomOrderPage() {
  return (
    <div className="-mt-[72px]">
      <PageHero
        pageKey="custom-order"
        title="Custom Order"
        subtitle="Custom designs crafted exactly how you want them"
        crumbs={[{ label: "Shop", href: "/shop" }, { label: "Custom Order" }]}
      />
      <CustomOrderWizard />
    </div>
  );
}
