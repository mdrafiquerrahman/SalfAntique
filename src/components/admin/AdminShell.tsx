"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  LayoutDashboard,
  Gem,
  FolderTree,
  Image as ImageIcon,
  TicketPercent,
  ShoppingBag,
  Mail,
  Settings,
  ShieldCheck,
  LogOut,
  ExternalLink,
  Menu,
  X,
} from "lucide-react";

const NAV_ITEMS = [
  { slug: "", label: "Dashboard", icon: LayoutDashboard, ownerOnly: false },
  { slug: "/products", label: "Products", icon: Gem, ownerOnly: false },
  { slug: "/categories", label: "Categories", icon: FolderTree, ownerOnly: false },
  { slug: "/banners", label: "Banners & Hero", icon: ImageIcon, ownerOnly: false },
  { slug: "/coupons", label: "Coupons", icon: TicketPercent, ownerOnly: false },
  { slug: "/orders", label: "Orders", icon: ShoppingBag, ownerOnly: false },
  { slug: "/inquiries", label: "Inquiries & List", icon: Mail, ownerOnly: false },
  { slug: "/admins", label: "Manage Admins", icon: ShieldCheck, ownerOnly: true },
  { slug: "/settings", label: "Settings", icon: Settings, ownerOnly: false },
];

export default function AdminShell({
  userEmail,
  isSubdomain = false,
  isOwner = false,
  children,
}: {
  userEmail: string;
  isSubdomain?: boolean;
  isOwner?: boolean;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const prefix = isSubdomain ? "" : "/admin";
  const storefrontUrl = isSubdomain ? "https://ethenicglitz.com" : "/";

  const handleLogout = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push(isSubdomain ? "/login" : "/admin/login");
    router.refresh();
  };

  const renderSidebar = () => (
    <div className="flex flex-col h-full bg-[#0f2d1f] text-[#e5e5e1]">
      <div className="p-6 border-b border-white/10">
        <div className="flex items-center justify-between">
          <div>
            <p className="font-serif text-xl tracking-wide text-[#c5a059]">Ethenic Glitz</p>
            <p className="text-[10px] uppercase tracking-[0.25em] text-white/60 mt-0.5">
              Admin Panel
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-white/70 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.filter((item) => !item.ownerOnly || isOwner).map((item) => {
          const Icon = item.icon;
          const href = `${prefix}${item.slug}` || "/";
          const active =
            item.slug === ""
              ? pathname === "/" || pathname === "/admin"
              : pathname === href ||
                pathname?.startsWith(`${href}/`) ||
                pathname === `/admin${item.slug}`;

          return (
            <Link
              key={item.label}
              href={href}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? "bg-[#c5a059] text-[#0f2d1f]"
                  : "text-white/80 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-white/10 space-y-3">
        <a
          href={storefrontUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 px-4 py-2 rounded-lg text-xs uppercase tracking-wider text-white/75 hover:bg-white/10 hover:text-white transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          View Storefront
        </a>
        <div className="px-4 py-2 rounded-lg bg-white/5">
          <p className="text-[10px] uppercase tracking-wider text-white/50">Signed in as</p>
          <p className="text-xs text-white/90 truncate mt-0.5">{userEmail}</p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-white/20 text-xs uppercase tracking-wider text-white/80 hover:bg-red-600 hover:border-red-600 hover:text-white transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f6f6f3] text-gray-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {renderSidebar()}
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] h-full z-10 shadow-2xl">
            {renderSidebar()}
          </aside>
        </div>
      ) : null}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-40 bg-white border-b border-gray-200 px-4 h-14 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="p-2 -ml-2 text-gray-700"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-serif text-lg text-[#0f2d1f]">Ethenic Glitz Admin</span>
          <a href={storefrontUrl} target="_blank" rel="noopener noreferrer" className="p-2 -mr-2 text-gray-500">
            <ExternalLink className="w-4 h-4" />
          </a>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
