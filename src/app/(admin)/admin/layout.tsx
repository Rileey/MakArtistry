import { signOut } from "@/auth";
import { AdminShell } from "@/components/admin/AdminShell";
import { requireAdminAccess } from "@/lib/auth/dal";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const principal = await requireAdminAccess();
  async function signOutAction() {
    "use server";
    await signOut({ redirectTo: "/login" });
  }
  return <AdminShell principal={principal} signOutAction={signOutAction}>{children}</AdminShell>;
}
