-- ============================================================================
-- MIGRASI 008: INTEGRASI & SINKRONISASI SATU ARAH SITASNUDA (nusidoarjo.org)
-- Deskripsi : Migrasi 100% additive & idempoten pada tabel public.businesses:
--             1. Menambah kolom pelacakan sumber data (source, external_id,
--                last_synced_at, needs_map_pin) tanpa merusak data existing.
--             2. Menambah unique partial index pada (source, external_id)
--                khusus saat external_id IS NOT NULL agar tidak terjadi duplikat
--                saat sinkronisasi ulang.
--             3. Menambah index performa untuk filter needs_map_pin dan source.
-- CATATAN  : Seluruh data usaha yang sudah ada otomatis bernilai:
--            source = 'mandiri', external_id = NULL, needs_map_pin = false.
-- ============================================================================

-- 1. TAMBAH KOLOM INTEGRASI EKSTERNAL
alter table public.businesses
  add column if not exists source text not null default 'mandiri',
  add column if not exists external_id text,
  add column if not exists last_synced_at timestamptz,
  add column if not exists needs_map_pin boolean not null default false;

-- 2. CONSTRAINT DASAR UNTUK KOLOM SOURCE (mendukung 'mandiri', 'sitasnuda', dll.)
do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'businesses_source_check'
      and conrelid = 'public.businesses'::regclass
  ) then
    alter table public.businesses
      add constraint businesses_source_check
      check (char_length(trim(source)) between 2 and 40);
  end if;
end $$;

-- 3. UNIQUE PARTIAL INDEX (source, external_id) SAAT external_id IS NOT NULL
--    Mencegah duplikasi saat sync ulang, sementara data 'mandiri' (external_id NULL)
--    tetap bebas ditambah tanpa batas.
create unique index if not exists idx_businesses_source_external_id_unique
  on public.businesses (source, external_id)
  where external_id is not null;

-- 4. INDEKS PENDUKUNG FILTER ADMIN
create index if not exists idx_businesses_needs_map_pin
  on public.businesses (needs_map_pin)
  where needs_map_pin = true;

create index if not exists idx_businesses_source
  on public.businesses (source);
