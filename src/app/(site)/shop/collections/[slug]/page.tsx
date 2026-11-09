import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShopGroupPage } from "@/components/shop/ShopGroupPage";
import { TAG_KINDS } from "@/lib/catalog";
import { findTagGroup, tagMetadata } from "@/lib/repositories/shop-tag-page";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return tagMetadata("collection", (await params).slug);
}

export default async function CollectionPage({ params }: Props) {
  const group = await findTagGroup("collection", (await params).slug);
  if (!group) notFound();
  return <ShopGroupPage group={group} kindLabel={TAG_KINDS.collection.plural} />;
}
