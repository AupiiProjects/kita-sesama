-- Skema DariKitaUntukSesama untuk Supabase (Postgres).
-- Jalankan seluruh isi file ini di: Supabase → SQL Editor → New query → Run.
-- Bisa dijalankan ulang (idempotent) tanpa menghapus data.

-- ============================================================
-- 1. TABEL
-- ============================================================

create table if not exists public.campaigns (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique default '',
  title          text not null default '',
  category       text not null default 'kemanusiaan',
  location       text not null default '',
  excerpt        text not null default '',
  story          text not null default '',
  appeal         text not null default '',
  image_url      text not null default '',
  target_amount  bigint not null default 0,
  raised_amount  bigint not null default 0,
  donor_count    integer not null default 0,
  deadline       text,
  status         text not null default 'draft',
  urgent         boolean not null default false,
  featured_order integer,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists campaigns_status_created_idx on public.campaigns (status, created_at desc);
create index if not exists campaigns_featured_idx on public.campaigns (featured_order);

create table if not exists public.donations (
  id          uuid primary key default gen_random_uuid(),
  campaign_id uuid references public.campaigns (id) on delete set null,
  donor_name  text not null default '',
  amount      bigint not null default 0,
  method      text not null default 'gopay',
  note        text not null default '',
  status      text not null default 'pending',
  donated_at  timestamptz not null default now(),
  created_at  timestamptz not null default now()
);

create index if not exists donations_campaign_idx on public.donations (campaign_id);
create index if not exists donations_donated_idx on public.donations (donated_at desc);

create table if not exists public.disbursements (
  id             uuid primary key default gen_random_uuid(),
  campaign_id    uuid references public.campaigns (id) on delete set null,
  purpose        text not null default '',
  narrative      text not null default '',
  -- JSON string: [{"url":"…","kind":"image|pdf","label":"…"}]
  proofs         text not null default '[]',
  amount         bigint not null default 0,
  beneficiaries  integer not null default 0,
  status         text not null default 'distributed',
  distributed_at text not null default '',
  created_at     timestamptz not null default now()
);

create index if not exists disbursements_campaign_idx on public.disbursements (campaign_id);
create index if not exists disbursements_date_idx on public.disbursements (distributed_at desc);

create table if not exists public.partners (
  id         uuid primary key default gen_random_uuid(),
  name       text not null default '',
  image_url  text not null default '',
  website    text not null default '',
  note       text not null default '',
  sort_order integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.testimonials (
  id         uuid primary key default gen_random_uuid(),
  name       text not null default '',
  role       text not null default '',
  quote      text not null default '',
  detail     text not null default '',
  image_url  text not null default '',
  sort_order integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- `create table if not exists` tidak menambah kolom ke tabel yang sudah ada,
-- jadi setiap kolom baru wajib di ALTER di sini supaya script lama tetap bisa
-- dijalankan ulang tanpa kehilangan data.
alter table public.testimonials add column if not exists detail text not null default '';

/* Banner hero beranda. Satu baris = satu slide. Kalau tabel ini kosong (atau
   is_active semua false), beranda kembali memakai tiga slide bawaan di
   index.html, jadi menghapus banner tidak pernah meninggalkan hero kosong.
   `link` hanya boleh alamat situs (program?slug=…) atau http(s):// — validasi
   ada di js/api.js supaya tautan javascript: tidak bisa tersimpan. */
create table if not exists public.banners (
  id         uuid primary key default gen_random_uuid(),
  badge      text not null default '',
  title      text not null default '',
  body       text not null default '',
  image_url  text not null default '',
  link       text not null default '',
  cta_label  text not null default 'Lihat program',
  sort_order integer not null default 0,
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

/* Kontak donatur: nomor WhatsApp untuk tindak lanjut. Datang dari formulir donasi
   (source = 'donasi') atau sheet Akun (source = 'akun'). Ini data pribadi: anon
   hanya boleh MENAMBAH baris, membaca daftarnya khusus akun admin, dan nomornya
   tidak pernah dipakai di halaman mana pun. */
create table if not exists public.donor_contacts (
  id             uuid primary key default gen_random_uuid(),
  whatsapp       text not null,
  name           text not null default '',
  email          text not null default '',
  source         text not null default 'donasi',
  campaign_title text not null default '',
  amount         bigint not null default 0,
  note           text not null default '',
  followed_at    timestamptz,
  created_at     timestamptz not null default now()
);

create index if not exists donor_contacts_created
  on public.donor_contacts (created_at desc);

-- Penghubung akun Supabase Auth ↔ hak kelola. Bukan tempat menyimpan password.
create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  name       text not null default '',
  email      text not null default '',
  created_at timestamptz not null default now()
);

-- ============================================================
-- 2. HAK AKSES PER PERAN, LALU SIAPA YANG BOLEH MENGUBAH DATA
-- ============================================================

-- Tanpa GRANT ini, PostgREST menolak bahkan sebelum RLS dinilai (error 42501).
-- RLS di bawah tetap yang menentukan baris mana yang terlihat, jadi memberi
-- select ke anon tidak membuat data draft atau donasi belum terverifikasi bocor.
grant usage on schema public to anon, authenticated;

grant select on public.campaigns, public.donations, public.disbursements,
  public.partners, public.testimonials, public.banners to anon, authenticated;

-- Dashboard menyimpan data dengan peran authenticated. Tanpa grant ini, simpan program
-- gagal walau policy campaigns_write sudah mengizinkan admin (42501 lagi).
grant insert, update, delete on public.campaigns, public.donations, public.disbursements,
  public.partners, public.testimonials, public.banners to authenticated;

-- Kontak donatur: pengunjung (anon) boleh menambahkan nomornya sendiri, tidak
-- pernah membacanya. Daftar lengkap hanya untuk akun admin lewat panel CRM.
grant insert on public.donor_contacts to anon, authenticated;
grant select, update, delete on public.donor_contacts to authenticated;

-- Tabel admins sengaja tidak bisa dibaca anon sama sekali; halaman login memakai
-- fungsi admin_exists() di bawah. Admin hanya butuh select + update atas barisnya.
grant select, update on public.admins to authenticated;

-- security definer + search_path tetap: tanpa ini policy admins akan membaca
-- dirinya sendiri lewat RLS dan PostgreSQL menolak query karena rekursi.
create or replace function public.is_admin()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.admins a where a.user_id = auth.uid());
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- Dipakai halaman login: cukup tahu sudah ada admin atau belum, tanpa membocorkan email.
create or replace function public.admin_exists()
returns boolean
language sql stable security definer
set search_path = public
as $$
  select exists (select 1 from public.admins);
$$;

revoke all on function public.admin_exists() from public;
grant execute on function public.admin_exists() to anon, authenticated;

-- Admin pertama dibuat lewat fungsi ini, bukan lewat insert biasa. Insert langsung akan
-- memberi hak admin kepada siapa pun yang bisa mendaftar akun Supabase.
create or replace function public.bootstrap_admin(new_user_id uuid, new_name text, new_email text)
returns void
language plpgsql security definer
set search_path = public
as $$
begin
  if exists (select 1 from public.admins) then
    raise exception 'already_initialized';
  end if;
  if new_user_id is null or new_user_id <> auth.uid() then
    raise exception 'unauthorized';
  end if;
  insert into public.admins (user_id, name, email)
  values (new_user_id, left(coalesce(new_name, ''), 80), lower(left(coalesce(new_email, ''), 160)))
  on conflict (user_id) do nothing;
end;
$$;

revoke all on function public.bootstrap_admin(uuid, text, text) from public;
grant execute on function public.bootstrap_admin(uuid, text, text) to authenticated;

alter table public.campaigns     enable row level security;
alter table public.donations     enable row level security;
alter table public.disbursements enable row level security;
alter table public.partners      enable row level security;
alter table public.testimonials  enable row level security;
alter table public.banners       enable row level security;
alter table public.donor_contacts enable row level security;
alter table public.admins        enable row level security;

drop policy if exists campaigns_read on public.campaigns;
create policy campaigns_read on public.campaigns
  for select using (status = 'published' or public.is_admin());

drop policy if exists campaigns_write on public.campaigns;
create policy campaigns_write on public.campaigns
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists donations_read on public.donations;
create policy donations_read on public.donations
  for select using (status = 'verified' or public.is_admin());

drop policy if exists donations_write on public.donations;
create policy donations_write on public.donations
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists disbursements_read on public.disbursements;
create policy disbursements_read on public.disbursements
  for select using (status = 'distributed' or public.is_admin());

drop policy if exists disbursements_write on public.disbursements;
create policy disbursements_write on public.disbursements
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists partners_read on public.partners;
create policy partners_read on public.partners
  for select using (is_active or public.is_admin());

drop policy if exists partners_write on public.partners;
create policy partners_write on public.partners
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists testimonials_read on public.testimonials;
create policy testimonials_read on public.testimonials
  for select using (is_active or public.is_admin());

drop policy if exists testimonials_write on public.testimonials;
create policy testimonials_write on public.testimonials
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists banners_read on public.banners;
create policy banners_read on public.banners
  for select using (is_active or public.is_admin());

drop policy if exists banners_write on public.banners;
create policy banners_write on public.banners
  for all using (public.is_admin()) with check (public.is_admin());

/* Kontak donatur: pengisi formulir boleh menambah barisnya sendiri, tapi bentuknya
   dipaksa sama persis dengan hasil js/api.js — nomor sudah dipernormalisasi ke 62…,
   nominal masuk akal, dan program yang disebut harus benar-benar ada dan sudah
   terbit. Tanpa ini, kunci publik saja sudah cukup untuk menimbun tabel dengan baris
   karangan. Membaca, menandai sudah dihubungi, dan menghapus khusus akun admin. */
drop policy if exists donor_contacts_add on public.donor_contacts;
create policy donor_contacts_add on public.donor_contacts
  for insert to anon, authenticated
  with check (
    source in ('donasi', 'akun')
    and whatsapp ~ '^62[0-9]{8,15}$'
    and char_length(name) <= 80
    and char_length(email) <= 160
    and char_length(note) <= 300
    and (
      (source = 'akun' and amount = 0 and campaign_title = '')
      or (
        amount between 1000 and 100000000
        and char_length(campaign_title) between 3 and 200
        and exists (
          select 1 from public.campaigns c
          where c.title = campaign_title and c.status = 'published'
        )
      )
    )
  );

drop policy if exists donor_contacts_read on public.donor_contacts;
create policy donor_contacts_read on public.donor_contacts
  for select to authenticated using (public.is_admin());

drop policy if exists donor_contacts_write on public.donor_contacts;
create policy donor_contacts_write on public.donor_contacts
  for update to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists donor_contacts_remove on public.donor_contacts;
create policy donor_contacts_remove on public.donor_contacts
  for delete to authenticated using (public.is_admin());

/* Atap banjir. Kebijakan di atas menjaga BENTUK baris, tapi tidak menjaga LAJU:
   kunci publik tetap bisa dipakai mengirim ribuan baris dalam semenit. Pemicu ini
   menolak laju di atas 20 baris per menit dari jalur mana pun selain akun admin
   (20 per menit = 1.200 per jam, jauh di atas kebutuhan formulir donasi situs ini).
   security definer diperlukan supaya penghitungan barisnya tidak ikut disaring RLS. */
create or replace function public.donor_contacts_burst()
returns trigger
language plpgsql security definer
set search_path = public
as $$
begin
  if public.is_admin() then
    return new;
  end if;
  if (select count(*) from public.donor_contacts
      where created_at > now() - interval '1 minute') >= 20 then
    raise exception 'too_many_contacts' using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke all on function public.donor_contacts_burst() from public;

drop trigger if exists donor_contacts_burst on public.donor_contacts;
create trigger donor_contacts_burst
  before insert on public.donor_contacts
  for each row execute function public.donor_contacts_burst();

-- Admin hanya boleh melihat daftar admin; promosi dilakukan lewat SQL manual.
drop policy if exists admins_read on public.admins;
create policy admins_read on public.admins
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists admins_write on public.admins;
create policy admins_write on public.admins
  for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ============================================================
-- 3. WADAH GAMBAR (Storage)
-- ============================================================

insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

drop policy if exists media_public_read on storage.objects;
create policy media_public_read on storage.objects
  for select using (bucket_id = 'media');

drop policy if exists media_admin_write on storage.objects;
create policy media_admin_write on storage.objects
  for all to authenticated
  using (bucket_id = 'media' and public.is_admin())
  with check (bucket_id = 'media' and public.is_admin());

-- ============================================================
-- 4. PEMBAYARAN MIDTRANS  (jalur otomatis, tetap perlu konfirmasi admin)
--    Bagian ini aman dijalankan ulang (idempotent) seperti sisa file ini.
-- ============================================================

-- Baris 'payments' dibuat oleh api/midtrans/charge.js memakai service_role
-- (menembus RLS). Anon tidak diberi hak baca sama sekali: status pembayaran
-- hanya boleh dilihat lewat dashboard admin.
create table if not exists public.payments (
  id             uuid primary key default gen_random_uuid(),
  order_id       text not null unique,
  campaign_id    uuid references public.campaigns (id) on delete set null,
  campaign_title text not null default '',
  donor_name     text not null default '',
  note           text not null default '',
  amount         bigint not null default 0,
  txn_status     text not null default 'created',
  payment_type   text not null default '',
  gross_amount   bigint not null default 0,
  fraud_status   text not null default '',
  paid_at        timestamptz,
  raw_status_at  timestamptz,
  donation_id    uuid,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create index if not exists payments_created_idx on public.payments (created_at desc);
create index if not exists payments_status_idx  on public.payments (txn_status, created_at desc);

-- Satu pembayaran Midtrans hanya boleh menjadi satu baris donasi,
-- walaupun notifikasi Midtrans diulang berkali-kali.
alter table public.donations add column if not exists order_id text;
create unique index if not exists donations_order_key_idx
  on public.donations (order_id)
  where order_id is not null and order_id <> '';

-- Admin boleh melihat, menandai, dan menghapus baris sampah. Tidak pernah insert:
-- donasi tetap dibuat lewat tab Donasi biasa saat admin menyetujui pembayaran.
grant select, update, delete on public.payments to authenticated;

alter table public.payments enable row level security;

drop policy if exists payments_admin on public.payments;
create policy payments_admin on public.payments
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
