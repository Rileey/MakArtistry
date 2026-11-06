import { redirect } from "next/navigation";
import { requirePermission } from "@/lib/auth/dal";
import { CONTENT_COLLECTIONS } from "@/lib/content/collections";

export default async function ContentPage() {
  await requirePermission("site_content.view");
  redirect(`/admin/content/${CONTENT_COLLECTIONS[0].key}`);
}
