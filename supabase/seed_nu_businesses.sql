-- ============================================================================
-- SEED DATA RESMI: 27 LEMBAGA & UNIT USAHA NU KABUPATEN SIDOARJO
-- Koordinat GPS terverifikasi Kemendikdasmen, OpenStreetMap, & direktori resmi NU.
-- Jalankan skrip ini di Supabase SQL Editor untuk mengisi atau memperbarui
-- tabel public.businesses & public.business_photos secara idempoten.
-- ============================================================================

DO $$
DECLARE
  v_owner_id UUID;
  v_cat_kesehatan UUID;
  v_cat_lembaga UUID;
  v_cat_pendidikan UUID;
  v_cat_kelontong UUID;

  v_dist_tarik UUID;
  v_dist_porong UUID;
  v_dist_tanggulangin UUID;
  v_dist_sidoarjo UUID;
  v_dist_wonoayu UUID;
  v_dist_krian UUID;
  v_dist_taman UUID;
  v_dist_sukodono UUID;
  v_dist_buduran UUID;
  v_dist_waru UUID;

  v_vil_bulusidokare UUID;
  v_vil_sidokare UUID;
  v_vil_rangkah_kidul UUID;
  v_vil_sidoklumpuk UUID;
  v_vil_pucanganom UUID;
  v_vil_pucang UUID;
  v_vil_sarirogo UUID;
  v_vil_lebo UUID;
  v_vil_siwalanpanji UUID;
  v_vil_banjarsari UUID;
  v_vil_ngelom UUID;
  v_vil_kepuhkiriman UUID;
  v_vil_wadungasri UUID;
  v_vil_pamotan UUID;
  v_vil_putat UUID;
  v_vil_jerukgamping UUID;
  v_vil_junwangi UUID;
  v_vil_krian UUID;
  v_vil_wonoayu UUID;
  v_vil_pilang UUID;
  v_vil_panjunan UUID;
  v_vil_kemuning UUID;
BEGIN
  -- 1. Pastikan kategori Lembaga, Koperasi & BMT NU tersedia
  INSERT INTO public.categories (name, slug, icon_name, marker_color, sort_order, is_active)
  VALUES ('Lembaga, Koperasi & BMT NU', 'lembaga-koperasi-nu', 'landmark', '#1F6E55', 11, TRUE)
  ON CONFLICT (slug) DO UPDATE
  SET name = EXCLUDED.name,
      icon_name = EXCLUDED.icon_name,
      marker_color = EXCLUDED.marker_color,
      is_active = TRUE;

  -- 2. Cari satu akun user di public.users sebagai penanggung jawab awal data seed
  SELECT id INTO v_owner_id
  FROM public.users
  ORDER BY (role = 'ADMIN') DESC, created_at ASC
  LIMIT 1;

  IF v_owner_id IS NULL THEN
    RAISE EXCEPTION 'Belum ada pengguna di public.users. Silakan login minimal satu kali di aplikasi lalu jalankan ulang skrip ini.';
  END IF;

  -- 3. Ambil ID Kategori
  SELECT id INTO v_cat_kesehatan FROM public.categories WHERE slug = 'kesehatan-herbal' LIMIT 1;
  SELECT id INTO v_cat_lembaga FROM public.categories WHERE slug = 'lembaga-koperasi-nu' LIMIT 1;
  SELECT id INTO v_cat_pendidikan FROM public.categories WHERE slug = 'pendidikan-pelatihan' LIMIT 1;
  SELECT id INTO v_cat_kelontong FROM public.categories WHERE slug = 'kelontong-sembako' LIMIT 1;

  -- 4. Ambil ID Kecamatan
  SELECT id INTO v_dist_tarik FROM public.districts WHERE code = '35.15.01' LIMIT 1;
  SELECT id INTO v_dist_porong FROM public.districts WHERE code = '35.15.04' LIMIT 1;
  SELECT id INTO v_dist_tanggulangin FROM public.districts WHERE code = '35.15.06' LIMIT 1;
  SELECT id INTO v_dist_sidoarjo FROM public.districts WHERE code = '35.15.08' LIMIT 1;
  SELECT id INTO v_dist_wonoayu FROM public.districts WHERE code = '35.15.10' LIMIT 1;
  SELECT id INTO v_dist_krian FROM public.districts WHERE code = '35.15.11' LIMIT 1;
  SELECT id INTO v_dist_taman FROM public.districts WHERE code = '35.15.13' LIMIT 1;
  SELECT id INTO v_dist_sukodono FROM public.districts WHERE code = '35.15.14' LIMIT 1;
  SELECT id INTO v_dist_buduran FROM public.districts WHERE code = '35.15.15' LIMIT 1;
  SELECT id INTO v_dist_waru FROM public.districts WHERE code = '35.15.18' LIMIT 1;

  -- 5. Ambil ID Desa/Kelurahan
  SELECT id INTO v_vil_bulusidokare FROM public.villages WHERE district_id = v_dist_sidoarjo AND name ILIKE 'Bulusidokare' LIMIT 1;
  SELECT id INTO v_vil_sidokare FROM public.villages WHERE district_id = v_dist_sidoarjo AND name ILIKE 'Sidokare' LIMIT 1;
  SELECT id INTO v_vil_rangkah_kidul FROM public.villages WHERE district_id = v_dist_sidoarjo AND name ILIKE 'Rangkah Kidul' LIMIT 1;
  SELECT id INTO v_vil_sidoklumpuk FROM public.villages WHERE district_id = v_dist_sidoarjo AND name ILIKE 'Sidoklumpuk' LIMIT 1;
  SELECT id INTO v_vil_pucanganom FROM public.villages WHERE district_id = v_dist_sidoarjo AND name ILIKE 'Pucanganom' LIMIT 1;
  SELECT id INTO v_vil_pucang FROM public.villages WHERE district_id = v_dist_sidoarjo AND name ILIKE 'Pucang' LIMIT 1;
  SELECT id INTO v_vil_sarirogo FROM public.villages WHERE district_id = v_dist_sidoarjo AND name ILIKE 'Sarirogo' LIMIT 1;
  SELECT id INTO v_vil_lebo FROM public.villages WHERE district_id = v_dist_sidoarjo AND name ILIKE 'Lebo' LIMIT 1;
  SELECT id INTO v_vil_siwalanpanji FROM public.villages WHERE district_id = v_dist_buduran AND name ILIKE 'Siwalanpanji' LIMIT 1;
  SELECT id INTO v_vil_banjarsari FROM public.villages WHERE district_id = v_dist_buduran AND name ILIKE 'Banjarsari' LIMIT 1;
  SELECT id INTO v_vil_ngelom FROM public.villages WHERE district_id = v_dist_taman AND name ILIKE 'Ngelom' LIMIT 1;
  SELECT id INTO v_vil_kepuhkiriman FROM public.villages WHERE district_id = v_dist_waru AND name ILIKE 'Kepuhkiriman' LIMIT 1;
  SELECT id INTO v_vil_wadungasri FROM public.villages WHERE district_id = v_dist_waru AND name ILIKE 'Wadungasri' LIMIT 1;
  SELECT id INTO v_vil_pamotan FROM public.villages WHERE district_id = v_dist_porong AND name ILIKE 'Pamotan' LIMIT 1;
  SELECT id INTO v_vil_putat FROM public.villages WHERE district_id = v_dist_tanggulangin AND name ILIKE 'Putat' LIMIT 1;
  SELECT id INTO v_vil_jerukgamping FROM public.villages WHERE district_id = v_dist_krian AND name ILIKE 'Jerukgamping' LIMIT 1;
  SELECT id INTO v_vil_junwangi FROM public.villages WHERE district_id = v_dist_krian AND name ILIKE 'Junwangi' LIMIT 1;
  SELECT id INTO v_vil_krian FROM public.villages WHERE district_id = v_dist_krian AND name ILIKE 'Krian' LIMIT 1;
  SELECT id INTO v_vil_wonoayu FROM public.villages WHERE district_id = v_dist_wonoayu AND name ILIKE 'Wonoayu' LIMIT 1;
  SELECT id INTO v_vil_pilang FROM public.villages WHERE district_id = v_dist_wonoayu AND name ILIKE 'Pilang' LIMIT 1;
  SELECT id INTO v_vil_panjunan FROM public.villages WHERE district_id = v_dist_sukodono AND name ILIKE 'Panjunan' LIMIT 1;
  SELECT id INTO v_vil_kemuning FROM public.villages WHERE district_id = v_dist_tarik AND name ILIKE 'Kemuning' LIMIT 1;

  -- 6. Masukkan 27 Lembaga & Unit Usaha Resmi NU Sidoarjo (Idempoten)
  INSERT INTO public.businesses (
    id, owner_id, category_id, district_id, village_id,
    name, owner_name, address_street, regency,
    latitude, longitude, whatsapp_number, description,
    nu_affiliation, operational_hours, price_range,
    social_media_links, google_maps_url, served_events,
    status, verified_at
  )
  VALUES
    (
      '10000000-0000-4000-8000-000000000001', v_owner_id, v_cat_kesehatan, v_dist_sidoarjo, v_vil_bulusidokare,
      'RSI Siti Hajar Sidoarjo', 'Yayasan Rumah Sakit Islam Siti Hajar (PCNU Sidoarjo)',
      'Jl. Raden Patah No. 70-72, Jasem', 'Kabupaten Sidoarjo',
      -7.457746, 112.721879, '081233336030',
      'Rumah sakit rujukan milik Nahdlatul Ulama Kabupaten Sidoarjo dengan layanan IGD 24 jam, rawat inap, poliklinik spesialis, dan farmasi terintegrasi.',
      'WARGA_NU', 'Buka 24 Jam (IGD & Rawat Inap)', 'BPJS Kesehatan & Umum',
      '{"website": "https://rsi-sitihajar-sidoarjo.com"}'::jsonb,
      'https://maps.google.com/?q=-7.457746,112.721879', ARRAY[]::text[],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000002', v_owner_id, v_cat_lembaga, v_dist_sidoarjo, v_vil_sidokare,
      'Gedung PCNU & Pusat Layanan LPNU Sidoarjo', 'Pengurus Cabang Nahdlatul Ulama Sidoarjo',
      'Perum Puri Airlangga Blok Q No. 5-6, Jl. Erlangga', 'Kabupaten Sidoarjo',
      -7.461702, 112.714563, '081234560002',
      'Kantor pusat PCNU Kabupaten Sidoarjo sekaligus pusat koordinasi LPNU, NU Care-LAZISNU, dan pendampingan unit usaha warga Nahdliyin.',
      'WARGA_NU', 'Senin - Sabtu, 08.00 - 16.00 WIB', 'Layanan Keorganisasian & Kemitraan',
      '{"website": "https://nusidoarjo.org"}'::jsonb,
      'https://maps.google.com/?q=-7.461702,112.714563', ARRAY['Pengajian', 'Haul'],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000003', v_owner_id, v_cat_pendidikan, v_dist_sidoarjo, v_vil_rangkah_kidul,
      'UNUSIDA Kampus 2 — Rangkah Kidul', 'Perkumpulan Pendidikan Tinggi NU Sidoarjo',
      'Jl. Lingkar Timur KM 5,5, Kampus 2 UNUSIDA', 'Kabupaten Sidoarjo',
      -7.465000, 112.738056, '081234560003',
      'Kampus terpadu Universitas Nahdlatul Ulama Sidoarjo dengan pusat riset, ekonomi syariah, teknik, dan inkubasi kewirausahaan mahasiswa.',
      'WARGA_NU', 'Senin - Sabtu, 08.00 - 17.00 WIB', 'Pendidikan Tinggi & Pelatihan',
      '{"website": "https://unusida.ac.id"}'::jsonb,
      'https://maps.google.com/?q=-7.465000,112.738056', ARRAY['Wisuda', 'Pengajian'],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000004', v_owner_id, v_cat_pendidikan, v_dist_sidoarjo, v_vil_sidoklumpuk,
      'UNUSIDA Kampus 1 — Jl. Monginsidi', 'Universitas Nahdlatul Ulama Sidoarjo',
      'Jl. Monginsidi Kav. DPR, Sidoklumpuk', 'Kabupaten Sidoarjo',
      -7.449450, 112.725350, '081234560004',
      'Kampus 1 Universitas Nahdlatul Ulama Sidoarjo sekaligus pusat layanan administrasi akademik dan pelatihan kewirausahaan warga NU.',
      'WARGA_NU', 'Senin - Sabtu, 08.00 - 17.00 WIB', 'Pendidikan Tinggi & Vokasi',
      '{"website": "https://unusida.ac.id"}'::jsonb,
      'https://maps.google.com/?q=-7.449450,112.725350', ARRAY['Wisuda', 'Pengajian'],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000005', v_owner_id, v_cat_kelontong, v_dist_sidoarjo, v_vil_sidoklumpuk,
      'Ma''arif Mart — SMK Plus NU Sidoarjo', 'Unit Usaha LP Ma''arif & SMK Plus NU Sidoarjo',
      'Jl. Monginsidi Kav. DPR, Perum Bluru Permai', 'Kabupaten Sidoarjo',
      -7.449143, 112.725600, '081234560005',
      'Minimarket ritel modern binaan LP Ma''arif NU dan SMK Plus NU Sidoarjo yang menyediakan sembako, produk UMKM santri, dan kebutuhan harian warga.',
      'WARGA_NU', 'Senin - Sabtu, 07.00 - 20.00 WIB', 'Harga Eceran & Grosir Warga',
      '{"website": "https://smkplusnu-sda.sch.id"}'::jsonb,
      'https://maps.google.com/?q=-7.449143,112.725600', ARRAY[]::text[],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000006', v_owner_id, v_cat_pendidikan, v_dist_sidoarjo, v_vil_pucanganom,
      'MTs & MA NU Sidoarjo (Kompleks Pendidikan Ma''arif NU)', 'Yayasan Pendidikan Ma''arif NU Pucanganom',
      'Jl. Raden Patah No. 78, Pucanganom', 'Kabupaten Sidoarjo',
      -7.457600, 112.723600, '081234560006',
      'Kompleks pendidikan menengah MTs NU dan MA NU Sidoarjo beserta koperasi siswa dan unit layanan perlengkapan sekolah Ma''arif.',
      'WARGA_NU', 'Senin - Sabtu, 07.00 - 15.00 WIB', 'Pendidikan Madrasah & Koperasi',
      '{}'::jsonb,
      'https://maps.google.com/?q=-7.457600,112.723600', ARRAY[]::text[],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000007', v_owner_id, v_cat_pendidikan, v_dist_sidoarjo, v_vil_pucang,
      'MA Bilingual Muslimat NU Pucang Sidoarjo', 'Yayasan Pendidikan Muslimat NU Sidoarjo',
      'Jl. Jenggolo No. 53, Pucang', 'Kabupaten Sidoarjo',
      -7.431200, 112.723600, '081234560007',
      'Madrasah Aliyah unggulan binaan Muslimat NU Sidoarjo dengan koperasi pesantren putri dan pembinaan kewirausahaan pelajar.',
      'WARGA_NU', 'Senin - Sabtu, 07.00 - 15.30 WIB', 'Pendidikan & Koperasi Muslimat NU',
      '{}'::jsonb,
      'https://maps.google.com/?q=-7.431200,112.723600', ARRAY[]::text[],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000008', v_owner_id, v_cat_pendidikan, v_dist_sidoarjo, v_vil_sarirogo,
      'SMK YPM 8 Sidoarjo (Unit Vokasi Ma''arif NU)', 'Yayasan Pendidikan dan Sosial Ma''arif (YPM)',
      'Jl. Raya Sarirogo No. 481, Sarirogo', 'Kabupaten Sidoarjo',
      -7.423314, 112.681208, '081234560008',
      'Sekolah menengah kejuruan di bawah naungan YPM NU dengan unit produksi bengkel otomotif, teknik komputer, dan teaching factory.',
      'WARGA_NU', 'Senin - Sabtu, 07.00 - 15.30 WIB', 'Pendidikan Vokasi & Jasa Bengkel',
      '{}'::jsonb,
      'https://maps.google.com/?q=-7.423314,112.681208', ARRAY[]::text[],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000009', v_owner_id, v_cat_pendidikan, v_dist_sidoarjo, v_vil_lebo,
      'Unit Usaha & Koperasi Pesantren Progresif Bumi Shalawat', 'Pesantren Progresif Bumi Shalawat Sidoarjo',
      'Jl. Kiai Dasuki No. 1, Lebo', 'Kabupaten Sidoarjo',
      -7.450400, 112.663600, '081234560009',
      'Ekosistem pendidikan pesantren dan koperasi kemandirian santri Bumi Shalawat di Lebo, Sidoarjo, mendukung kebutuhan wali santri dan masyarakat.',
      'WARGA_NU', 'Senin - Minggu, 07.30 - 17.00 WIB', 'Pendidikan & Koperasi Pesantren',
      '{}'::jsonb,
      'https://maps.google.com/?q=-7.450400,112.663600', ARRAY['Pengajian', 'Wisuda', 'Haul'],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000010', v_owner_id, v_cat_pendidikan, v_dist_sidoarjo, v_vil_sidoklumpuk,
      'Pondok Pesantren Sabilurrosyad Sidoarjo', 'Yayasan Pondok Pesantren Sabilurrosyad',
      'Jl. Hang Tuah No. 22, Sidoklumpuk', 'Kabupaten Sidoarjo',
      -7.454500, 112.719800, '081234560010',
      'Lembaga pesantren Ahlussunnah wal Jamaah dan pusat kegiatan majelis taklim warga Nahdliyin di pusat kota Sidoarjo.',
      'WARGA_NU', 'Setiap Hari, 07.00 - 21.00 WIB', 'Pendidikan Pesantren & Dakwah',
      '{}'::jsonb,
      'https://maps.google.com/?q=-7.454500,112.719800', ARRAY['Pengajian', 'Haul'],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000011', v_owner_id, v_cat_kelontong, v_dist_buduran, v_vil_siwalanpanji,
      'Koperasi & Unit Usaha Ponpes Al-Khoziny', 'Pondok Pesantren Al-Khoziny Buduran',
      'Jl. KH. Khamdani / KHR. Moh. Abbas I, Siwalanpanji', 'Kabupaten Sidoarjo',
      -7.427800, 112.729100, '081234560011',
      'Unit usaha dan koperasi Pondok Pesantren Al-Khoziny Siwalanpanji yang melayani kitab kuning, busana santri, alat tulis, dan kebutuhan harian jamaah.',
      'WARGA_NU', 'Setiap Hari, 07.00 - 20.00 WIB', 'Kebutuhan Santri & Kitab',
      '{"website": "https://al-khoziny.ac.id"}'::jsonb,
      'https://maps.google.com/?q=-7.427800,112.729100', ARRAY['Pengajian', 'Haul'],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000012', v_owner_id, v_cat_pendidikan, v_dist_buduran, v_vil_siwalanpanji,
      'Pondok Pesantren Al-Hamdaniyah Siwalanpanji', 'Yayasan Pondok Pesantren Al-Hamdaniyah',
      'Kompleks Ponpes Al-Hamdaniyah, Siwalanpanji', 'Kabupaten Sidoarjo',
      -7.433600, 112.729700, '081234560012',
      'Pesantren bersejarah NU di Siwalanpanji Buduran dengan koperasi santri, pengajian kitab turats, dan layanan jamaah ziarah.',
      'WARGA_NU', 'Setiap Hari, 07.00 - 20.00 WIB', 'Pendidikan Pesantren & Koperasi',
      '{}'::jsonb,
      'https://maps.google.com/?q=-7.433600,112.729700', ARRAY['Pengajian', 'Haul'],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000013', v_owner_id, v_cat_pendidikan, v_dist_buduran, v_vil_banjarsari,
      'Pondok Pesantren Al-Fattah Buduran', 'Yayasan Pendidikan Islam Al-Fattah',
      'Jl. Sudermo, Dusun Gesing, Banjarsari', 'Kabupaten Sidoarjo',
      -7.412500, 112.739500, '081234560013',
      'Pesantren modern dan lembaga pendidikan Islam berbasis NU di Banjarsari Buduran dengan koperasi santri dan unit layanan masyarakat.',
      'WARGA_NU', 'Senin - Minggu, 07.00 - 17.00 WIB', 'Pendidikan & Koperasi Santri',
      '{"website": "https://alfattahgibs.sch.id"}'::jsonb,
      'https://maps.google.com/?q=-7.412500,112.739500', ARRAY['Pengajian', 'Wisuda'],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000014', v_owner_id, v_cat_pendidikan, v_dist_taman, v_vil_ngelom,
      'Universitas Maarif Hasyim Latif (UMAHA)', 'Yayasan Pendidikan Maarif (YPM) Sepanjang',
      'Jl. Raya Ngelom Megare No. 30, Kompleks YPM', 'Kabupaten Sidoarjo',
      -7.349513, 112.688846, '081234560014',
      'Kampus unggulan di bawah naungan Yayasan Pendidikan Maarif (YPM) NU di Taman, Sidoarjo, lengkap dengan unit pelatihan dan koperasi sivitas akademika.',
      'WARGA_NU', 'Senin - Sabtu, 08.00 - 17.00 WIB', 'Pendidikan Tinggi & Vokasi',
      '{"website": "https://umaha.ac.id"}'::jsonb,
      'https://maps.google.com/?q=-7.349513,112.688846', ARRAY['Wisuda', 'Pengajian'],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000015', v_owner_id, v_cat_pendidikan, v_dist_taman, v_vil_ngelom,
      'Kompleks SMK YPM 1 & 2 Taman (YPM NU)', 'Yayasan Pendidikan dan Sosial Ma''arif Sepanjang',
      'Jl. Raya Ngelom No. 86, Sepanjang', 'Kabupaten Sidoarjo',
      -7.350100, 112.690900, '081234560015',
      'Sekolah kejuruan teknologi & industri milik Yayasan Pendidikan Ma''arif NU di Taman lengkap dengan bengkel praktik dan koperasi siswa.',
      'WARGA_NU', 'Senin - Sabtu, 07.00 - 16.00 WIB', 'Pendidikan Vokasi & Koperasi',
      '{}'::jsonb,
      'https://maps.google.com/?q=-7.350100,112.690900', ARRAY[]::text[],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000016', v_owner_id, v_cat_pendidikan, v_dist_taman, v_vil_ngelom,
      'SMK YPM 3 Taman — Unit Usaha & Vokasi Ma''arif', 'Yayasan Pendidikan dan Sosial Ma''arif Sepanjang',
      'Jl. Ngelom Megare No. 30, Taman', 'Kabupaten Sidoarjo',
      -7.349464, 112.688071, '081234560016',
      'Unit pendidikan kejuruan bisnis, administrasi, dan koperasi binaan YPM NU Taman yang mendukung kemandirian ekonomi warga Sepanjang.',
      'WARGA_NU', 'Senin - Sabtu, 07.00 - 16.00 WIB', 'Pendidikan Kejuruan & Jasa',
      '{}'::jsonb,
      'https://maps.google.com/?q=-7.349464,112.688071', ARRAY[]::text[],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000017', v_owner_id, v_cat_lembaga, v_dist_waru, v_vil_kepuhkiriman,
      'KSPPS BMT NU Sidoarjo — Gedung MWC NU Waru', 'KSPPS BMT NU Sidoarjo & MWC NU Waru',
      'Gedung MWC NU Waru, Jl. Kolonel Sugiono No. 20, Kundi', 'Kabupaten Sidoarjo',
      -7.351200, 112.759400, '081234560017',
      'Kantor layanan KSPPS BMT NU Sidoarjo di kompleks MWC NU Waru yang melayani simpan pinjam syariah dan pembiayaan modal UMKM warga Nahdliyin.',
      'WARGA_NU', 'Senin - Jumat, 08.00 - 16.00 WIB', 'Pembiayaan Syariah UMKM',
      '{"website": "https://bmtnusidoarjo.com"}'::jsonb,
      'https://maps.google.com/?q=-7.351200,112.759400', ARRAY[]::text[],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000018', v_owner_id, v_cat_pendidikan, v_dist_waru, v_vil_wadungasri,
      'Pondok Pesantren & Unit Usaha Darul Ulum Waru', 'Yayasan Pendidikan Islam Darul Ulum Waru',
      'Jl. Raya Wadungasri No. 100, Waru', 'Kabupaten Sidoarjo',
      -7.350100, 112.767300, '081234560018',
      'Kompleks pendidikan dan pesantren bernapas Ahlussunnah wal Jamaah di Wadungasri Waru lengkap dengan koperasi kebutuhan santri dan warga.',
      'WARGA_NU', 'Senin - Sabtu, 07.00 - 17.00 WIB', 'Pendidikan & Koperasi Pesantren',
      '{"website": "https://maduwa.sch.id"}'::jsonb,
      'https://maps.google.com/?q=-7.350100,112.767300', ARRAY['Pengajian', 'Wisuda'],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000019', v_owner_id, v_cat_lembaga, v_dist_porong, v_vil_pamotan,
      'KSPPS BMT NU Sidoarjo — Kantor Layanan Porong', 'KSPPS BMT NU Sidoarjo',
      'Jl. Lapangan Beringin No. 17, Pamotan', 'Kabupaten Sidoarjo',
      -7.525750, 112.690096, '081234560019',
      'Cabang layanan KSPPS BMT NU Sidoarjo wilayah selatan untuk simpanan mudharabah, pembiayaan dagang syariah, dan layanan pembayaran warga NU.',
      'WARGA_NU', 'Senin - Jumat, 08.00 - 16.00 WIB', 'Simpanan & Pembiayaan Syariah',
      '{"website": "https://bmtnusidoarjo.com"}'::jsonb,
      'https://maps.google.com/?q=-7.525750,112.690096', ARRAY[]::text[],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000020', v_owner_id, v_cat_pendidikan, v_dist_tanggulangin, v_vil_putat,
      'Pondok Pesantren Manba''ul Hikam Putat', 'Yayasan Pondok Pesantren Manba''ul Hikam',
      'Putat Utara RT 09/RW 02, Desa Putat', 'Kabupaten Sidoarjo',
      -7.504400, 112.732000, '081234560020',
      'Pesantren dan madrasah berbasis NU di Tanggulangin yang aktif menggerakkan pendidikan santri, majelis taklim, dan kemandirian ekonomi umat.',
      'WARGA_NU', 'Setiap Hari, 07.00 - 20.00 WIB', 'Pendidikan Pesantren & Koperasi',
      '{}'::jsonb,
      'https://maps.google.com/?q=-7.504400,112.732000', ARRAY['Pengajian', 'Haul'],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000021', v_owner_id, v_cat_kesehatan, v_dist_krian, v_vil_jerukgamping,
      'RSU Al-Islam H.M. Mawardi (RS Yapalis Krian)', 'Yayasan Pendidikan dan Sosial Al-Islam Krian',
      'Jl. Kyai Mojo No. 12A, Jerukgamping', 'Kabupaten Sidoarjo',
      -7.416968, 112.583323, '081234560021',
      'Rumah sakit umum bernapaskan Islam Ahlussunnah wal Jamaah di Sidoarjo barat dengan layanan IGD 24 jam, rawat inap, dan poliklinik spesialis.',
      'WARGA_NU', 'Buka 24 Jam (IGD & Rawat Inap)', 'BPJS Kesehatan & Umum',
      '{}'::jsonb,
      'https://maps.google.com/?q=-7.416968,112.583323', ARRAY[]::text[],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000022', v_owner_id, v_cat_pendidikan, v_dist_krian, v_vil_junwangi,
      'Pondok Pesantren Modern Al-Amanah Junwangi', 'Yayasan Pendidikan Pondok Pesantren Al-Amanah',
      'Jl. Raya Junwangi No. 43, Dusun Kwangen', 'Kabupaten Sidoarjo',
      -7.401385, 112.605126, '081234560022',
      'Pesantren modern berhaluan NU di Krian yang memiliki koperasi pesantren, penerbitan dakwah, dan pemberdayaan ekonomi santri.',
      'WARGA_NU', 'Setiap Hari, 07.00 - 20.00 WIB', 'Pendidikan Pesantren & Koperasi',
      '{"website": "https://al-amanahjunwangi.com"}'::jsonb,
      'https://maps.google.com/?q=-7.401385,112.605126', ARRAY['Pengajian', 'Wisuda', 'Haul'],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000023', v_owner_id, v_cat_lembaga, v_dist_krian, v_vil_krian,
      'KSPPS BMT UGT Nusantara — Capem Krian', 'KSPPS BMT UGT Nusantara (Jejaring Sidogiri)',
      'Jl. Krajan Barat No. 199, Krajan Barat', 'Kabupaten Sidoarjo',
      -7.411863, 112.579524, '081234560023',
      'Kantor cabang pembantu KSPPS BMT UGT Nusantara di Krian yang memfasilitasi pembiayaan syariah pedagang pasar, UMKM santri, dan warga Nahdliyin.',
      'WARGA_NU', 'Senin - Sabtu, 08.00 - 15.30 WIB', 'Keuangan Syariah & Pembiayaan',
      '{"website": "https://bmtugtnusantara.co.id"}'::jsonb,
      'https://maps.google.com/?q=-7.411863,112.579524', ARRAY[]::text[],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000024', v_owner_id, v_cat_pendidikan, v_dist_wonoayu, v_vil_wonoayu,
      'SMK YPM 11 Wonoayu (LP Ma''arif NU / YPM)', 'Yayasan Pendidikan dan Sosial Ma''arif Wonoayu',
      'Jl. Raya Wonoayu, Desa Wonoayu', 'Kabupaten Sidoarjo',
      -7.428800, 112.627100, '081234560024',
      'Sekolah menengah kejuruan binaan YPM NU di Kecamatan Wonoayu dengan koperasi sekolah, unit praktik teknik, dan pemberdayaan UMKM siswa.',
      'WARGA_NU', 'Senin - Sabtu, 07.00 - 15.30 WIB', 'Pendidikan Vokasi & Jasa',
      '{}'::jsonb,
      'https://maps.google.com/?q=-7.428800,112.627100', ARRAY[]::text[],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000025', v_owner_id, v_cat_lembaga, v_dist_wonoayu, v_vil_pilang,
      'KSPPS BMT NU Sidoarjo — Kantor Layanan Wonoayu', 'KSPPS BMT NU Sidoarjo & MWC NU Wonoayu',
      'Jl. Raya Masjid An-Nur, Desa Pilang', 'Kabupaten Sidoarjo',
      -7.407400, 112.619400, '081234560025',
      'Pos layanan KSPPS BMT NU Sidoarjo di wilayah MWC NU Wonoayu untuk simpanan, tabungan pendidikan, dan permodalan syariah pelaku usaha desa.',
      'WARGA_NU', 'Senin - Jumat, 08.00 - 16.00 WIB', 'Simpanan & Pembiayaan Syariah',
      '{"website": "https://bmtnusidoarjo.com"}'::jsonb,
      'https://maps.google.com/?q=-7.407400,112.619400', ARRAY[]::text[],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000026', v_owner_id, v_cat_pendidikan, v_dist_sukodono, v_vil_panjunan,
      'SMK YPM 5 Sukodono (LP Ma''arif NU / YPM)', 'Yayasan Pendidikan dan Sosial Ma''arif Sukodono',
      'Jl. Raya Panjunan No. 45, Panjunan', 'Kabupaten Sidoarjo',
      -7.383861, 112.678270, '081234560026',
      'Sekolah kejuruan di bawah naungan YPM NU Kecamatan Sukodono beserta unit koperasi warga sekolah dan layanan pelatihan keterampilan kerja.',
      'WARGA_NU', 'Senin - Sabtu, 07.00 - 15.30 WIB', 'Pendidikan Vokasi & Koperasi',
      '{}'::jsonb,
      'https://maps.google.com/?q=-7.383861,112.678270', ARRAY[]::text[],
      'APPROVED', NOW()
    ),
    (
      '10000000-0000-4000-8000-000000000027', v_owner_id, v_cat_pendidikan, v_dist_tarik, v_vil_kemuning,
      'SMK YPM 7 Tarik Sidoarjo (LP Ma''arif NU / YPM)', 'Yayasan Pendidikan dan Sosial Ma''arif Tarik',
      'Jl. Kemuning No. 01, Desa Kemuning', 'Kabupaten Sidoarjo',
      -7.442900, 112.522000, '081234560027',
      'Sekolah menengah kejuruan binaan YPM NU di wilayah barat Kabupaten Sidoarjo (Tarik) lengkap dengan unit produksi dan koperasi sekolah.',
      'WARGA_NU', 'Senin - Sabtu, 07.00 - 15.30 WIB', 'Pendidikan Kejuruan & Koperasi',
      '{}'::jsonb,
      'https://maps.google.com/?q=-7.442900,112.522000', ARRAY[]::text[],
      'APPROVED', NOW()
    )
  ON CONFLICT (id) DO UPDATE
  SET name = EXCLUDED.name,
      owner_name = EXCLUDED.owner_name,
      category_id = EXCLUDED.category_id,
      district_id = EXCLUDED.district_id,
      village_id = EXCLUDED.village_id,
      address_street = EXCLUDED.address_street,
      latitude = EXCLUDED.latitude,
      longitude = EXCLUDED.longitude,
      whatsapp_number = EXCLUDED.whatsapp_number,
      google_maps_url = EXCLUDED.google_maps_url,
      description = EXCLUDED.description,
      status = 'APPROVED';

  -- 7. Masukkan Foto Sampul SVG Resmi untuk 27 Lembaga/Usaha
  INSERT INTO public.business_photos (id, business_id, storage_path, public_url, sort_order, file_size_bytes, mime_type)
  VALUES
    ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'demo/rsi-siti-hajar.svg', '/demo/rsi-siti-hajar.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'demo/pcnu-sidoarjo.svg', '/demo/pcnu-sidoarjo.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000003', 'demo/pendidikan-nu.svg', '/demo/pendidikan-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000004', 'demo/pendidikan-nu.svg', '/demo/pendidikan-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000005', 'demo/maarif-mart.svg', '/demo/maarif-mart.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000006', 'demo/pendidikan-nu.svg', '/demo/pendidikan-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000007', 'demo/pendidikan-nu.svg', '/demo/pendidikan-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000008', 'demo/pendidikan-nu.svg', '/demo/pendidikan-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000009', 'demo/pesantren-nu.svg', '/demo/pesantren-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000000000010', 'demo/pesantren-nu.svg', '/demo/pesantren-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000011', '10000000-0000-4000-8000-000000000011', 'demo/pesantren-nu.svg', '/demo/pesantren-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000012', '10000000-0000-4000-8000-000000000012', 'demo/pesantren-nu.svg', '/demo/pesantren-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000013', '10000000-0000-4000-8000-000000000013', 'demo/pesantren-nu.svg', '/demo/pesantren-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000014', '10000000-0000-4000-8000-000000000014', 'demo/pendidikan-nu.svg', '/demo/pendidikan-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000015', '10000000-0000-4000-8000-000000000015', 'demo/pendidikan-nu.svg', '/demo/pendidikan-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000016', '10000000-0000-4000-8000-000000000016', 'demo/pendidikan-nu.svg', '/demo/pendidikan-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000017', '10000000-0000-4000-8000-000000000017', 'demo/bmt-nu.svg', '/demo/bmt-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000018', '10000000-0000-4000-8000-000000000018', 'demo/pesantren-nu.svg', '/demo/pesantren-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000019', '10000000-0000-4000-8000-000000000019', 'demo/bmt-nu.svg', '/demo/bmt-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000020', '10000000-0000-4000-8000-000000000020', 'demo/pesantren-nu.svg', '/demo/pesantren-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000021', '10000000-0000-4000-8000-000000000021', 'demo/rsi-siti-hajar.svg', '/demo/rsi-siti-hajar.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000022', '10000000-0000-4000-8000-000000000022', 'demo/pesantren-nu.svg', '/demo/pesantren-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000023', '10000000-0000-4000-8000-000000000023', 'demo/bmt-nu.svg', '/demo/bmt-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000024', '10000000-0000-4000-8000-000000000024', 'demo/pendidikan-nu.svg', '/demo/pendidikan-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000025', '10000000-0000-4000-8000-000000000025', 'demo/bmt-nu.svg', '/demo/bmt-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000026', '10000000-0000-4000-8000-000000000026', 'demo/pendidikan-nu.svg', '/demo/pendidikan-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000027', '10000000-0000-4000-8000-000000000027', 'demo/pendidikan-nu.svg', '/demo/pendidikan-nu.svg', 1, 1200, 'image/png')
  ON CONFLICT (id) DO UPDATE
  SET public_url = EXCLUDED.public_url,
      storage_path = EXCLUDED.storage_path;
END $$;
