-- Ethenic Glitz Database Schema
-- Project: ethenic-glitz (jfandtbaquizmvfqnotr, ap-south-1)

create extension if not exists pgcrypto;

-- Updated-at trigger helper (SECURITY INVOKER with empty search_path)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 1. Admin Users (allowlist for admin access — never rely on user_metadata)
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  role text not null default 'admin' check (role in ('owner', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;

create policy "Admins can view own admin record"
  on public.admin_users for select
  to authenticated
  using ((select auth.uid()) = user_id);

-- 2. Categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text not null default '',
  image text not null default '',
  count_label text not null default '',
  show_in_quick_bar boolean not null default false,
  show_in_shop_by boolean not null default false,
  show_in_nav boolean not null default true,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists categories_active_sort_idx on public.categories (is_active, sort_order);

create trigger categories_set_updated_at
  before update on public.categories
  for each row execute function public.set_updated_at();

alter table public.categories enable row level security;

create policy "Public can read active categories"
  on public.categories for select
  to anon, authenticated
  using (
    is_active = true
    or exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

create policy "Admins can insert categories"
  on public.categories for insert
  to authenticated
  with check (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

create policy "Admins can update categories"
  on public.categories for update
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

create policy "Admins can delete categories"
  on public.categories for delete
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

-- 3. Products
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  category text not null,
  era text not null default 'Victorian',
  price integer not null check (price >= 0),
  compare_at_price integer check (compare_at_price is null or compare_at_price >= 0),
  currency text not null default 'INR',
  story text not null default '',
  curator_note text,
  gemstones jsonb not null default '[]'::jsonb,
  image text,
  secondary_images jsonb not null default '[]'::jsonb,
  hallmark_image text,
  timeline jsonb not null default '[]'::jsonb,
  is_ready_to_ship boolean not null default true,
  is_featured boolean not null default false,
  stock_quantity integer not null default 10 check (stock_quantity >= 0),
  specs jsonb not null default '{"metal":"","weight":"","condition":"","origin":""}'::jsonb,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_active_sort_idx on public.products (is_active, sort_order, created_at desc);
create index if not exists products_category_idx on public.products (category);
create index if not exists products_era_idx on public.products (era);
create index if not exists products_ready_to_ship_idx on public.products (is_ready_to_ship) where is_active = true;
create index if not exists products_featured_idx on public.products (is_featured) where is_active = true;

create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

alter table public.products enable row level security;

create policy "Public can read active products"
  on public.products for select
  to anon, authenticated
  using (
    is_active = true
    or exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

create policy "Admins can insert products"
  on public.products for insert
  to authenticated
  with check (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

create policy "Admins can update products"
  on public.products for update
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

create policy "Admins can delete products"
  on public.products for delete
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

-- 4. Banners
create table if not exists public.banners (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  subtitle text not null default '',
  image text not null,
  mobile_image text,
  cta_text text not null default 'SHOP OUR COLLECTIONS',
  cta_href text not null default '/collections',
  placement text not null default 'hero' check (placement in ('hero', 'announcement', 'promo')),
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists banners_active_placement_idx on public.banners (placement, is_active, sort_order);

create trigger banners_set_updated_at
  before update on public.banners
  for each row execute function public.set_updated_at();

alter table public.banners enable row level security;

create policy "Public can read active banners"
  on public.banners for select
  to anon, authenticated
  using (
    is_active = true
    or exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

create policy "Admins can insert banners"
  on public.banners for insert
  to authenticated
  with check (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

create policy "Admins can update banners"
  on public.banners for update
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

create policy "Admins can delete banners"
  on public.banners for delete
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

-- 5. Coupons (admin-only RLS; public validates via server API route)
create table if not exists public.coupons (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  description text not null default '',
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  discount_value integer not null check (discount_value > 0),
  min_order_amount integer not null default 0 check (min_order_amount >= 0),
  max_discount integer check (max_discount is null or max_discount >= 0),
  usage_limit integer check (usage_limit is null or usage_limit > 0),
  used_count integer not null default 0 check (used_count >= 0),
  expires_at timestamptz,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger coupons_set_updated_at
  before update on public.coupons
  for each row execute function public.set_updated_at();

alter table public.coupons enable row level security;

create policy "Admins can select coupons"
  on public.coupons for select
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

create policy "Admins can insert coupons"
  on public.coupons for insert
  to authenticated
  with check (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

create policy "Admins can update coupons"
  on public.coupons for update
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

create policy "Admins can delete coupons"
  on public.coupons for delete
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

-- 6. Orders (admin-only RLS; server routes write with service_role key)
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  razorpay_order_id text unique,
  razorpay_payment_id text,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  shipping_address text not null default '',
  shipping_pincode text not null default '',
  items jsonb not null default '[]'::jsonb,
  subtotal integer not null check (subtotal >= 0),
  coupon_code text,
  discount_amount integer not null default 0 check (discount_amount >= 0),
  total_amount integer not null check (total_amount >= 0),
  currency text not null default 'INR',
  payment_status text not null default 'pending' check (payment_status in ('pending', 'paid', 'failed', 'refunded')),
  order_status text not null default 'pending' check (order_status in ('pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled')),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_payment_status_idx on public.orders (payment_status);
create index if not exists orders_order_status_idx on public.orders (order_status);

create trigger orders_set_updated_at
  before update on public.orders
  for each row execute function public.set_updated_at();

alter table public.orders enable row level security;

create policy "Admins can select orders"
  on public.orders for select
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

create policy "Admins can insert orders"
  on public.orders for insert
  to authenticated
  with check (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

create policy "Admins can update orders"
  on public.orders for update
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

create policy "Admins can delete orders"
  on public.orders for delete
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

-- 7. Inquiries (Support / AppointmentBot submissions)
create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  purpose text not null default 'Support',
  name text not null,
  email text not null,
  phone text not null,
  jewelry_type text not null default '',
  message text not null default '',
  status text not null default 'new' check (status in ('new', 'contacted', 'resolved')),
  created_at timestamptz not null default now()
);

create index if not exists inquiries_created_at_idx on public.inquiries (created_at desc);

alter table public.inquiries enable row level security;

create policy "Public can submit inquiries"
  on public.inquiries for insert
  to anon, authenticated
  with check (
    length(trim(name)) > 0
    and length(trim(email)) > 3
    and position('@' in email) > 1
    and length(trim(phone)) > 0
  );

create policy "Admins can select inquiries"
  on public.inquiries for select
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

create policy "Admins can update inquiries"
  on public.inquiries for update
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

create policy "Admins can delete inquiries"
  on public.inquiries for delete
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

-- 8. Newsletter Subscribers
create table if not exists public.newsletter_subscribers (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists newsletter_created_at_idx on public.newsletter_subscribers (created_at desc);

alter table public.newsletter_subscribers enable row level security;

create policy "Public can subscribe to newsletter"
  on public.newsletter_subscribers for insert
  to anon, authenticated
  with check (
    length(trim(email)) > 3
    and position('@' in email) > 1
  );

create policy "Admins can select subscribers"
  on public.newsletter_subscribers for select
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

create policy "Admins can update subscribers"
  on public.newsletter_subscribers for update
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

create policy "Admins can delete subscribers"
  on public.newsletter_subscribers for delete
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

-- 9. Site Settings (singleton row id = 1)
create table if not exists public.site_settings (
  id integer primary key check (id = 1),
  store_name text not null default 'Ethenic Glitz',
  tagline text not null default 'Discover statement imitation jewellery with heritage-inspired designs and ornate craftsmanship.',
  announcement_text text not null default '',
  phone text not null default '+91 79775 56989',
  whatsapp text not null default '917977556989',
  email text not null default 'rafiquerrahman66@gmail.com',
  instagram_handle text not null default '@salfantique',
  instagram_url text not null default 'https://instagram.com/salfantique',
  address text not null default 'Shop no 3 Raghunath apartment, Fanaspada Gaon, Sector 19, Belapur, Navi Mumbai, 400614',
  opening_hours text not null default 'Mon – Sat: 11:00 AM – 8:00 PM',
  free_shipping_note text not null default 'Complimentary insured shipping across India',
  updated_at timestamptz not null default now()
);

create trigger site_settings_set_updated_at
  before update on public.site_settings
  for each row execute function public.set_updated_at();

alter table public.site_settings enable row level security;

create policy "Public can read site settings"
  on public.site_settings for select
  to anon, authenticated
  using (true);

create policy "Admins can insert site settings"
  on public.site_settings for insert
  to authenticated
  with check (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

create policy "Admins can update site settings"
  on public.site_settings for update
  to authenticated
  using (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

-- Explicit Data API grants (RLS still enforces row access)
grant select on public.categories, public.products, public.banners, public.site_settings to anon, authenticated;
grant insert on public.inquiries, public.newsletter_subscribers to anon, authenticated;
grant select on public.admin_users to authenticated;
grant insert, update, delete on public.categories, public.products, public.banners, public.coupons, public.orders, public.inquiries, public.newsletter_subscribers, public.site_settings to authenticated;
grant select on public.coupons, public.orders, public.inquiries, public.newsletter_subscribers to authenticated;

-- 10. Storage Bucket: product-images (public read, admin write/update/delete)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "Public can view product images"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'product-images');

create policy "Admins can upload product images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'product-images'
    and exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

create policy "Admins can update product images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'product-images'
    and exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  )
  with check (
    bucket_id = 'product-images'
    and exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );

create policy "Admins can delete product images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'product-images'
    and exists (
      select 1 from public.admin_users au
      where au.user_id = (select auth.uid())
    )
  );
