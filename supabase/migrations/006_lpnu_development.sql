-- ============================================================================
-- MIGRASI 006: PENGEMBANGAN LANJUTAN BERDASARKAN MASUKAN LPNU SIDOARJO
-- Deskripsi : Migrasi 100% additive & idempoten:
--             1. Menambah status 'DRAFT' pada enum business_status
--             2. Menambah kolom subkategori & deskripsi pada master categories +
--                melengkapi 14 kategori utama LPNU (tanpa menghapus 11 kategori lama)
--             3. Menambah atribut klasifikasi skala (PP 7/2021), pemisahan atribut
--                pemilik/pengelola/afiliasi, kegiatan usaha, tenaga kerja,
--                legalitas publik, kebutuhan kemitraan, persetujuan UU PDP,
--                penanda data uji coba, dan tanggal konfirmasi data berkala
--             4. Membuat tabel public.business_reports + RLS ketat untuk laporan
--                usaha tutup/pindah/koreksi/duplikasi
-- CATATAN  : Jangan hapus atau merusak kolom/data lama dari Migrasi 001-005.
-- ============================================================================

-- 1. TAMBAH NILAI ENUM 'DRAFT' PADA BUSINESS_STATUS
alter type public.business_status add value if not exists 'DRAFT';

-- 2. PERKAYA TABEL CATEGORIES DENGAN SUBKATEGORI & DESKRIPSI
alter table public.categories
  add column if not exists subcategories text[] not null default '{}',
  add column if not exists description text;

-- 2.1 Perkaya 11 kategori existing dengan daftar subkategori baku (tanpa mengubah nama/slug/FK lama)
--     dan tambahkan 5 kategori pelengkap LPNU hingga total mencakup seluruh 14 sektor LPNU.
insert into public.categories (name, slug, icon_name, marker_color, sort_order, is_active, subcategories, description)
values
  (
    'Kuliner & Minuman',
    'kuliner-minuman',
    'utensils',
    '#1F6E55',
    1,
    true,
    array['Warung & Rumah Makan', 'Kafe & Kopi', 'Jajanan & Kue Tradisional', 'Produk Makanan & Minuman Kemasan', 'Minuman Herbal & Segar'],
    'Usaha makanan, minuman, warung, kafe, dan produk pangan olahan siap konsumsi.'
  ),
  (
    'Katering & Layanan Acara',
    'katering-acara',
    'chef-hat',
    '#2E7D5B',
    2,
    true,
    array['Katering Harian & Keluarga', 'Katering Pengajian & Haul', 'Nasi Kotak & Tumpeng', 'Sewa Tenda & Perlengkapan Acara', 'Dekorasi & Dokumentasi'],
    'Layanan boga acara keagamaan, wisuda, hajatan, serta perlengkapan kegiatan.'
  ),
  (
    'Busana Muslim & Konveksi',
    'busana-konveksi',
    'shirt',
    '#0F766E',
    3,
    true,
    array['Konveksi Seragam & Atribut NU', 'Busana Muslim & Sarung', 'Bordir & Sablon', 'Jahit & Permak', 'Kerajinan Kulit, Tas & Sepatu'],
    'Konveksi, bordir, busana muslim, fesyen, dan kerajinan warga Sidoarjo.'
  ),
  (
    'Toko Kelontong & Sembako',
    'kelontong-sembako',
    'shopping-basket',
    '#3B7A57',
    4,
    true,
    array['Toko Kelontong & Warung Sembako', 'Grosir & Agen Sembako', 'Minimarket & Toko Koperasi', 'Air Minum Isi Ulang & Gas LPG', 'Alat Tulis & Kebutuhan Harian'],
    'Perdagangan ritel, grosir sembako, toko harian, dan distributor barang kebutuhan pokok.'
  ),
  (
    'Jasa Percetakan & Kreatif',
    'percetakan-kreatif',
    'printer',
    '#2563EB',
    5,
    true,
    array['Percetakan Banner & Undangan', 'Desain Grafis & Kemasan', 'Foto, Video & Konten Digital', 'Pengembangan Perangkat Lunak & Web', 'Pemasaran Digital'],
    'Percetakan, ekonomi kreatif, pemasaran digital, dan jasa teknologi informasi.'
  ),
  (
    'Bengkel & Otomotif',
    'bengkel-otomotif',
    'wrench',
    '#B45309',
    6,
    true,
    array['Bengkel Motor & Servis Berkala', 'Bengkel Mobil & AC', 'Toko Suku Cadang & Ban', 'Cuci Motor & Mobil', 'Layanan Elektronik & Listrik'],
    'Perawatan kendaraan bermotor, suku cadang, serta jasa teknis dan perbaikan.'
  ),
  (
    'Pendidikan & Pelatihan',
    'pendidikan-pelatihan',
    'graduation-cap',
    '#4338CA',
    7,
    true,
    array['Madrasah & Sekolah Ma''arif', 'Pondok Pesantren & TPQ/Madin', 'Perguruan Tinggi NU', 'Kursus & Bimbingan Belajar', 'Pelatihan Vokasi & Keterampilan'],
    'Lembaga pendidikan formal/nonformal, pesantren, madrasah, dan kursus keterampilan.'
  ),
  (
    'Kesehatan & Herbal',
    'kesehatan-herbal',
    'heart-pulse',
    '#059669',
    8,
    true,
    array['Rumah Sakit & Klinik NU', 'Apotek & Toko Obat', 'Praktik Bidan / Perawat / Dokter', 'Jamu, Herbal & Thibbun Nabawi', 'Terapi & Kebugaran'],
    'Layanan kesehatan, rumah sakit, klinik, apotek, dan pengobatan herbal terpercaya.'
  ),
  (
    'Jasa Bangunan & Properti',
    'bangunan-properti',
    'hammer',
    '#7C2D12',
    9,
    true,
    array['Toko Bahan Bangunan & Material', 'Kontraktor & Jasa Tukang', 'Renovasi & Interior', 'Properti & Kos/Hunian', 'Bengkel Las & Konstruksi Baja'],
    'Konstruksi, kontraktor, toko material bangunan, las, dan pengelolaan properti.'
  ),
  (
    'Pertanian, Perikanan & Olahan',
    'pertanian-perikanan',
    'sprout',
    '#15803D',
    10,
    true,
    array['Budidaya Padi & Palawija', 'Hortikultura & Hidroponik', 'Peternakan Sapi, Kambing & Unggas', 'Saprotan, Pupuk & Pakan', 'Pasca Panen & Hasil Tani'],
    'Pertanian, perkebunan, peternakan rakyat, dan penyedia sarana produksi.'
  ),
  (
    'Lembaga, Koperasi & BMT NU',
    'lembaga-koperasi-nu',
    'landmark',
    '#1F6E55',
    11,
    true,
    array['KSPPS & BMT NU', 'Koperasi Pondok Pesantren', 'Unit Usaha MWC / Ranting NU', 'Layanan ZISWAF & Filantropi', 'Lembaga Layanan Masyarakat NU'],
    'Koperasi, BMT, lembaga keuangan mikro syariah, dan unit usaha resmi kelembagaan NU.'
  ),
  (
    'Perikanan & Kelautan',
    'perikanan-kelautan',
    'fish',
    '#0284C7',
    12,
    true,
    array['Tambak Bandeng & Udang Sidoarjo', 'Budidaya Lele, Nila & Patin', 'Pengolahan Ikan (Asap, Bandeng Presto, Kerupuk)', 'Pemasaran Hasil Perikanan', 'Pakan & Benih Perikanan'],
    'Sektor unggulan tambak bandeng/udang, budidaya air tawar, dan olahan hasil perikanan Sidoarjo.'
  ),
  (
    'Industri & Manufaktur',
    'industri-manufaktur',
    'factory',
    '#475569',
    13,
    true,
    array['Industri Makanan & Minuman Kemasan', 'Industri Rumahan / Home Industry', 'Pengolahan Barang & Kemasan', 'Manufaktur Komponen & Peralatan', 'Maklon Produksi UMKM'],
    'Industri pengolahan, pabrik skala kecil/menengah, dan produksi barang manufaktur.'
  ),
  (
    'Jasa & Profesional',
    'jasa-profesional',
    'briefcase',
    '#0D9488',
    14,
    true,
    array['Konsultan Bisnis & Pendampingan UMKM', 'Akuntansi, Pajak & Keuangan', 'Bantuan Hukum & Notaris', 'Jasa Laundry & Kebersihan', 'Layanan Perawatan & Jasa Harian'],
    'Layanan profesional, konsultan, hukum, akuntansi, laundry, dan jasa harian warga.'
  ),
  (
    'Transportasi & Logistik',
    'transportasi-logistik',
    'truck',
    '#D97706',
    15,
    true,
    array['Angkutan Barang & Sewa Pick-up/Truk', 'Ekspedisi & Kurir Lokal', 'Pergudangan & Distribusi', 'Travel, Carter & Transportasi Ziarah', 'Jasa Pindahan'],
    'Angkutan barang, ekspedisi, kurir, pergudangan, dan layanan transportasi ziarah/perjalanan.'
  ),
  (
    'Pariwisata & Hospitality',
    'pariwisata-hospitality',
    'palmtree',
    '#059669',
    16,
    true,
    array['Wisata Religi & Ziarah Wali', 'Wisata Edukasi & Kampung Tematik', 'Hotel, Penginapan & Homestay', 'Biro Perjalanan Haji & Umrah', 'Oleh-Oleh Khas Sidoarjo'],
    'Wisata religi, kampung wisata, penginapan, travel umrah, dan sentra oleh-oleh.'
  )
on conflict (slug) do update
  set subcategories = excluded.subcategories,
      description = coalesce(public.categories.description, excluded.description);

-- 3. TAMBAH KOLOM PENGEMBANGAN LPNU PADA TABEL BUSINESSES (100% ADDITIVE & COMPATIBLE)
alter table public.businesses
  add column if not exists subcategory text,
  add column if not exists established_year smallint,
  add column if not exists business_scale text,
  add column if not exists scale_basis text,
  add column if not exists institutional_affiliation text,
  add column if not exists manager_role text,
  add column if not exists institution_name text,
  add column if not exists products_summary text,
  add column if not exists production_capacity text,
  add column if not exists target_market text,
  add column if not exists employee_count_range text,
  add column if not exists legal_statuses text[] not null default '{}',
  add column if not exists partnership_needs text[] not null default '{}',
  add column if not exists partnership_note text,
  add column if not exists show_whatsapp_public boolean not null default true,
  add column if not exists show_employee_public boolean not null default true,
  add column if not exists consent_data_processing boolean not null default false,
  add column if not exists consent_public_display boolean not null default false,
  add column if not exists consent_accepted_at timestamptz,
  add column if not exists is_simulation boolean not null default false,
  add column if not exists last_data_confirmed_at timestamptz;

-- 3.1 Constraint idempoten untuk kolom baru
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'businesses_established_year_check') then
    alter table public.businesses add constraint businesses_established_year_check
      check (established_year is null or established_year between 1900 and 2100);
  end if;

  if not exists (select 1 from pg_constraint where conname = 'businesses_business_scale_check') then
    alter table public.businesses add constraint businesses_business_scale_check
      check (business_scale is null or business_scale in ('MIKRO', 'KECIL', 'MENENGAH', 'BESAR', 'STARTUP'));
  end if;

  if not exists (select 1 from pg_constraint where conname = 'businesses_institutional_affiliation_check') then
    alter table public.businesses add constraint businesses_institutional_affiliation_check
      check (
        institutional_affiliation is null
        or institutional_affiliation in (
          'WARGA_NAHDLIYIN',
          'PENGURUS_NU',
          'BADAN_OTONOM',
          'LEMBAGA_NU',
          'PESANTREN',
          'KOPERASI_BMT',
          'MITRA_NON_NU'
        )
      );
  end if;

  if not exists (select 1 from pg_constraint where conname = 'businesses_manager_role_check') then
    alter table public.businesses add constraint businesses_manager_role_check
      check (
        manager_role is null
        or manager_role in ('PEMILIK_LANGSUNG', 'PENGELOLA', 'PENGURUS_LEMBAGA')
      );
  end if;

  if not exists (select 1 from pg_constraint where conname = 'businesses_target_market_check') then
    alter table public.businesses add constraint businesses_target_market_check
      check (
        target_market is null
        or target_market in ('LOKAL_DESA', 'KABUPATEN_SIDOARJO', 'JAWA_TIMUR', 'NASIONAL', 'EKSPOR')
      );
  end if;

  if not exists (select 1 from pg_constraint where conname = 'businesses_employee_count_range_check') then
    alter table public.businesses add constraint businesses_employee_count_range_check
      check (
        employee_count_range is null
        or employee_count_range in ('1_4', '5_19', '20_99', '100_PLUS')
      );
  end if;

  if not exists (select 1 from pg_constraint where conname = 'businesses_legal_statuses_check') then
    alter table public.businesses add constraint businesses_legal_statuses_check
      check (
        legal_statuses <@ array['NIB', 'PIRT', 'HALAL', 'BPOM', 'BADAN_HUKUM', 'BELUM_ADA']::text[]
      );
  end if;

  if not exists (select 1 from pg_constraint where conname = 'businesses_partnership_needs_check') then
    alter table public.businesses add constraint businesses_partnership_needs_check
      check (
        partnership_needs <@ array[
          'BAHAN_BAKU',
          'PEMASOK',
          'DISTRIBUTOR',
          'TENAGA_KERJA',
          'PELATIHAN',
          'PEMBIAYAAN',
          'PEMASARAN_DIGITAL',
          'CALON_MITRA'
        ]::text[]
      );
  end if;
end $$;

-- 3.2 Indeks pencarian & analitik LPNU
create index if not exists idx_businesses_scale_approved
  on public.businesses (business_scale)
  where status = 'APPROVED';

create index if not exists idx_businesses_affiliation_approved
  on public.businesses (institutional_affiliation)
  where status = 'APPROVED';

create index if not exists idx_businesses_simulation
  on public.businesses (is_simulation, status);

create index if not exists idx_businesses_partnership_needs_gin
  on public.businesses using gin (partnership_needs)
  where status = 'APPROVED';

-- 4. TABEL PELAPORAN USAHA TUTUP / PINDAH / KOREKSI / DUPLIKAT
create table if not exists public.business_reports (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade on update cascade,
  reporter_id uuid not null references public.users(id) on delete cascade on update cascade,
  report_type text not null,
  description text not null,
  status text not null default 'OPEN',
  admin_note text,
  resolved_by uuid references public.users(id) on delete set null on update cascade,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint business_reports_type_check check (
    report_type in ('TUTUP', 'PINDAH', 'TIDAK_AKTIF', 'KOREKSI_DATA', 'DUPLIKAT')
  ),
  constraint business_reports_status_check check (
    status in ('OPEN', 'REVIEWED', 'RESOLVED', 'DISMISSED')
  ),
  constraint business_reports_description_length_check check (
    char_length(trim(description)) between 5 and 500
  )
);

create index if not exists idx_business_reports_business_id
  on public.business_reports (business_id, created_at desc);

create index if not exists idx_business_reports_status_created
  on public.business_reports (status, created_at desc);

create index if not exists idx_business_reports_reporter_id
  on public.business_reports (reporter_id, created_at desc);

drop trigger if exists trg_business_reports_set_updated_at on public.business_reports;
create trigger trg_business_reports_set_updated_at
  before update on public.business_reports
  for each row execute function private.set_updated_at();

alter table public.business_reports enable row level security;

drop policy if exists "business_reports_insert_authenticated" on public.business_reports;
create policy "business_reports_insert_authenticated"
  on public.business_reports for insert
  to authenticated
  with check (reporter_id = (select auth.uid()));

drop policy if exists "business_reports_select_own_or_admin" on public.business_reports;
create policy "business_reports_select_own_or_admin"
  on public.business_reports for select
  to authenticated
  using (reporter_id = (select auth.uid()) or (select private.is_admin()));

drop policy if exists "business_reports_update_admin_only" on public.business_reports;
create policy "business_reports_update_admin_only"
  on public.business_reports for update
  to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));
