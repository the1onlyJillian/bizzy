-- =====================================================================
-- BIZZY — Your Business Bestie
-- Skema awal: tabel, constraint, index, trigger updated_at, RLS, dan RPC.
-- =====================================================================

create extension if not exists "pgcrypto";

-- ---------- Helper: updated_at ----------
create or replace function public.set_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------- Tabel ----------
create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  business_name text not null check (char_length(business_name) between 2 and 120),
  business_type text,
  description text,
  phone text,
  address text,
  logo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text not null,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.business_members (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade on update cascade,
  user_id uuid not null references public.profiles(id) on delete cascade on update cascade,
  role text not null check (role in ('admin','staff')),
  status text not null default 'active' check (status in ('active','inactive','invited')),
  joined_at timestamptz not null default now(),
  unique (business_id, user_id)
);
create index on public.business_members(user_id);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade on update cascade,
  category_name text not null check (char_length(category_name) between 1 and 80),
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, category_name)
);
create index on public.categories(business_id);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade on update cascade,
  category_id uuid references public.categories(id) on delete restrict on update cascade,
  product_name text not null check (char_length(product_name) between 1 and 120),
  sku text not null,
  description text,
  cost_price numeric(14,2) not null default 0 check (cost_price >= 0),
  selling_price numeric(14,2) not null default 0 check (selling_price >= 0),
  stock integer not null default 0 check (stock >= 0),
  minimum_stock integer not null default 0 check (minimum_stock >= 0),
  unit text not null default 'pcs',
  image_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (business_id, sku)
);
create index on public.products(business_id, is_active);
create index on public.products(business_id, product_name);

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade on update cascade,
  transaction_number text not null,
  staff_id uuid not null references public.profiles(id) on delete restrict,
  subtotal numeric(14,2) not null check (subtotal >= 0),
  discount numeric(14,2) not null default 0 check (discount >= 0),
  total_amount numeric(14,2) not null check (total_amount >= 0),
  payment_method text not null check (payment_method in ('cash','transfer','qris','ewallet','other')),
  paid_amount numeric(14,2) not null check (paid_amount >= 0),
  change_amount numeric(14,2) not null default 0 check (change_amount >= 0),
  status text not null default 'completed' check (status in ('completed','void')),
  client_request_id uuid,
  created_at timestamptz not null default now(),
  unique (business_id, transaction_number),
  unique (business_id, client_request_id)
);
create index on public.transactions(business_id, created_at desc);
create index on public.transactions(staff_id, created_at desc);

create table public.transaction_items (
  id uuid primary key default gen_random_uuid(),
  transaction_id uuid not null references public.transactions(id) on delete cascade on update cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name_snapshot text not null,
  quantity integer not null check (quantity > 0),
  cost_price_snapshot numeric(14,2) not null check (cost_price_snapshot >= 0),
  selling_price_snapshot numeric(14,2) not null check (selling_price_snapshot >= 0),
  subtotal numeric(14,2) not null check (subtotal >= 0)
);
create index on public.transaction_items(transaction_id);
create index on public.transaction_items(product_id);

create table public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  movement_type text not null check (movement_type in ('in','out','adjustment','sale','initial')),
  quantity integer not null,
  stock_before integer not null check (stock_before >= 0),
  stock_after integer not null check (stock_after >= 0),
  notes text,
  created_at timestamptz not null default now()
);
create index on public.stock_movements(business_id, created_at desc);
create index on public.stock_movements(product_id);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete set null,
  expense_name text not null check (char_length(expense_name) between 1 and 120),
  category text not null,
  amount numeric(14,2) not null check (amount > 0),
  description text,
  expense_date date not null default current_date,
  receipt_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.expenses(business_id, expense_date desc);

create table public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'Percakapan baru',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index on public.ai_conversations(business_id, user_id, updated_at desc);

create table public.ai_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.ai_conversations(id) on delete cascade,
  role text not null check (role in ('user','assistant')),
  content text not null,
  -- clock_timestamp(): pertanyaan & jawaban disimpan dalam satu insert, urutannya harus tetap terjaga
  created_at timestamptz not null default clock_timestamp()
);
create index on public.ai_messages(conversation_id, created_at);

create table public.business_settings (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null unique references public.businesses(id) on delete cascade,
  currency text not null default 'IDR',
  timezone text not null default 'Asia/Jakarta',
  receipt_footer text default 'Terima kasih sudah berbelanja!',
  low_stock_notification boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- updated_at triggers
do $$
declare t text;
begin
  foreach t in array array['businesses','profiles','categories','products','expenses','ai_conversations','business_settings'] loop
    execute format('create trigger trg_%1$s_updated before update on public.%1$s for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- ---------- Helper fungsi role (SECURITY DEFINER agar tidak rekursif di RLS) ----------
create or replace function public.is_member(b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from business_members
                 where business_id = b and user_id = auth.uid() and status = 'active');
$$;

create or replace function public.is_admin(b uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from business_members
                 where business_id = b and user_id = auth.uid() and role = 'admin' and status = 'active');
$$;

-- ---------- Profil otomatis saat user dibuat ----------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------- RLS ----------
alter table public.businesses enable row level security;
alter table public.profiles enable row level security;
alter table public.business_members enable row level security;
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.transactions enable row level security;
alter table public.transaction_items enable row level security;
alter table public.stock_movements enable row level security;
alter table public.expenses enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;
alter table public.business_settings enable row level security;

-- businesses: anggota boleh baca, admin boleh ubah. Insert hanya via RPC register_business.
create policy "member read business" on public.businesses for select using (public.is_member(id));
create policy "admin update business" on public.businesses for update using (public.is_admin(id)) with check (public.is_admin(id));

-- profiles: diri sendiri, atau rekan satu bisnis (untuk nama staff di struk/laporan)
create policy "read own or colleague profile" on public.profiles for select using (
  id = auth.uid() or exists (
    select 1 from business_members me join business_members other on other.business_id = me.business_id
    where me.user_id = auth.uid() and me.status = 'active' and other.user_id = profiles.id)
);
create policy "update own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());

-- business_members: user lihat keanggotaannya sendiri; admin lihat & ubah semua anggota bisnisnya.
-- Tidak ada policy insert/delete untuk client: penambahan via Edge Function invite-staff / RPC.
create policy "read own membership" on public.business_members for select using (user_id = auth.uid() or public.is_admin(business_id));
create policy "admin update member" on public.business_members for update
  using (public.is_admin(business_id) and user_id <> auth.uid())
  with check (public.is_admin(business_id) and role = 'staff');

-- categories: anggota baca, admin kelola
create policy "member read categories" on public.categories for select using (public.is_member(business_id));
create policy "admin insert categories" on public.categories for insert with check (public.is_admin(business_id));
create policy "admin update categories" on public.categories for update using (public.is_admin(business_id)) with check (public.is_admin(business_id));
create policy "admin delete categories" on public.categories for delete using (public.is_admin(business_id));

-- products: anggota baca, admin tambah/ubah. Tidak ada DELETE (arsipkan via is_active).
create policy "member read products" on public.products for select using (public.is_member(business_id));
create policy "admin insert products" on public.products for insert with check (public.is_admin(business_id));
create policy "admin update products" on public.products for update using (public.is_admin(business_id)) with check (public.is_admin(business_id));

-- transactions: admin semua; staff hanya miliknya. Insert hanya via RPC create_sale.
create policy "read transactions" on public.transactions for select using (
  public.is_admin(business_id) or (public.is_member(business_id) and staff_id = auth.uid())
);
create policy "read transaction items" on public.transaction_items for select using (
  exists (select 1 from transactions t where t.id = transaction_id
          and (public.is_admin(t.business_id) or (public.is_member(t.business_id) and t.staff_id = auth.uid())))
);

-- stock_movements: hanya admin baca; tulis via RPC.
create policy "admin read stock movements" on public.stock_movements for select using (public.is_admin(business_id));

-- expenses: admin saja
create policy "admin all expenses" on public.expenses for all using (public.is_admin(business_id)) with check (public.is_admin(business_id) and user_id = auth.uid());

-- AI: admin saja, milik sendiri
create policy "admin own conversations" on public.ai_conversations for all
  using (public.is_admin(business_id) and user_id = auth.uid())
  with check (public.is_admin(business_id) and user_id = auth.uid());
create policy "admin own messages" on public.ai_messages for all using (
  exists (select 1 from ai_conversations c where c.id = conversation_id and c.user_id = auth.uid() and public.is_admin(c.business_id))
) with check (
  exists (select 1 from ai_conversations c where c.id = conversation_id and c.user_id = auth.uid() and public.is_admin(c.business_id))
);

-- settings: anggota baca (footer struk), admin ubah
create policy "member read settings" on public.business_settings for select using (public.is_member(business_id));
create policy "admin update settings" on public.business_settings for update using (public.is_admin(business_id)) with check (public.is_admin(business_id));

-- ---------- RPC: registrasi bisnis (user pertama = admin) ----------
create or replace function public.register_business(p_business_name text, p_business_type text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare b uuid;
begin
  if auth.uid() is null then raise exception 'Harus login' using errcode = '28000'; end if;
  if exists (select 1 from business_members where user_id = auth.uid()) then
    raise exception 'Akun ini sudah terdaftar pada sebuah bisnis';
  end if;
  insert into businesses (business_name, business_type) values (trim(p_business_name), p_business_type) returning id into b;
  insert into business_members (business_id, user_id, role, status) values (b, auth.uid(), 'admin', 'active');
  insert into business_settings (business_id) values (b);
  return b;
end $$;

-- ---------- RPC: transaksi penjualan atomik ----------
-- p_items: [{"product_id": uuid, "quantity": int}]
create or replace function public.create_sale(
  p_business_id uuid,
  p_items jsonb,
  p_payment_method text,
  p_paid_amount numeric,
  p_discount numeric default 0,
  p_client_request_id uuid default null
) returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_tx uuid;
  v_existing uuid;
  v_subtotal numeric := 0;
  v_total numeric;
  v_item jsonb;
  v_prod products%rowtype;
  v_qty int;
  v_number text;
begin
  if not public.is_member(p_business_id) then raise exception 'Akses ditolak' using errcode = '42501'; end if;
  if p_items is null or jsonb_array_length(p_items) = 0 then raise exception 'Keranjang masih kosong'; end if;
  if p_payment_method not in ('cash','transfer','qris','ewallet','other') then raise exception 'Metode pembayaran tidak valid'; end if;
  if coalesce(p_discount,0) < 0 then raise exception 'Diskon tidak boleh negatif'; end if;

  -- Idempotensi: cegah transaksi ganda karena double-click / retry
  if p_client_request_id is not null then
    select id into v_existing from transactions where business_id = p_business_id and client_request_id = p_client_request_id;
    if v_existing is not null then return v_existing; end if;
  end if;

  -- Hitung subtotal dengan mengunci baris produk
  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::int;
    if v_qty is null or v_qty <= 0 then raise exception 'Jumlah produk tidak valid'; end if;
    select * into v_prod from products where id = (v_item->>'product_id')::uuid and business_id = p_business_id for update;
    if not found or not v_prod.is_active then raise exception 'Produk tidak ditemukan atau tidak aktif'; end if;
    if v_prod.stock < v_qty then raise exception 'Stok % tidak mencukupi (tersisa %)', v_prod.product_name, v_prod.stock; end if;
    v_subtotal := v_subtotal + v_prod.selling_price * v_qty;
  end loop;

  v_total := greatest(v_subtotal - coalesce(p_discount,0), 0);
  if p_payment_method = 'cash' and p_paid_amount < v_total then raise exception 'Nominal pembayaran kurang dari total'; end if;
  if p_payment_method <> 'cash' then p_paid_amount := v_total; end if;

  v_number := 'TRX-' || to_char(now() at time zone 'Asia/Jakarta', 'YYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,6));

  insert into transactions (business_id, transaction_number, staff_id, subtotal, discount, total_amount, payment_method, paid_amount, change_amount, client_request_id)
  values (p_business_id, v_number, auth.uid(), v_subtotal, coalesce(p_discount,0), v_total, p_payment_method, p_paid_amount, p_paid_amount - v_total, p_client_request_id)
  returning id into v_tx;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::int;
    select * into v_prod from products where id = (v_item->>'product_id')::uuid;
    insert into transaction_items (transaction_id, product_id, product_name_snapshot, quantity, cost_price_snapshot, selling_price_snapshot, subtotal)
    values (v_tx, v_prod.id, v_prod.product_name, v_qty, v_prod.cost_price, v_prod.selling_price, v_prod.selling_price * v_qty);
    update products set stock = stock - v_qty where id = v_prod.id;
    insert into stock_movements (business_id, product_id, user_id, movement_type, quantity, stock_before, stock_after, notes)
    values (p_business_id, v_prod.id, auth.uid(), 'sale', -v_qty, v_prod.stock, v_prod.stock - v_qty, 'Penjualan ' || v_number);
  end loop;

  return v_tx;
end $$;

-- ---------- RPC: penyesuaian stok (admin) ----------
create or replace function public.adjust_stock(p_product_id uuid, p_type text, p_quantity int, p_notes text)
returns integer language plpgsql security definer set search_path = public as $$
declare v_prod products%rowtype; v_after int; v_delta int;
begin
  select * into v_prod from products where id = p_product_id for update;
  if not found or not public.is_admin(v_prod.business_id) then raise exception 'Akses ditolak' using errcode = '42501'; end if;
  if p_quantity is null or p_quantity < 0 then raise exception 'Jumlah tidak valid'; end if;
  if p_type = 'in' then v_after := v_prod.stock + p_quantity;
  elsif p_type = 'out' then v_after := v_prod.stock - p_quantity;
  elsif p_type = 'adjustment' then v_after := p_quantity;
  else raise exception 'Jenis perubahan tidak valid'; end if;
  if v_after < 0 then raise exception 'Stok tidak boleh negatif'; end if;
  if coalesce(trim(p_notes),'') = '' then raise exception 'Alasan perubahan wajib diisi'; end if;
  v_delta := v_after - v_prod.stock;
  update products set stock = v_after where id = p_product_id;
  insert into stock_movements (business_id, product_id, user_id, movement_type, quantity, stock_before, stock_after, notes)
  values (v_prod.business_id, p_product_id, auth.uid(), p_type, v_delta, v_prod.stock, v_after, p_notes);
  return v_after;
end $$;

-- Catat stok awal saat produk dibuat
create or replace function public.log_initial_stock()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.stock > 0 then
    insert into stock_movements (business_id, product_id, user_id, movement_type, quantity, stock_before, stock_after, notes)
    values (new.business_id, new.id, auth.uid(), 'initial', new.stock, 0, new.stock, 'Stok awal');
  end if;
  return new;
end $$;
create trigger trg_products_initial_stock after insert on public.products for each row execute function public.log_initial_stock();

-- Cegah admin mengubah stok langsung lewat UPDATE (harus lewat adjust_stock agar tercatat)
create or replace function public.guard_stock_update()
returns trigger language plpgsql set search_path = public as $$
begin
  -- Di dalam RPC SECURITY DEFINER current_user adalah pemilik fungsi, bukan 'authenticated'
  if new.stock <> old.stock and current_user = 'authenticated' then
    raise exception 'Ubah stok melalui menu Inventaris agar tercatat';
  end if;
  return new;
end $$;
create trigger trg_products_guard_stock before update on public.products for each row execute function public.guard_stock_update();

-- ---------- Storage: gambar produk ----------
insert into storage.buckets (id, name, public) values ('product-images', 'product-images', true) on conflict do nothing;
create policy "admin upload product images" on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and public.is_admin(((storage.foldername(name))[1])::uuid));
-- Gambar dibuka lewat URL publik bucket; policy ini hanya untuk listing lewat API
create policy "admin read product images" on storage.objects for select to authenticated
  using (bucket_id = 'product-images' and public.is_admin(((storage.foldername(name))[1])::uuid));

-- Staff yang diundang lewat email mengaktifkan keanggotaannya saat login pertama
create or replace function public.accept_invitation()
returns void language sql security definer set search_path = public as $$
  update business_members set status = 'active', joined_at = now()
  where user_id = auth.uid() and status = 'invited';
$$;

-- ---------- Hak akses ----------
-- Pengunjung tanpa login (anon) tidak punya akses apa pun ke tabel maupun fungsi.
revoke all on all tables in schema public from anon, authenticated;
grant select on all tables in schema public to authenticated;
grant insert, update, delete on public.categories, public.expenses, public.ai_conversations, public.ai_messages to authenticated;
grant insert, update on public.products to authenticated;
grant update on public.businesses, public.business_settings to authenticated;
-- Hanya kolom ini yang boleh diubah: role, user_id, business_id, dan email tidak bisa dimanipulasi dari client
grant update (status) on public.business_members to authenticated;
grant update (full_name, avatar_url) on public.profiles to authenticated;
grant all on all tables in schema public to service_role;

revoke execute on function
  public.set_updated_at(), public.handle_new_user(), public.log_initial_stock(), public.guard_stock_update(),
  public.is_member(uuid), public.is_admin(uuid), public.accept_invitation(), public.register_business(text, text),
  public.create_sale(uuid, jsonb, text, numeric, numeric, uuid), public.adjust_stock(uuid, text, int, text)
  from public, anon, authenticated;
grant execute on function public.is_member(uuid), public.is_admin(uuid) to authenticated;
grant execute on function public.accept_invitation() to authenticated;
grant execute on function public.register_business(text, text) to authenticated;
grant execute on function public.create_sale(uuid, jsonb, text, numeric, numeric, uuid) to authenticated;
grant execute on function public.adjust_stock(uuid, text, int, text) to authenticated;
