import "server-only";
import type { Metadata } from "next";
import { TAG_KINDS, tagGroup } from "@/lib/catalog";
import type { ShopTagKind } from "@/lib/types";
import { getPublishedCategories, getPublishedProducts, getShopTags } from "@/lib/repositories/products";

// The event or collection at this address, or nothing when it is unknown or archived.
export async function findTagGroup(kind: ShopTagKind, slug: string) {
  const [tags, products, categories] = await Promise.all([getShopTags(), getPublishedProducts(), getPublishedCategories()]);
  const tag = tags.find((candidate) => candidate.kind === kind && candidate.slug === slug);
  return tag ? tagGroup(tag, products, categories) : null;
}

export async function tagMetadata(kind: ShopTagKind, slug: string): Promise<Metadata> {
  const group = await findTagGroup(kind, slug);
  return { title: group ? `${group.name} · ${TAG_KINDS[kind].plural}` : "Shop", description: group?.description || undefined };
}
