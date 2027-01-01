import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { verifyAdminSession } from "@/lib/supabase/data";
import AdminShell from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const headerStore = await headers();
  const host = (headerStore.get("host") || "").toLowerCase();
  const isSubdomain =
    host === "admin.ethenicglitz.com" ||
    host.startsWith("admin.localhost") ||
    host.startsWith("admin.");

  const { isAuthenticated, isAdmin, isOwner, user } = await verifyAdminSession();

  if (!isAuthenticated || !user || !isAdmin) {
    redirect(isSubdomain ? "/login" : "/admin/login");
  }

  return (
    <AdminShell
      userEmail={user.email || "Admin"}
      isSubdomain={isSubdomain}
      isOwner={isOwner}
    >
      {children}
    </AdminShell>
  );
}
