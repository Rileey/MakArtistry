import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/AdminUI";
import { Configurator } from "@/components/product/Configurator";
import { DetailsTabs } from "@/components/product/DetailsTabs";
import { Gallery } from "@/components/product/Gallery";
import { DigitalProductPanel } from "@/components/product/DigitalProductPanel";
import { requirePermission } from "@/lib/auth/dal";
import { getAdminProductPreview } from "@/lib/repositories/products";
import { getDigitalIllustrationText, getDigitalProductText } from "@/lib/repositories/content";
import { getProductReviews } from "@/lib/repositories/reviews";

export default async function ProductPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("products.view");
  const product = await getAdminProductPreview((await params).id);
  if (!product) notFound();
  const reviews = await getProductReviews(product.slug);
  const isWizard = product.layout === "wizard";
  return <div><AdminPageHeader title="Product preview" description={`${product.title} · only staff can see this`} back={{ href: `/admin/products/${(await params).id}`, label: "Back to product" }} /><div className="rounded-xl border border-line bg-white p-5"><div className="grid gap-8 lg:grid-cols-2"><Gallery images={product.images} title={product.title} contain={isWizard} /><div><h1 className="font-display text-4xl font-semibold">{product.title}</h1><p className="mt-3 text-sm text-ink-soft">{product.description}</p><div className="mt-6">{isWizard ? <DigitalProductPanel product={product} text={{ ...(await getDigitalIllustrationText()), ...(await getDigitalProductText()) }} /> : <Configurator product={product} />}</div></div></div><DetailsTabs product={product} reviews={reviews} /></div></div>;
}
