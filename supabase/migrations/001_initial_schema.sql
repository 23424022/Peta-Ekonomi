-- ============================================================================
-- MIGRASI 001: SKEMA AWAL DATABASE PLATFORM PETA USAHA NU SIDOARJO
-- Deskripsi : Enum, 13 tabel inti (termasuk isolasi NIB privat), indeks
--             geografis/FK/parsial, fungsi helper schema private, trigger
--             bisnis (batas 3 foto, moderasi ulang, anti-spam chat, auto-role),
--             kebijakan Row Level Security (RLS) ketat, Storage, dan Realtime.
-- ============================================================================

-- 1. EKSTENSI & SCHEMA KHUSUS
create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

create schema if not exists private;

-- Pastikan schema private hanya dipakai oleh fungsi internal & RLS
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- 2. TIPE ENUM BAKU
do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role' and typnamespace = 'public'::regnamespace) then
    create type public.user_role as enum ('USER', 'PEMILIK_USAHA', 'ADMIN');
  end if;

  if not exists (select 1 from pg_type where typname = 'business_status' and typnamespace = 'public'::regnamespace) then
    create type public.business_status as enum ('PENDING', 'APPROVED', 'REVISION', 'REJECTED', 'INACTIVE');
  end if;

  if not exists (select 1 from pg_type where typname = 'nu_affiliation' and typnamespace = 'public'::regnamespace) then
    create type public.nu_affiliation as enum ('WARGA_NU', 'SIMPATISAN_NU', 'MITRA_NON_NU');
  end if;

  if not exists (select 1 from pg_type where typname = 'village_type' and typnamespace = 'public'::regnamespace) then
    create type public.village_type as enum ('DESA', 'KELURAHAN');
  end if;
end $$;

-- 3. TABEL INTI (13 TABEL)

-- 3.1 Profil Pengguna (sinkron dengan auth.users)
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade on update cascade,
  email text not null unique,
  full_name text not null,
  whatsapp_number text,
  role public.user_role not null default 'USER',
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint users_full_name_not_empty check (char_length(trim(full_name)) >= 2),
  constraint users_whatsapp_format_check check (
    whatsapp_number is null
    or whatsapp_number ~ '^(\+62|62|0)8[1-9][0-9]{6,11}$'
  )
);

-- 3.2 Master 18 Kecamatan Kabupaten Sidoarjo
create table if not exists public.districts (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null unique,
  center_lat numeric(10,7) not null,
  center_lng numeric(10,7) not null,
  created_at timestamptz not null default now(),
  constraint districts_coords_sidoarjo_check check (
    center_lat between -7.7000000 and -7.2000000
    and center_lng between 112.3500000 and 112.9500000
  )
);

-- 3.3 Master Desa/Kelurahan di Kabupaten Sidoarjo
create table if not exists public.villages (
  id uuid primary key default gen_random_uuid(),
  district_id uuid not null references public.districts(id) on delete restrict on update cascade,
  name text not null,
  type public.village_type not null default 'DESA',
  created_at timestamptz not null default now(),
  constraint villages_district_name_unique unique (district_id, name)
);

-- 3.4 Master Kategori Usaha
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  slug text not null unique,
  icon_name text not null default 'store',
  marker_color text not null default '#1F6E55',
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint categories_marker_color_hex_check check (marker_color ~ '^#[0-9A-Fa-f]{6}$')
);

-- 3.5 Data Inti Usaha (Hanya atribut publik & status verifikasi; bebas NIB)
create table if not exists public.businesses (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users(id) on delete restrict on update cascade,
  category_id uuid not null references public.categories(id) on delete restrict on update cascade,
  district_id uuid not null references public.districts(id) on delete restrict on update cascade,
  village_id uuid not null references public.villages(id) on delete restrict on update cascade,
  name text not null,
  owner_name text not null,
  address_street text not null,
  regency text not null default 'Kabupaten Sidoarjo',
  latitude numeric(10,7) not null,
  longitude numeric(10,7) not null,
  whatsapp_number text not null,
  description text not null,
  nu_affiliation public.nu_affiliation not null,
  operational_hours text,
  price_range text,
  social_media_links jsonb not null default '{}'::jsonb,
  google_maps_url text,
  served_events text[] not null default '{}',
  status public.business_status not null default 'PENDING',
  latest_review_note text,
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint businesses_name_length_check check (char_length(trim(name)) between 2 and 120),
  constraint businesses_owner_name_check check (char_length(trim(owner_name)) between 2 and 100),
  constraint businesses_address_check check (char_length(trim(address_street)) between 5 and 250),
  constraint businesses_coords_sidoarjo_check check (
    latitude between -7.7000000 and -7.2000000
    and longitude between 112.3500000 and 112.9500000
  ),
  constraint businesses_whatsapp_format_check check (
    whatsapp_number ~ '^(\+62|62|0)8[1-9][0-9]{6,11}$'
  ),
  constraint businesses_description_length_check check (
    char_length(trim(description)) between 1 and 300
  ),
  constraint businesses_served_events_check check (
    served_events <@ array['Wisuda', 'Pengajian', 'Haul', 'Hajatan']::text[]
  ),
  constraint businesses_social_links_object_check check (
    jsonb_typeof(social_media_links) = 'object'
  )
);

-- 3.6 Dokumen Privat NIB Usaha (1:1 dengan businesses, 100% terisolasi dari publik)
create table if not exists public.business_private_docs (
  business_id uuid primary key references public.businesses(id) on delete cascade on update cascade,
  nib_number text,
  nib_document_path text,
  uploaded_by uuid references public.users(id) on delete set null on update cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint business_private_docs_nib_number_check check (
    nib_number is null or char_length(trim(nib_number)) between 10 and 30
  )
);

-- 3.7 Foto Usaha (1 s.d. 3 foto per usaha)
create table if not exists public.business_photos (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade on update cascade,
  storage_path text not null,
  public_url text not null,
  sort_order smallint not null default 1,
  file_size_bytes integer not null,
  mime_type text not null,
  created_at timestamptz not null default now(),
  constraint business_photos_sort_order_check check (sort_order between 1 and 3),
  constraint business_photos_size_check check (file_size_bytes > 0 and file_size_bytes <= 2097152),
  constraint business_photos_mime_check check (mime_type in ('image/jpeg', 'image/png', 'image/webp')),
  constraint business_photos_business_path_unique unique (business_id, storage_path)
);

-- 3.8 Percakapan Internal (terikat business_id dan buyer_id)
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade on update cascade,
  buyer_id uuid not null references public.users(id) on delete cascade on update cascade,
  last_message_at timestamptz not null default now(),
  last_email_notified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint conversations_business_buyer_unique unique (business_id, buyer_id)
);

-- 3.9 Pesan Chat Real-Time
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade on update cascade,
  sender_id uuid not null references public.users(id) on delete cascade on update cascade,
  content text not null,
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  constraint messages_content_length_check check (char_length(trim(content)) between 1 and 500)
);

-- 3.10 Riwayat Audit Verifikasi & Moderasi Ulang (Append-Only)
create table if not exists public.verification_logs (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade on update cascade,
  actor_id uuid references public.users(id) on delete set null on update cascade,
  old_status public.business_status,
  new_status public.business_status not null,
  note text,
  created_at timestamptz not null default now(),
  constraint verification_logs_note_required_check check (
    new_status not in ('REVISION', 'REJECTED')
    or char_length(trim(coalesce(note, ''))) > 0
  )
);

-- 3.11 Notifikasi In-App
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade on update cascade,
  type text not null,
  title text not null,
  body text not null,
  link_url text,
  metadata jsonb not null default '{}'::jsonb,
  is_read boolean not null default false,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

-- 3.12 Langganan Web Push (PWA & TWA)
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade on update cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3.13 Log Aktivitas Penting Sistem (Append-Only)
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.users(id) on delete set null on update cascade,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- 4. INDEKS PERFORMA (FK, PARSIAL, KOMPOSIT, & PENCARIAN TEKS)

-- Indeks Foreign Key (wajib untuk JOIN & ON DELETE CASCADE/RESTRICT)
create index if not exists idx_villages_district_id on public.villages (district_id);
create index if not exists idx_businesses_owner_id on public.businesses (owner_id);
create index if not exists idx_businesses_category_id on public.businesses (category_id);
create index if not exists idx_businesses_district_id on public.businesses (district_id);
create index if not exists idx_businesses_village_id on public.businesses (village_id);
create index if not exists idx_business_private_docs_uploaded_by on public.business_private_docs (uploaded_by);
create index if not exists idx_business_photos_business_sort on public.business_photos (business_id, sort_order);
create index if not exists idx_conversations_business_last_msg on public.conversations (business_id, last_message_at desc);
create index if not exists idx_conversations_buyer_last_msg on public.conversations (buyer_id, last_message_at desc);
create index if not exists idx_messages_conv_created on public.messages (conversation_id, created_at asc);
create index if not exists idx_messages_conv_sender_created on public.messages (conversation_id, sender_id, created_at desc);
create index if not exists idx_messages_sender_id on public.messages (sender_id);
create index if not exists idx_verification_logs_business_created on public.verification_logs (business_id, created_at desc);
create index if not exists idx_verification_logs_actor_id on public.verification_logs (actor_id);
create index if not exists idx_notifications_user_created on public.notifications (user_id, created_at desc);
create index if not exists idx_push_subscriptions_user_id on public.push_subscriptions (user_id);
create index if not exists idx_activity_logs_created on public.activity_logs (created_at desc);
create index if not exists idx_activity_logs_actor_id on public.activity_logs (actor_id);

-- Indeks Parsial & Komposit untuk Peta Publik, Antrean Admin, & Notifikasi
create index if not exists idx_businesses_approved_coords
  on public.businesses (latitude, longitude)
  where status = 'APPROVED';

create index if not exists idx_businesses_approved_filters
  on public.businesses (district_id, village_id, category_id)
  where status = 'APPROVED';

create index if not exists idx_businesses_approved_name_trgm
  on public.businesses using gin (name gin_trgm_ops)
  where status = 'APPROVED';

create index if not exists idx_businesses_pending_created
  on public.businesses (created_at desc)
  where status = 'PENDING';

create index if not exists idx_businesses_status_created
  on public.businesses (status, created_at desc);

create index if not exists idx_notifications_user_unread
  on public.notifications (user_id, created_at desc)
  where is_read = false;

create index if not exists idx_messages_unread_conv
  on public.messages (conversation_id, sender_id)
  where is_read = false;

-- 5. FUNGSI HELPER KEAMANAN DI SCHEMA PRIVATE

create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.users
    where id = (select auth.uid())
      and role = 'ADMIN'
      and is_active = true
  );
$$;

create or replace function private.is_business_owner(p_business_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.businesses
    where id = p_business_id
      and owner_id = (select auth.uid())
  );
$$;

create or replace function private.is_conversation_participant(p_conversation_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.conversations c
    join public.businesses b on b.id = c.business_id
    where c.id = p_conversation_id
      and (
        c.buyer_id = (select auth.uid())
        or b.owner_id = (select auth.uid())
      )
  );
$$;

revoke all on function private.is_admin() from public, anon;
revoke all on function private.is_business_owner(uuid) from public, anon;
revoke all on function private.is_conversation_participant(uuid) from public, anon;

grant execute on function private.is_admin() to authenticated;
grant execute on function private.is_business_owner(uuid) to authenticated;
grant execute on function private.is_conversation_participant(uuid) to authenticated;

-- 6. FUNGSI TRIGGER & ATURAN BISNIS

-- 6.1 Pembaruan otomatis kolom updated_at
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- 6.2 Sinkronisasi user baru dari auth.users ke public.users (role default USER)
create or replace function private.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_full_name text;
  v_avatar_url text;
  v_whatsapp text;
begin
  v_full_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(new.email, 'Warga NU'), '@', 1)
  );
  v_avatar_url := nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), '');
  v_whatsapp := nullif(trim(new.raw_user_meta_data ->> 'whatsapp_number'), '');

  insert into public.users (id, email, full_name, whatsapp_number, role, avatar_url)
  values (
    new.id,
    coalesce(new.email, new.id::text || '@pengguna.local'),
    v_full_name,
    case
      when v_whatsapp is not null and v_whatsapp ~ '^(\+62|62|0)8[1-9][0-9]{6,11}$' then v_whatsapp
      else null
    end,
    'USER',
    v_avatar_url
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(nullif(public.users.full_name, ''), excluded.full_name),
        avatar_url = coalesce(public.users.avatar_url, excluded.avatar_url),
        updated_at = now();

  return new;
end;
$$;

-- 6.3 Anti-privilege escalation pada kolom role & is_active tabel public.users
create or replace function private.protect_user_role_and_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.role() = 'service_role' or private.is_admin() then
    return new;
  end if;

  if new.role is distinct from old.role then
    if current_setting('app.allow_role_upgrade', true) = 'true'
       and old.role = 'USER'
       and new.role = 'PEMILIK_USAHA' then
      return new;
    end if;
    raise exception 'Perubahan peran akun tidak diizinkan secara langsung.' using errcode = '42501';
  end if;

  if new.is_active is distinct from old.is_active then
    raise exception 'Status aktif akun hanya dapat diubah oleh Admin.' using errcode = '42501';
  end if;

  return new;
end;
$$;

-- 6.4 Aturan pengajuan usaha baru (WA wajib, batas maks 10 usaha/akun, validasi desa-kecamatan)
create or replace function private.enforce_business_insert_rules()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_wa text;
  v_user_active boolean;
  v_business_count integer;
  v_is_admin boolean;
begin
  v_is_admin := private.is_admin();

  -- Validasi kecocokan desa dengan kecamatan terpilih
  if not exists (
    select 1 from public.villages
    where id = new.village_id and district_id = new.district_id
  ) then
    raise exception 'Desa atau kelurahan yang dipilih tidak termasuk dalam kecamatan tersebut.' using errcode = '23514';
  end if;

  if not v_is_admin and auth.role() <> 'service_role' then
    if new.owner_id is distinct from (select auth.uid()) then
      raise exception 'Anda tidak dapat mendaftarkan usaha atas nama pengguna lain.' using errcode = '42501';
    end if;

    select whatsapp_number, is_active
    into v_user_wa, v_user_active
    from public.users
    where id = new.owner_id;

    if coalesce(v_user_active, false) = false then
      raise exception 'Akun Anda sedang dinonaktifkan.' using errcode = '42501';
    end if;

    if v_user_wa is null or trim(v_user_wa) = '' then
      raise exception 'Harap lengkapi nomor WhatsApp pada profil Anda sebelum mendaftarkan usaha.' using errcode = '23514';
    end if;

    select count(*) into v_business_count
    from public.businesses
    where owner_id = new.owner_id;

    if v_business_count >= 10 then
      raise exception 'Batas maksimal pengajuan usaha per akun (10 usaha) telah tercapai.' using errcode = '23514';
    end if;

    -- Pengajuan oleh pemilik baru selalu masuk status PENDING
    new.status := 'PENDING';
    new.verified_at := null;
    new.latest_review_note := null;
  end if;

  return new;
end;
$$;

-- 6.5 Auto-upgrade USER -> PEMILIK_USAHA & catat log awal saat pengajuan usaha masuk
create or replace function private.handle_business_after_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform set_config('app.allow_role_upgrade', 'true', true);

  update public.users
  set role = 'PEMILIK_USAHA',
      updated_at = now()
  where id = new.owner_id
    and role = 'USER';

  perform set_config('app.allow_role_upgrade', 'false', true);

  insert into public.verification_logs (business_id, actor_id, old_status, new_status, note)
  values (
    new.id,
    coalesce((select auth.uid()), new.owner_id),
    null,
    new.status,
    'Pengajuan usaha baru dikirim oleh pemilik.'
  );

  return new;
end;
$$;

-- 6.6 Aturan pembaruan usaha & moderasi ulang otomatis untuk data krusial
create or replace function private.handle_business_before_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_is_admin boolean;
  v_crucial_changed boolean;
begin
  v_is_admin := private.is_admin();

  if not exists (
    select 1 from public.villages
    where id = new.village_id and district_id = new.district_id
  ) then
    raise exception 'Desa atau kelurahan yang dipilih tidak termasuk dalam kecamatan tersebut.' using errcode = '23514';
  end if;

  if v_is_admin or auth.role() = 'service_role' then
    if new.status = 'APPROVED' and old.status is distinct from 'APPROVED' then
      new.verified_at := now();
    end if;
    return new;
  end if;

  -- Pemilik tidak boleh mengambil alih kepemilikan
  if new.owner_id is distinct from old.owner_id then
    raise exception 'Kepemilikan usaha tidak dapat dipindahkan oleh pemilik.' using errcode = '42501';
  end if;

  -- Pemilik hanya boleh mengaktifkan/mengajukan ulang ke PENDING atau menonaktifkan ke INACTIVE
  if new.status is distinct from old.status then
    if current_setting('app.allow_photo_reverification', true) = 'true'
       and old.status = 'APPROVED'
       and new.status = 'PENDING' then
      null;
    elsif not (
      (old.status in ('REVISION', 'INACTIVE') and new.status = 'PENDING')
      or (old.status = 'APPROVED' and new.status = 'INACTIVE')
    ) then
      raise exception 'Pemilik usaha tidak memiliki izin mengubah status verifikasi secara langsung.' using errcode = '42501';
    end if;
  end if;

  -- Deteksi perubahan data krusial pada usaha APPROVED
  v_crucial_changed := (
    new.name is distinct from old.name
    or new.category_id is distinct from old.category_id
    or new.address_street is distinct from old.address_street
    or new.district_id is distinct from old.district_id
    or new.village_id is distinct from old.village_id
    or new.latitude is distinct from old.latitude
    or new.longitude is distinct from old.longitude
    or new.description is distinct from old.description
    or new.whatsapp_number is distinct from old.whatsapp_number
  );

  if old.status = 'APPROVED' and new.status = 'APPROVED' and v_crucial_changed then
    new.status := 'PENDING';
    new.verified_at := null;
    new.latest_review_note := 'Menunggu moderasi ulang otomatis karena perubahan data krusial oleh pemilik.';
  elsif old.status = 'REVISION' and new.status = 'REVISION' then
    -- Jika pemilik memperbarui data saat status REVISION dan mengirim ulang lewat API/form,
    -- status dapat dinaikkan ke PENDING secara eksplisit oleh aplikasi.
    null;
  end if;

  return new;
end;
$$;

-- 6.7 Catat verification_logs otomatis saat status berubah oleh mekanisme pemilik/moderasi ulang
create or replace function private.handle_business_after_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status
     and not private.is_admin()
     and auth.role() <> 'service_role' then
    insert into public.verification_logs (business_id, actor_id, old_status, new_status, note)
    values (
      new.id,
      (select auth.uid()),
      old.status,
      new.status,
      case
        when old.status = 'APPROVED' and new.status = 'PENDING' then
          'Moderasi ulang otomatis akibat perubahan data krusial oleh pemilik.'
        when old.status = 'REVISION' and new.status = 'PENDING' then
          'Pemilik mengirimkan ulang perbaikan usaha untuk diperiksa.'
        when old.status = 'INACTIVE' and new.status = 'PENDING' then
          'Pemilik mengajukan aktivasi ulang usaha.'
        when new.status = 'INACTIVE' then
          'Usaha dinonaktifkan sementara oleh pemilik.'
        else 'Perubahan status oleh pemilik.'
      end
    );
  end if;
  return new;
end;
$$;

-- 6.8 Pembatasan maksimal 3 foto per usaha (aman terhadap kondisi race condition)
create or replace function private.enforce_max_three_photos()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_photo_count integer;
begin
  -- Kunci baris usaha agar dua unggahan paralel tidak lolos batas 3 foto
  perform 1 from public.businesses where id = new.business_id for update;

  select count(*) into v_photo_count
  from public.business_photos
  where business_id = new.business_id;

  if v_photo_count >= 3 then
    raise exception 'Maksimal hanya diperbolehkan 3 foto untuk setiap usaha.' using errcode = '23514';
  end if;

  return new;
end;
$$;

-- 6.9 Moderasi ulang otomatis saat foto diubah & larangan menghapus foto terakhir usaha aktif
create or replace function private.handle_photo_change_reverification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_business_id uuid;
  v_old_status public.business_status;
  v_remaining integer;
begin
  v_business_id := coalesce(new.business_id, old.business_id);

  select status into v_old_status
  from public.businesses
  where id = v_business_id;

  -- Jika parent tidak ada (karena ON DELETE CASCADE pada businesses), hentikan trigger
  if not found then
    return coalesce(new, old);
  end if;

  if tg_op = 'DELETE' then
    select count(*) into v_remaining
    from public.business_photos
    where business_id = v_business_id;

    if v_remaining = 0 and v_old_status in ('PENDING', 'APPROVED') and auth.role() <> 'service_role' then
      raise exception 'Usaha wajib memiliki minimal 1 foto. Unggah foto pengganti terlebih dahulu sebelum menghapus foto terakhir.' using errcode = '23514';
    end if;
  end if;

  -- Perubahan foto oleh non-admin pada usaha APPROVED memicu moderasi ulang ke PENDING
  if v_old_status = 'APPROVED'
     and not private.is_admin()
     and auth.role() <> 'service_role' then
    perform set_config('app.allow_photo_reverification', 'true', true);

    update public.businesses
    set status = 'PENDING',
        verified_at = null,
        latest_review_note = 'Menunggu moderasi ulang otomatis karena perubahan galeri foto usaha.',
        updated_at = now()
    where id = v_business_id
      and status = 'APPROVED';

    perform set_config('app.allow_photo_reverification', 'false', true);
  end if;

  return coalesce(new, old);
end;
$$;

-- 6.10 Aturan pembuatan percakapan chat (hanya usaha APPROVED & bukan pemilik sendiri)
create or replace function private.enforce_conversation_rules()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_owner_id uuid;
  v_status public.business_status;
begin
  select owner_id, status
  into v_owner_id, v_status
  from public.businesses
  where id = new.business_id;

  if not found then
    raise exception 'Usaha tujuan percakapan tidak ditemukan.' using errcode = '23503';
  end if;

  if v_status <> 'APPROVED' then
    raise exception 'Percakapan hanya dapat dimulai untuk usaha yang telah disetujui.' using errcode = '23514';
  end if;

  if new.buyer_id = v_owner_id then
    raise exception 'Pemilik usaha tidak dapat memulai percakapan dengan usahanya sendiri.' using errcode = '23514';
  end if;

  return new;
end;
$$;

-- 6.11 Aturan pengiriman pesan chat: isolasi peserta + anti-spam maks 5 pesan/menit sebelum dibalas
create or replace function private.enforce_chat_message_rules()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_last_other_msg_at timestamptz;
  v_consecutive_recent integer;
begin
  if not private.is_conversation_participant(new.conversation_id) and auth.role() <> 'service_role' then
    raise exception 'Anda tidak memiliki akses ke percakapan ini.' using errcode = '42501';
  end if;

  if new.sender_id is distinct from (select auth.uid()) and auth.role() <> 'service_role' then
    raise exception 'Identitas pengirim pesan tidak valid.' using errcode = '42501';
  end if;

  -- Cari waktu pesan terakhir dari lawan bicara
  select max(created_at)
  into v_last_other_msg_at
  from public.messages
  where conversation_id = new.conversation_id
    and sender_id <> new.sender_id;

  -- Hitung pesan berturut-turut pengirim dalam 1 menit terakhir setelah balasan lawan bicara terakhir
  select count(*)
  into v_consecutive_recent
  from public.messages
  where conversation_id = new.conversation_id
    and sender_id = new.sender_id
    and created_at >= now() - interval '1 minute'
    and (v_last_other_msg_at is null or created_at > v_last_other_msg_at);

  if v_consecutive_recent >= 5 then
    raise exception 'Batas pengiriman pesan tercapai (maksimal 5 pesan per menit sebelum dibalas).' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

-- 6.12 Pembaruan timestamp pesan terakhir pada percakapan
create or replace function private.update_conversation_last_message()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.conversations
  set last_message_at = new.created_at,
      updated_at = now()
  where id = new.conversation_id;

  return new;
end;
$$;

-- 7. PASANG TRIGGER KE TABEL TERKAIT

-- Trigger updated_at
drop trigger if exists trg_users_set_updated_at on public.users;
create trigger trg_users_set_updated_at
  before update on public.users
  for each row execute function private.set_updated_at();

drop trigger if exists trg_categories_set_updated_at on public.categories;
create trigger trg_categories_set_updated_at
  before update on public.categories
  for each row execute function private.set_updated_at();

drop trigger if exists trg_businesses_set_updated_at on public.businesses;
create trigger trg_businesses_set_updated_at
  before update on public.businesses
  for each row execute function private.set_updated_at();

drop trigger if exists trg_business_private_docs_set_updated_at on public.business_private_docs;
create trigger trg_business_private_docs_set_updated_at
  before update on public.business_private_docs
  for each row execute function private.set_updated_at();

drop trigger if exists trg_conversations_set_updated_at on public.conversations;
create trigger trg_conversations_set_updated_at
  before update on public.conversations
  for each row execute function private.set_updated_at();

drop trigger if exists trg_push_subscriptions_set_updated_at on public.push_subscriptions;
create trigger trg_push_subscriptions_set_updated_at
  before update on public.push_subscriptions
  for each row execute function private.set_updated_at();

-- Trigger sinkronisasi auth.users
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_auth_user();

-- Trigger proteksi role user
drop trigger if exists trg_users_protect_role on public.users;
create trigger trg_users_protect_role
  before update on public.users
  for each row execute function private.protect_user_role_and_status();

-- Trigger logika bisnis usaha
drop trigger if exists trg_businesses_before_insert on public.businesses;
create trigger trg_businesses_before_insert
  before insert on public.businesses
  for each row execute function private.enforce_business_insert_rules();

drop trigger if exists trg_businesses_after_insert on public.businesses;
create trigger trg_businesses_after_insert
  after insert on public.businesses
  for each row execute function private.handle_business_after_insert();

drop trigger if exists trg_businesses_before_update on public.businesses;
create trigger trg_businesses_before_update
  before update on public.businesses
  for each row execute function private.handle_business_before_update();

drop trigger if exists trg_businesses_after_update on public.businesses;
create trigger trg_businesses_after_update
  after update on public.businesses
  for each row execute function private.handle_business_after_update();

-- Trigger batas 3 foto & moderasi ulang foto
drop trigger if exists trg_business_photos_max_three on public.business_photos;
create trigger trg_business_photos_max_three
  before insert on public.business_photos
  for each row execute function private.enforce_max_three_photos();

drop trigger if exists trg_business_photos_reverification on public.business_photos;
create trigger trg_business_photos_reverification
  after insert or update or delete on public.business_photos
  for each row execute function private.handle_photo_change_reverification();

-- Trigger chat & rate limiting
drop trigger if exists trg_conversations_before_insert on public.conversations;
create trigger trg_conversations_before_insert
  before insert on public.conversations
  for each row execute function private.enforce_conversation_rules();

drop trigger if exists trg_messages_before_insert on public.messages;
create trigger trg_messages_before_insert
  before insert on public.messages
  for each row execute function private.enforce_chat_message_rules();

drop trigger if exists trg_messages_after_insert on public.messages;
create trigger trg_messages_after_insert
  after insert on public.messages
  for each row execute function private.update_conversation_last_message();

-- 8. ROW LEVEL SECURITY (RLS) KETAT DI SELURUH 13 TABEL

alter table public.users enable row level security;
alter table public.districts enable row level security;
alter table public.villages enable row level security;
alter table public.categories enable row level security;
alter table public.businesses enable row level security;
alter table public.business_private_docs enable row level security;
alter table public.business_photos enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.verification_logs enable row level security;
alter table public.notifications enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.activity_logs enable row level security;

-- 8.1 Kebijakan public.users
drop policy if exists "users_select_own_or_admin" on public.users;
create policy "users_select_own_or_admin"
  on public.users for select
  to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()));

drop policy if exists "users_update_own_or_admin" on public.users;
create policy "users_update_own_or_admin"
  on public.users for update
  to authenticated
  using (id = (select auth.uid()) or (select private.is_admin()))
  with check (id = (select auth.uid()) or (select private.is_admin()));

-- 8.2 Kebijakan public.districts & public.villages (publik read-only)
drop policy if exists "districts_select_public" on public.districts;
create policy "districts_select_public"
  on public.districts for select
  to anon, authenticated
  using (true);

drop policy if exists "villages_select_public" on public.villages;
create policy "villages_select_public"
  on public.villages for select
  to anon, authenticated
  using (true);

-- 8.3 Kebijakan public.categories
drop policy if exists "categories_select_public_or_admin" on public.categories;
create policy "categories_select_public_or_admin"
  on public.categories for select
  to anon, authenticated
  using (is_active = true or (select private.is_admin()));

drop policy if exists "categories_insert_admin" on public.categories;
create policy "categories_insert_admin"
  on public.categories for insert
  to authenticated
  with check ((select private.is_admin()));

drop policy if exists "categories_update_admin" on public.categories;
create policy "categories_update_admin"
  on public.categories for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

drop policy if exists "categories_delete_admin" on public.categories;
create policy "categories_delete_admin"
  on public.categories for delete
  to authenticated
  using ((select private.is_admin()));

-- 8.4 Kebijakan public.businesses
drop policy if exists "businesses_select_approved_owner_or_admin" on public.businesses;
create policy "businesses_select_approved_owner_or_admin"
  on public.businesses for select
  to anon, authenticated
  using (
    status = 'APPROVED'
    or owner_id = (select auth.uid())
    or (select private.is_admin())
  );

drop policy if exists "businesses_insert_owner_or_admin" on public.businesses;
create policy "businesses_insert_owner_or_admin"
  on public.businesses for insert
  to authenticated
  with check (owner_id = (select auth.uid()) or (select private.is_admin()));

drop policy if exists "businesses_update_owner_or_admin" on public.businesses;
create policy "businesses_update_owner_or_admin"
  on public.businesses for update
  to authenticated
  using (owner_id = (select auth.uid()) or (select private.is_admin()))
  with check (owner_id = (select auth.uid()) or (select private.is_admin()));

drop policy if exists "businesses_delete_owner_or_admin" on public.businesses;
create policy "businesses_delete_owner_or_admin"
  on public.businesses for delete
  to authenticated
  using (owner_id = (select auth.uid()) or (select private.is_admin()));

-- 8.5 Kebijakan public.business_private_docs (NOL akses anonim; hanya pemilik & admin)
drop policy if exists "business_private_docs_select_owner_or_admin" on public.business_private_docs;
create policy "business_private_docs_select_owner_or_admin"
  on public.business_private_docs for select
  to authenticated
  using ((select private.is_business_owner(business_id)) or (select private.is_admin()));

drop policy if exists "business_private_docs_insert_owner_or_admin" on public.business_private_docs;
create policy "business_private_docs_insert_owner_or_admin"
  on public.business_private_docs for insert
  to authenticated
  with check ((select private.is_business_owner(business_id)) or (select private.is_admin()));

drop policy if exists "business_private_docs_update_owner_or_admin" on public.business_private_docs;
create policy "business_private_docs_update_owner_or_admin"
  on public.business_private_docs for update
  to authenticated
  using ((select private.is_business_owner(business_id)) or (select private.is_admin()))
  with check ((select private.is_business_owner(business_id)) or (select private.is_admin()));

drop policy if exists "business_private_docs_delete_owner_or_admin" on public.business_private_docs;
create policy "business_private_docs_delete_owner_or_admin"
  on public.business_private_docs for delete
  to authenticated
  using ((select private.is_business_owner(business_id)) or (select private.is_admin()));

-- 8.6 Kebijakan public.business_photos
drop policy if exists "business_photos_select_public_owner_or_admin" on public.business_photos;
create policy "business_photos_select_public_owner_or_admin"
  on public.business_photos for select
  to anon, authenticated
  using (
    exists (
      select 1 from public.businesses b
      where b.id = business_id
        and (b.status = 'APPROVED' or b.owner_id = (select auth.uid()))
    )
    or (select private.is_admin())
  );

drop policy if exists "business_photos_insert_owner_or_admin" on public.business_photos;
create policy "business_photos_insert_owner_or_admin"
  on public.business_photos for insert
  to authenticated
  with check ((select private.is_business_owner(business_id)) or (select private.is_admin()));

drop policy if exists "business_photos_update_owner_or_admin" on public.business_photos;
create policy "business_photos_update_owner_or_admin"
  on public.business_photos for update
  to authenticated
  using ((select private.is_business_owner(business_id)) or (select private.is_admin()))
  with check ((select private.is_business_owner(business_id)) or (select private.is_admin()));

drop policy if exists "business_photos_delete_owner_or_admin" on public.business_photos;
create policy "business_photos_delete_owner_or_admin"
  on public.business_photos for delete
  to authenticated
  using ((select private.is_business_owner(business_id)) or (select private.is_admin()));

-- 8.7 Kebijakan public.conversations & public.messages (isolasi penuh peserta percakapan)
drop policy if exists "conversations_select_participants" on public.conversations;
create policy "conversations_select_participants"
  on public.conversations for select
  to authenticated
  using (buyer_id = (select auth.uid()) or (select private.is_business_owner(business_id)));

drop policy if exists "conversations_insert_buyer" on public.conversations;
create policy "conversations_insert_buyer"
  on public.conversations for insert
  to authenticated
  with check (buyer_id = (select auth.uid()));

drop policy if exists "messages_select_participants" on public.messages;
create policy "messages_select_participants"
  on public.messages for select
  to authenticated
  using ((select private.is_conversation_participant(conversation_id)));

drop policy if exists "messages_insert_participants" on public.messages;
create policy "messages_insert_participants"
  on public.messages for insert
  to authenticated
  with check (
    sender_id = (select auth.uid())
    and (select private.is_conversation_participant(conversation_id))
  );

drop policy if exists "messages_update_read_receipt_recipient" on public.messages;
create policy "messages_update_read_receipt_recipient"
  on public.messages for update
  to authenticated
  using (
    sender_id <> (select auth.uid())
    and (select private.is_conversation_participant(conversation_id))
  )
  with check (
    sender_id <> (select auth.uid())
    and (select private.is_conversation_participant(conversation_id))
  );

-- 8.8 Kebijakan public.verification_logs (append-only)
drop policy if exists "verification_logs_select_owner_or_admin" on public.verification_logs;
create policy "verification_logs_select_owner_or_admin"
  on public.verification_logs for select
  to authenticated
  using ((select private.is_business_owner(business_id)) or (select private.is_admin()));

drop policy if exists "verification_logs_insert_admin" on public.verification_logs;
create policy "verification_logs_insert_admin"
  on public.verification_logs for insert
  to authenticated
  with check ((select private.is_admin()));

-- 8.9 Kebijakan public.notifications
drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own"
  on public.notifications for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own"
  on public.notifications for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- 8.10 Kebijakan public.push_subscriptions
drop policy if exists "push_subscriptions_manage_own" on public.push_subscriptions;
create policy "push_subscriptions_manage_own"
  on public.push_subscriptions for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- 8.11 Kebijakan public.activity_logs (khusus ADMIN, append-only)
drop policy if exists "activity_logs_select_admin" on public.activity_logs;
create policy "activity_logs_select_admin"
  on public.activity_logs for select
  to authenticated
  using ((select private.is_admin()));

drop policy if exists "activity_logs_insert_admin" on public.activity_logs;
create policy "activity_logs_insert_admin"
  on public.activity_logs for insert
  to authenticated
  with check ((select private.is_admin()));

-- 9. SUPABASE STORAGE BUCKETS & POLICIES

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('business-photos', 'business-photos', true, 2097152, array['image/jpeg', 'image/png', 'image/webp']),
  ('business-docs-private', 'business-docs-private', false, 5242880, array['application/pdf', 'image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Storage Policy: business-photos (Publik read, pemilik folder / admin write)
drop policy if exists "storage_business_photos_public_read" on storage.objects;
create policy "storage_business_photos_public_read"
  on storage.objects for select
  to anon, authenticated
  using (bucket_id = 'business-photos');

drop policy if exists "storage_business_photos_owner_insert" on storage.objects;
create policy "storage_business_photos_owner_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'business-photos'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select private.is_admin())
    )
  );

drop policy if exists "storage_business_photos_owner_delete" on storage.objects;
create policy "storage_business_photos_owner_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'business-photos'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select private.is_admin())
    )
  );

-- Storage Policy: business-docs-private (NOL akses publik; hanya pemilik folder & admin)
drop policy if exists "storage_business_docs_private_select" on storage.objects;
create policy "storage_business_docs_private_select"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'business-docs-private'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select private.is_admin())
    )
  );

drop policy if exists "storage_business_docs_private_insert" on storage.objects;
create policy "storage_business_docs_private_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'business-docs-private'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select private.is_admin())
    )
  );

drop policy if exists "storage_business_docs_private_delete" on storage.objects;
create policy "storage_business_docs_private_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'business-docs-private'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select private.is_admin())
    )
  );

-- 10. PUBLIKASI SUPABASE REALTIME (IDEMPOTEN)

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
    ) then
      alter publication supabase_realtime add table public.messages;
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'conversations'
    ) then
      alter publication supabase_realtime add table public.conversations;
    end if;

    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
    ) then
      alter publication supabase_realtime add table public.notifications;
    end if;
  end if;
end $$;
