import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ShopGroupPage } from "@/components/shop/ShopGroupPage";
import { getCategoryGroups, getPublishedCategories } from "@/lib/repositories/products";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const group = (await getCategoryGroups()).find((candidate) => candidate.slug === slug);
  return { title: group?.name ?? "Shop", description: group?.description };
}

export default async function CategoryPage({ params }: Props) {
  const { slug } = await params;
  const [groups, categories] = await Promise.all([getCategoryGroups(), getPublishedCategories()]);
  const group = groups.find((candidate) => candidate.slug === slug);
  if (!group) {
    // Digital Design and any category with nothing listed live on the shop page.
    if (categories.some((category) => category.slug === slug)) redirect(`/shop#${slug}`);
    notFound();
  }
  return <ShopGroupPage group={group} />;
}
