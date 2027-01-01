"use client";

import { usePathname } from "next/navigation";
import NavBar from "./NavBar";
import ContactFooter from "./ContactFooter";
import AppointmentBot from "./AppointmentBot";
import CartDrawer from "./CartDrawer";
import TransitionLayout from "./TransitionLayout";
import type { CategoryRecord, SiteSettingsRecord } from "@/lib/types";

export default function StorefrontChrome({
  children,
  settings,
  isAdminHost = false,
  navCategories = [],
}: {
  children: React.ReactNode;
  settings?: SiteSettingsRecord;
  isAdminHost?: boolean;
  navCategories?: CategoryRecord[];
}) {
  const pathname = usePathname();
  const isAdmin =
    isAdminHost || pathname === "/admin" || Boolean(pathname?.startsWith("/admin/"));

  if (isAdmin) {
    return <>{children}</>;
  }

  const announcementText = settings?.announcement_text;

  return (
    <>
      <NavBar navCategories={navCategories} />
      <CartDrawer />
      <main className="pt-[56px] lg:pt-[130px]">
        {announcementText ? (
          <div className="bg-[#0f2d1f] text-[#e5e5e1] text-center text-[11px] font-medium tracking-[0.15em] uppercase py-2 px-4">
            {announcementText}
          </div>
        ) : null}
        <TransitionLayout>{children}</TransitionLayout>
      </main>
      <ContactFooter settings={settings} />
      <AppointmentBot whatsapp={settings?.whatsapp} />
    </>
  );
}
