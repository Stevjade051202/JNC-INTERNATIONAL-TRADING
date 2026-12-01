-- ============================================================
-- JNC INTERNATIONAL TRADING – ERP EXTENSION SCHEMA
-- Run this in Supabase SQL Editor AFTER the existing schema.sql
-- ============================================================

-- Categories
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  created_at timestamptz default now()
);

-- Brands
create table if not exists public.brands (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  created_at timestamptz default now()
);

-- ERP Products (extends existing products table concept)
create table if not exists public.erp_products (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  category_id uuid references public.categories(id) on delete set null,
  brand_id uuid references public.brands(id) on delete set null,
  description text,
  unit text not null default 'unit',
  purchase_cost numeric(12,2) not null default 0,
  selling_price numeric(12,2) not null default 0,
  current_stock integer not null default 0,
  min_stock integer not null default 0,
  max_stock integer not null default 0,
  barcode text,
  status text not null default 'active' check (status in ('active','inactive')),
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Customers
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  company text,
  email text,
  phone text,
  address text,
  city text,
  notes text,
  created_at timestamptz default now()
);

-- Orders
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  customer_id uuid references public.customers(id) on delete set null,
  customer_name text not null,
  customer_email text not null default '',
  status text not null default 'pending'
    check (status in ('pending','reviewing','approved','processing','ready','shipped','delivered','cancelled')),
  total_amount numeric(12,2) not null default 0,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.erp_products(id) on delete set null,
  product_name text not null,
  quantity integer not null default 1,
  unit_price numeric(12,2) not null default 0,
  total_price numeric(12,2) not null default 0
);

-- Purchase Orders
create table if not exists public.purchase_orders (
  id uuid primary key default gen_random_uuid(),
  po_number text not null unique,
  supplier_id uuid references public.suppliers(id) on delete set null,
  supplier_name text not null,
  status text not null default 'draft'
    check (status in ('draft','pending','approved','ordered','partial','received','cancelled')),
  total_amount numeric(12,2) not null default 0,
  notes text,
  created_at timestamptz default now()
);

create table if not exists public.po_items (
  id uuid primary key default gen_random_uuid(),
  po_id uuid not null references public.purchase_orders(id) on delete cascade,
  product_id uuid references public.erp_products(id) on delete set null,
  product_name text not null,
  quantity integer not null default 1,
  received_qty integer not null default 0,
  unit_cost numeric(12,2) not null default 0,
  total_cost numeric(12,2) not null default 0
);

-- Invoices
create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  invoice_number text not null unique,
  order_id uuid references public.orders(id) on delete set null,
  customer_id uuid references public.customers(id) on delete set null,
  customer_name text not null,
  customer_email text not null default '',
  status text not null default 'draft'
    check (status in ('draft','sent','paid','partial','overdue','cancelled')),
  subtotal numeric(12,2) not null default 0,
  tax numeric(12,2) not null default 0,
  discount numeric(12,2) not null default 0,
  total_amount numeric(12,2) not null default 0,
  amount_paid numeric(12,2) not null default 0,
  due_date date,
  notes text,
  created_at timestamptz default now()
);

create table if not exists public.invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  product_name text not null,
  quantity integer not null default 1,
  unit_price numeric(12,2) not null default 0,
  total_price numeric(12,2) not null default 0
);

-- Payments
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  reference text not null,
  amount numeric(12,2) not null,
  method text not null default 'cash'
    check (method in ('cash','bank_transfer','check','online','other')),
  date date not null default current_date,
  notes text,
  created_at timestamptz default now()
);

-- Deliveries
create table if not exists public.deliveries (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references public.orders(id) on delete set null,
  reference text not null,
  tracking_number text,
  customer_name text not null,
  address text not null,
  status text not null default 'pending'
    check (status in ('pending','assigned','in_transit','delivered','failed')),
  assigned_to text,
  scheduled_date date,
  delivered_date date,
  notes text,
  created_at timestamptz default now()
);

-- Inventory Transactions
create table if not exists public.inventory_transactions (
  id uuid primary key default gen_random_uuid(),
  product_id uuid references public.erp_products(id) on delete cascade,
  product_name text not null,
  type text not null check (type in ('stock_in','stock_out','adjustment','transfer')),
  quantity integer not null,
  previous_stock integer not null,
  new_stock integer not null,
  reference text,
  reason text,
  created_by text,
  created_at timestamptz default now()
);

-- Employees
create table if not exists public.employees (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  email text not null unique,
  role text not null default 'sales'
    check (role in ('super_admin','admin','sales','warehouse','accounting')),
  phone text,
  is_active boolean not null default true,
  created_at timestamptz default now()
);

-- Activity Logs
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  user_name text not null default 'System',
  action text not null,
  entity text,
  entity_id text,
  details text,
  created_at timestamptz default now()
);

-- Notifications
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  message text not null,
  type text not null default 'system'
    check (type in ('order','inventory','payment','delivery','system')),
  is_read boolean not null default false,
  link text,
  created_at timestamptz default now()
);

-- Company Settings
create table if not exists public.company_settings (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'JNC International Trading',
  logo_url text,
  address text,
  phone text,
  email text,
  tax_id text,
  currency text not null default 'PHP',
  invoice_prefix text not null default 'INV',
  quote_prefix text not null default 'QUO',
  po_prefix text not null default 'PO',
  payment_terms text,
  updated_at timestamptz default now()
);

insert into public.company_settings (name) values ('JNC International Trading') on conflict do nothing;

-- RLS
alter table public.categories             enable row level security;
alter table public.brands                 enable row level security;
alter table public.erp_products           enable row level security;
alter table public.customers              enable row level security;
alter table public.orders                 enable row level security;
alter table public.order_items            enable row level security;
alter table public.purchase_orders        enable row level security;
alter table public.po_items               enable row level security;
alter table public.invoices               enable row level security;
alter table public.invoice_items          enable row level security;
alter table public.payments               enable row level security;
alter table public.deliveries             enable row level security;
alter table public.inventory_transactions enable row level security;
alter table public.employees              enable row level security;
alter table public.activity_logs          enable row level security;
alter table public.notifications          enable row level security;
alter table public.company_settings       enable row level security;

do $$ begin
  if not exists (select 1 from pg_policies where tablename='categories' and policyname='auth_all') then
    create policy "auth_all" on public.categories for all to authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where tablename='brands' and policyname='auth_all') then
    create policy "auth_all" on public.brands for all to authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where tablename='erp_products' and policyname='auth_all') then
    create policy "auth_all" on public.erp_products for all to authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where tablename='customers' and policyname='auth_all') then
    create policy "auth_all" on public.customers for all to authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where tablename='orders' and policyname='auth_all') then
    create policy "auth_all" on public.orders for all to authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where tablename='order_items' and policyname='auth_all') then
    create policy "auth_all" on public.order_items for all to authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where tablename='purchase_orders' and policyname='auth_all') then
    create policy "auth_all" on public.purchase_orders for all to authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where tablename='po_items' and policyname='auth_all') then
    create policy "auth_all" on public.po_items for all to authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where tablename='invoices' and policyname='auth_all') then
    create policy "auth_all" on public.invoices for all to authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where tablename='invoice_items' and policyname='auth_all') then
    create policy "auth_all" on public.invoice_items for all to authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where tablename='payments' and policyname='auth_all') then
    create policy "auth_all" on public.payments for all to authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where tablename='deliveries' and policyname='auth_all') then
    create policy "auth_all" on public.deliveries for all to authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where tablename='inventory_transactions' and policyname='auth_all') then
    create policy "auth_all" on public.inventory_transactions for all to authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where tablename='employees' and policyname='auth_all') then
    create policy "auth_all" on public.employees for all to authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where tablename='activity_logs' and policyname='auth_all') then
    create policy "auth_all" on public.activity_logs for all to authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where tablename='notifications' and policyname='auth_all') then
    create policy "auth_all" on public.notifications for all to authenticated using (true) with check (true);
  end if;
  if not exists (select 1 from pg_policies where tablename='company_settings' and policyname='auth_all') then
    create policy "auth_all" on public.company_settings for all to authenticated using (true) with check (true);
  end if;
end $$;
