import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { products as fallbackProducts, type Product } from "@/data/products";
import { createClient as createServerSupabase, getSupabasePublicConfig } from "./server";
import type {
  BannerRecord,
  CategoryRecord,
  EraTimeline,
  Gemstone,
  ProductSpecs,
  SiteSettingsRecord,
} from "../types";

export const DEFAULT_SITE_SETTINGS: SiteSettingsRecord = {
  id: 1,
  store_name: "Ethenic Glitz",
  tagline:
    "Discover statement imitation jewellery with heritage-inspired designs and ornate craftsmanship.",
  announcement_text: "",
  phone: "+91 79775 56989",
  whatsapp: "917977556989",
  email: "rafiquerrahman66@gmail.com",
  instagram_handle: "@salfantique",
  instagram_url: "https://instagram.com/salfantique",
  address:
    "Shop no 3 Raghunath apartment, Fanaspada Gaon, Sector 19, Belapur, Navi Mumbai, 400614",
  opening_hours: "Mon – Sat: 11:00 AM – 8:00 PM",
  free_shipping_note: "Complimentary insured shipping across India",
};

type DbProductRow = {
  id: string;
  slug: string;
  name: string;
  category: string;
  era: string;
  price: number;
  compare_at_price: number | null;
  currency: string;
  story: string;
  curator_note: string | null;
  gemstones: Gemstone[] | null;
  image: string | null;
  secondary_images: string[] | null;
  hallmark_image: string | null;
  timeline: EraTimeline[] | null;
  is_ready_to_ship: boolean;
  is_featured: boolean;
  stock_quantity: number;
  specs: ProductSpecs | null;
  is_active: boolean;
  sort_order: number;
};

type DbCategoryRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  count_label: string;
  show_in_quick_bar: boolean;
  show_in_shop_by: boolean;
  show_in_nav: boolean;
  sort_order: number;
  is_active: boolean;
};

type DbBannerRow = {
  id: string;
  title: string;
  subtitle: string;
  image: string;
  mobile_image: string | null;
  cta_text: string;
  cta_href: string;
  placement: "hero" | "announcement" | "promo";
  sort_order: number;
  is_active: boolean;
};

function getPublicClient() {
  const { url, key } = getSupabasePublicConfig();
  if (!url || !key) return null;
  return createSupabaseClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function mapProductRow(row: DbProductRow): Product {
  return {
    slug: row.slug,
    name: row.name,
    category: row.category as Product["category"],
    era: row.era as Product["era"],
    price: row.price,
    compareAtPrice: row.compare_at_price,
    currency: "INR",
    story: row.story || "",
    curatorNote: row.curator_note || undefined,
    gemstones: Array.isArray(row.gemstones) ? row.gemstones : [],
    image: row.image || undefined,
    secondaryImages: Array.isArray(row.secondary_images) ? row.secondary_images : [],
    hallmarkImage: row.hallmark_image || undefined,
    timeline: Array.isArray(row.timeline) ? row.timeline : [],
    isReadyToShip: row.is_ready_to_ship,
    stockQuantity: row.stock_quantity,
    specs: row.specs || { metal: "", weight: "", condition: "", origin: "" },
  };
}

export async function getActiveProducts(): Promise<Product[]> {
  const supabase = getPublicClient();
  if (!supabase) return fallbackProducts;

  const { data, error } = await supabase
    .from("products")
    .select(
      "id, slug, name, category, era, price, compare_at_price, currency, story, curator_note, gemstones, image, secondary_images, hallmark_image, timeline, is_ready_to_ship, is_featured, stock_quantity, specs, is_active, sort_order"
    )
    .eq("is_active", true)
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: false });

  if (error || !data) {
    console.error("Failed to fetch products from Supabase:", error?.message);
    return fallbackProducts;
  }

  return (data as DbProductRow[]).map(mapProductRow);
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const supabase = getPublicClient();
  if (!supabase) {
    return fallbackProducts.find((p) => p.slug === slug) ?? null;
  }

  const { data, error } = await supabase
    .from("products")
    .select(
      "id, slug, name, category, era, price, compare_at_price, currency, story, curator_note, gemstones, image, secondary_images, hallmark_image, timeline, is_ready_to_ship, is_featured, stock_quantity, specs, is_active, sort_order"
    )
    .eq("slug", slug)
    .eq("is_active", true)
    .maybeSingle();

  if (error) {
    console.error("Failed to fetch product by slug:", error.message);
    return fallbackProducts.find((p) => p.slug === slug) ?? null;
  }

  return data ? mapProductRow(data as DbProductRow) : null;
}

export async function getActiveCategories(): Promise<CategoryRecord[]> {
  const supabase = getPublicClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("categories")
    .select(
      "id, slug, name, description, image, count_label, show_in_quick_bar, show_in_shop_by, show_in_nav, sort_order, is_active"
    )
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error || !data) {
    console.error("Failed to fetch categories:", error?.message);
    return [];
  }

  return (data as DbCategoryRow[]).map((row) => ({
    id: row.id,
    slug: row.slug,
    name: row.name,
    description: row.description,
    image: row.image,
    countLabel: row.count_label,
    showInQuickBar: row.show_in_quick_bar,
    showInShopBy: row.show_in_shop_by,
    showInNav: row.show_in_nav,
    sortOrder: row.sort_order,
    isActive: row.is_active,
  }));
}

export async function getActiveBanners(
  placement: "hero" | "announcement" | "promo" = "hero"
): Promise<BannerRecord[]> {
  const supabase = getPublicClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("banners")
    .select(
      "id, title, subtitle, image, mobile_image, cta_text, cta_href, placement, sort_order, is_active"
    )
    .eq("placement", placement)
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error || !data) {
    console.error("Failed to fetch banners:", error?.message);
    return [];
  }

  return (data as DbBannerRow[]).map((row) => ({
    id: row.id,
    title: row.title,
    subtitle: row.subtitle,
    image: row.image,
    mobileImage: row.mobile_image,
    ctaText: row.cta_text,
    ctaHref: row.cta_href,
    placement: row.placement,
    sortOrder: row.sort_order,
    isActive: row.is_active,
  }));
}

export async function getSiteSettings(): Promise<SiteSettingsRecord> {
  const supabase = getPublicClient();
  if (!supabase) return DEFAULT_SITE_SETTINGS;

  const { data, error } = await supabase
    .from("site_settings")
    .select("*")
    .eq("id", 1)
    .maybeSingle();

  if (error || !data) {
    return DEFAULT_SITE_SETTINGS;
  }

  return {
    ...DEFAULT_SITE_SETTINGS,
    ...(data as Partial<SiteSettingsRecord>),
  };
}

/**
 * Verifies the logged-in user AND confirms they exist in public.admin_users.
 * Always use this in Server Components / Route Handlers protecting /admin.
 */
export async function verifyAdminSession() {
  const supabase = await createServerSupabase();
  const { data: userData, error: userError } = await supabase.auth.getUser();

  if (userError || !userData.user) {
    return {
      isAuthenticated: false,
      isAdmin: false,
      isOwner: false,
      role: null as "owner" | "admin" | null,
      user: null,
      supabase,
    };
  }

  const { data: adminRow } = await supabase
    .from("admin_users")
    .select("user_id, email, role")
    .eq("user_id", userData.user.id)
    .maybeSingle();

  const role = (adminRow?.role as "owner" | "admin" | undefined) ?? null;

  return {
    isAuthenticated: true,
    isAdmin: Boolean(adminRow),
    isOwner: role === "owner",
    role,
    user: userData.user,
    supabase,
  };
}
