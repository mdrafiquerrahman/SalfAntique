export type Era = "Victorian" | "Art Deco" | "Edwardian" | "Georgian" | "Retro" | string;

export interface Gemstone {
  name: string;
  carat?: number;
  color?: string;
  cut?: string;
  provenance?: string;
  detailImage?: string;
}

export interface EraTimeline {
  year: string;
  event: string;
  description?: string;
}

export interface ProductSpecs {
  metal: string;
  weight: string;
  condition: string;
  origin: string;
}

export interface ProductRecord {
  id?: string;
  slug: string;
  name: string;
  category: string;
  era: Era;
  price: number;
  compareAtPrice?: number | null;
  currency: string;
  story: string;
  curatorNote?: string | null;
  gemstones: Gemstone[];
  image?: string | null;
  secondaryImages: string[];
  hallmarkImage?: string | null;
  timeline: EraTimeline[];
  isReadyToShip: boolean;
  isFeatured: boolean;
  stockQuantity: number;
  specs: ProductSpecs;
  isActive: boolean;
  sortOrder: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CategoryRecord {
  id?: string;
  slug: string;
  name: string;
  description: string;
  image: string;
  countLabel: string;
  showInQuickBar: boolean;
  showInShopBy: boolean;
  showInNav: boolean;
  sortOrder: number;
  isActive: boolean;
}

export interface BannerRecord {
  id?: string;
  title: string;
  subtitle: string;
  image: string;
  mobileImage?: string | null;
  ctaText: string;
  ctaHref: string;
  placement: "hero" | "announcement" | "promo";
  sortOrder: number;
  isActive: boolean;
}

export interface CouponRecord {
  id: string;
  code: string;
  description: string;
  discount_type: "percent" | "fixed";
  discount_value: number;
  min_order_amount: number;
  max_discount: number | null;
  usage_limit: number | null;
  used_count: number;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
}

export interface OrderItem {
  slug: string;
  name: string;
  quantity: number;
  price: number;
  image?: string | null;
}

export interface OrderRecord {
  id: string;
  order_number: string;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  shipping_pincode: string;
  items: OrderItem[];
  subtotal: number;
  coupon_code: string | null;
  discount_amount: number;
  total_amount: number;
  currency: string;
  payment_status: "pending" | "paid" | "failed" | "refunded";
  order_status: "pending" | "confirmed" | "packed" | "shipped" | "delivered" | "cancelled";
  notes: string;
  created_at: string;
}

export interface InquiryRecord {
  id: string;
  purpose: string;
  name: string;
  email: string;
  phone: string;
  jewelry_type: string;
  message: string;
  status: "new" | "contacted" | "resolved";
  created_at: string;
}

export interface SubscriberRecord {
  id: string;
  email: string;
  is_active: boolean;
  created_at: string;
}

export interface SiteSettingsRecord {
  id: number;
  store_name: string;
  tagline: string;
  announcement_text: string;
  phone: string;
  whatsapp: string;
  email: string;
  instagram_handle: string;
  instagram_url: string;
  address: string;
  opening_hours: string;
  free_shipping_note: string;
}
