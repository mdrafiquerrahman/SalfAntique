import type { Metadata } from "next";
import { Inter, Cormorant_Garamond } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";
import StorefrontChrome from "../components/StorefrontChrome";
import { CartProvider } from "../context/CartContext";
import { WishlistProvider } from "../context/WishlistContext";
import { getActiveCategories, getSiteSettings } from "@/lib/supabase/data";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const cormorant = Cormorant_Garamond({
  variable: "--font-serif",
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://ethenicglitz.com"),
  title: {
    default: "Ethenic Glitz - Imitation Jewellery",
    template: "%s | Ethenic Glitz",
  },
  description:
    "Discover statement imitation jewellery with heritage-inspired designs and ornate craftsmanship.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "https://ethenicglitz.com",
    siteName: "Ethenic Glitz",
    title: "Ethenic Glitz - Imitation Jewellery",
    description:
      "Discover statement imitation jewellery with heritage-inspired designs and ornate craftsmanship.",
    images: [
      {
        url: "/ethenic-glitz-logo.png",
        alt: "Ethenic Glitz",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Ethenic Glitz - Imitation Jewellery",
    description:
      "Discover statement imitation jewellery with heritage-inspired designs and ornate craftsmanship.",
    images: ["/ethenic-glitz-logo.png"],
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const headerStore = await headers();
  const host = (headerStore.get("host") || "").toLowerCase();
  const isAdminHost =
    host === "admin.ethenicglitz.com" ||
    host.startsWith("admin.localhost") ||
    host.startsWith("admin.");

  const [settings, allCategories] = isAdminHost
    ? [{ announcement_text: "" }, []]
    : await Promise.all([
        getSiteSettings().catch(() => ({ announcement_text: "" })),
        getActiveCategories().catch(() => []),
      ]);

  const navCategories = allCategories.filter((c) => c.showInNav);

  return (
    <html lang="en">
      <body
        className={`${inter.variable} ${cormorant.variable} antialiased`}
      >
        <CartProvider>
          <WishlistProvider>
            <StorefrontChrome
              announcementText={settings.announcement_text}
              isAdminHost={isAdminHost}
              navCategories={navCategories}
            >
              {children}
            </StorefrontChrome>
          </WishlistProvider>
        </CartProvider>
      </body>
    </html>
  );
}
