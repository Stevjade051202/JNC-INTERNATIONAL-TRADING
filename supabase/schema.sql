-- JNC International Trading starter database
create extension if not exists pgcrypto;

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  category text not null default 'General Supplies',
  description text,
  image_url text,
  sku text,
  unit text not null default 'unit',
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  company_name text,
  email text not null,
  phone text,
  delivery_location text,
  items jsonb not null default '[]'::jsonb,
  message text,
  status text not null default 'new' check (status in ('new','reviewing','quoted','confirmed','processing','ready','completed','cancelled')),
  created_at timestamptz not null default now()
);

-- Keep existing installations compatible with the quotation inquiry cart.
alter table public.inquiries add column if not exists delivery_location text;
alter table public.inquiries add column if not exists items jsonb not null default '[]'::jsonb;
alter table public.inquiries drop constraint if exists inquiries_status_check;
alter table public.inquiries add constraint inquiries_status_check check (status in ('new','reviewing','quoted','confirmed','processing','ready','completed','cancelled'));

create table if not exists public.quotations (
  id uuid primary key default gen_random_uuid(),
  inquiry_id uuid references public.inquiries(id) on delete set null,
  quotation_number text not null unique,
  customer_name text not null,
  customer_email text,
  subtotal numeric(12,2) not null default 0,
  tax numeric(12,2) not null default 0,
  total numeric(12,2) not null default 0,
  status text not null default 'draft' check (status in ('draft','sent','accepted','declined')),
  valid_until date,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.quotation_items (
  id uuid primary key default gen_random_uuid(),
  quotation_id uuid not null references public.quotations(id) on delete cascade,
  description text not null,
  quantity numeric(12,2) not null default 1,
  unit_price numeric(12,2) not null default 0,
  amount numeric(12,2) generated always as (quantity * unit_price) stored
);

create table if not exists public.suppliers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_person text,
  email text,
  phone text,
  address text,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists products_category_idx on public.products(category);
create index if not exists inquiries_status_idx on public.inquiries(status);
create index if not exists inquiries_created_at_idx on public.inquiries(created_at desc);

alter table public.products enable row level security;
alter table public.inquiries enable row level security;
alter table public.quotations enable row level security;
alter table public.quotation_items enable row level security;
alter table public.suppliers enable row level security;

-- Public visitors can only read active products.
create policy "Public can view active products" on public.products
for select using (is_active = true);

-- Authenticated administrators can manage product records.
create policy "Authenticated users manage products" on public.products
for all to authenticated using (true) with check (true);

-- Anyone can submit an inquiry. Only authenticated users can read/update/delete inquiries.
create policy "Anyone can submit inquiries" on public.inquiries
for insert to anon, authenticated with check (true);
create policy "Authenticated users manage inquiries" on public.inquiries
for all to authenticated using (true) with check (true);

-- Commercial records are private to authenticated administrators.
create policy "Authenticated users manage quotations" on public.quotations
for all to authenticated using (true) with check (true);
create policy "Authenticated users manage quotation items" on public.quotation_items
for all to authenticated using (true) with check (true);
create policy "Authenticated users manage suppliers" on public.suppliers
for all to authenticated using (true) with check (true);

-- Starter seed products are intentionally generic placeholders. Remove or replace after confirmation.
insert into public.products (name,slug,category,description,sku,is_active)
values
('Personal Protective Equipment','personal-protective-equipment','Safety & Protection','Sample listing — replace with verified product specifications.','SAMPLE-001',true),
('Emergency Response Kit','emergency-response-kit','Rescue & Emergency','Sample listing — confirm actual contents and availability.','SAMPLE-002',true),
('Industrial Supply Package','industrial-supply-package','Industrial Supplies','Sample listing — replace with verified product specifications.','SAMPLE-003',true)
on conflict (slug) do nothing;
