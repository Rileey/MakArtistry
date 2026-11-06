import { AdminMobileNav, AdminSidebar } from "@/components/admin/AdminNav";
import type { StaffPrincipal } from "@/lib/auth/dal";

export function AdminShell({
  principal,
  signOutAction,
  children,
}: {
  principal: StaffPrincipal;
  signOutAction: () => Promise<void>;
  children: React.ReactNode;
}) {
  const navProps = { name: principal.name, email: principal.email, permissions: principal.permissions, signOutAction };
  return (
    <div className="admin-root min-h-dvh text-ink lg:grid lg:grid-cols-[15rem_minmax(0,1fr)]">
      <AdminSidebar {...navProps} />
      <div className="min-w-0">
        <AdminMobileNav {...navProps} />
        <main className="mx-auto w-full max-w-[76rem] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      </div>
    </div>
  );
}
