import type { FaqItem } from "@/lib/data/content-defaults";

// FAQs saved before an FAQ could sit in several categories have a single category instead.
export type SavedFaq = Omit<FaqItem, "categories"> & { categories?: string[]; category?: string };

export const toFaq = ({ category, categories, ...faq }: SavedFaq): FaqItem => ({ ...faq, categories: categories ?? (category ? [category] : []) });
