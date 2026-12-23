-- ============================================================================
-- White-Label Boutique E-Commerce Schema for Supabase (PostgreSQL)
-- Run this entire script inside Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. TABLES
-- ----------------------------------------------------------------------------

create table if not exists public.categories (
  id text primary key,
  name text not null,
  slug text not null unique,
  image_url text default '',
  description text default '',
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id text primary key,
  title text not null,
  category_id text references public.categories(id) on delete set null,
  price integer not null check (price >= 0),
  mrp integer not null check (mrp >= 0),
  image_url text default '',
  image_position text,
  image_filter text,
  image_scale numeric,
  description text default '',
  fabric_care text default '',
  variants jsonb not null default '["Standard"]'::jsonb,
  stock integer not null default 0 check (stock >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.header_links (
  id text primary key,
  label text not null,
  url_or_action text not null,
  sort_order integer not null default 0,
  is_visible boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_code text not null unique,
  customer_name text not null,
  phone text not null,
  address text not null,
  city text not null,
  pincode text not null,
  note text default '',
  items jsonb not null default '[]'::jsonb,
  total_amount integer not null check (total_amount >= 0),
  payment_method text not null default 'whatsapp' check (payment_method in ('whatsapp', 'razorpay', 'online')),
  payment_status text not null default 'Pending' check (payment_status in ('Pending', 'Paid', 'Failed', 'Refunded')),
  razorpay_order_id text,
  razorpay_payment_id text,
  order_status text not null default 'Pending Confirmation' check (
    order_status in ('Pending Confirmation', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled')
  ),
  stock_deducted boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  store_name text not null default 'YOUR STORE',
  tagline text not null default 'Handcrafted Living',
  logo_url text default '',
  whatsapp_number text not null default '',
  support_email text not null default '',
  store_address text not null default '',
  footer_text text not null default '© 2026 All rights reserved.',
  announcement_text text not null default 'Complimentary shipping on eligible orders',
  free_shipping_threshold integer not null default 2499,
  active_theme text not null default 'classic',
  theme_config jsonb not null default '{}'::jsonb,
  whatsapp_orders_enabled boolean not null default true,
  razorpay_enabled boolean not null default false,
  razorpay_key_id text default '',
  updated_at timestamptz not null default now()
);

-- Seed singleton settings row if missing
insert into public.store_settings (id)
values (1)
on conflict (id) do nothing;

-- Helpful indexes
create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_active on public.products(is_active);
create index if not exists idx_orders_created_at on public.orders(created_at desc);
create index if not exists idx_orders_status on public.orders(order_status);
create index if not exists idx_orders_razorpay_order on public.orders(razorpay_order_id);

-- ----------------------------------------------------------------------------
-- 2. ROW LEVEL SECURITY (RLS)
-- IMPORTANT: Disable public "Allow new users to sign up" in Supabase Dashboard
-- -> Authentication -> Providers -> Email so ONLY invited Admins can sign in.
-- ----------------------------------------------------------------------------

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.header_links enable row level security;
alter table public.orders enable row level security;
alter table public.store_settings enable row level security;

-- Drop existing policies cleanly so script is safe to re-run
drop policy if exists "Public can read visible categories" on public.categories;
drop policy if exists "Admin full access categories" on public.categories;
drop policy if exists "Public can read active products" on public.products;
drop policy if exists "Admin full access products" on public.products;
drop policy if exists "Public can read visible header links" on public.header_links;
drop policy if exists "Admin full access header links" on public.header_links;
drop policy if exists "Public can place orders" on public.orders;
drop policy if exists "Admin full access orders" on public.orders;
drop policy if exists "Public can read store settings" on public.store_settings;
drop policy if exists "Admin full access store settings" on public.store_settings;

-- Categories
create policy "Public can read visible categories"
  on public.categories for select
  to anon, authenticated
  using (is_visible = true or auth.role() = 'authenticated');

create policy "Admin full access categories"
  on public.categories for all
  to authenticated
  using (true)
  with check (true);

-- Products
create policy "Public can read active products"
  on public.products for select
  to anon, authenticated
  using (is_active = true or auth.role() = 'authenticated');

create policy "Admin full access products"
  on public.products for all
  to authenticated
  using (true)
  with check (true);

-- Header Links
create policy "Public can read visible header links"
  on public.header_links for select
  to anon, authenticated
  using (is_visible = true or auth.role() = 'authenticated');

create policy "Admin full access header links"
  on public.header_links for all
  to authenticated
  using (true)
  with check (true);

-- Orders (anon can ONLY insert new pending orders; NEVER read others' orders)
create policy "Public can place orders"
  on public.orders for insert
  to anon, authenticated
  with check (
    payment_status = 'Pending'
    and order_status = 'Pending Confirmation'
    and stock_deducted = false
    and total_amount >= 0
  );

create policy "Admin full access orders"
  on public.orders for all
  to authenticated
  using (true)
  with check (true);

-- Store Settings
create policy "Public can read store settings"
  on public.store_settings for select
  to anon, authenticated
  using (true);

create policy "Admin full access store settings"
  on public.store_settings for all
  to authenticated
  using (true)
  with check (true);

-- ----------------------------------------------------------------------------
-- 3. STORAGE BUCKET: store-assets (Direct Image Uploads)
-- ----------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'store-assets',
  'store-assets',
  true,
  5242880, -- 5 MB
  array['image/jpeg', 'image/png', 'image/webp', 'image/gif']
)
on conflict (id) do update
set public = true,
    file_size_limit = 5242880,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

drop policy if exists "Public read store-assets" on storage.objects;
drop policy if exists "Authenticated upload store-assets" on storage.objects;
drop policy if exists "Authenticated update store-assets" on storage.objects;
drop policy if exists "Authenticated delete store-assets" on storage.objects;

create policy "Public read store-assets"
  on storage.objects for select
  to public
  using (bucket_id = 'store-assets');

create policy "Authenticated upload store-assets"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'store-assets');

create policy "Authenticated update store-assets"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'store-assets');

create policy "Authenticated delete store-assets"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'store-assets');

-- ----------------------------------------------------------------------------
-- 4. ATOMIC STOCK RPC FUNCTIONS
-- ----------------------------------------------------------------------------

create or replace function public.confirm_order_and_deduct_stock(p_order_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item jsonb;
  v_product_id text;
  v_qty integer;
  v_current_stock integer;
begin
  -- Allow authenticated Admin users or Edge Function service_role only
  if coalesce(auth.role(), '') not in ('authenticated', 'service_role') then
    raise exception 'Unauthorized: admin or service role required';
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found: %', p_order_id;
  end if;

  if not v_order.stock_deducted then
    for v_item in select * from jsonb_array_elements(v_order.items)
    loop
      v_product_id := v_item->>'productId';
      v_qty := greatest(0, coalesce((v_item->>'quantity')::integer, 0));

      if v_qty > 0 and v_product_id is not null then
        select stock into v_current_stock
        from public.products
        where id = v_product_id
        for update;

        if found then
          if v_current_stock < v_qty then
            raise exception 'Insufficient stock for product % (available: %, requested: %)',
              v_product_id, v_current_stock, v_qty;
          end if;

          update public.products
          set stock = stock - v_qty
          where id = v_product_id;
        end if;
      end if;
    end loop;
  end if;

  update public.orders
  set order_status = 'Confirmed',
      stock_deducted = true
  where id = p_order_id
  returning * into v_order;

  return to_jsonb(v_order);
end;
$$;

create or replace function public.cancel_order_and_restore_stock(p_order_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_item jsonb;
  v_product_id text;
  v_qty integer;
begin
  if coalesce(auth.role(), '') not in ('authenticated', 'service_role') then
    raise exception 'Unauthorized: admin or service role required';
  end if;

  select * into v_order
  from public.orders
  where id = p_order_id
  for update;

  if not found then
    raise exception 'Order not found: %', p_order_id;
  end if;

  if v_order.stock_deducted then
    for v_item in select * from jsonb_array_elements(v_order.items)
    loop
      v_product_id := v_item->>'productId';
      v_qty := greatest(0, coalesce((v_item->>'quantity')::integer, 0));

      if v_qty > 0 and v_product_id is not null then
        update public.products
        set stock = stock + v_qty
        where id = v_product_id;
      end if;
    end loop;
  end if;

  update public.orders
  set order_status = 'Cancelled',
      stock_deducted = false
  where id = p_order_id
  returning * into v_order;

  return to_jsonb(v_order);
end;
$$;

revoke execute on function public.confirm_order_and_deduct_stock(uuid) from anon, public;
revoke execute on function public.cancel_order_and_restore_stock(uuid) from anon, public;
grant execute on function public.confirm_order_and_deduct_stock(uuid) to authenticated, service_role;
grant execute on function public.cancel_order_and_restore_stock(uuid) to authenticated, service_role;
