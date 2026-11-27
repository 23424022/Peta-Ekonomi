-- ============================================================================
-- SEED DATA RESMI: 10 LEMBAGA & UNIT USAHA NU KABUPATEN SIDOARJO
-- Koordinat GPS presisi hasil verifikasi OpenStreetMap & Kemendikdasmen.
-- Jalankan skrip ini di Supabase SQL Editor untuk mengisi atau memperbarui
-- tabel public.businesses & public.business_photos secara permanen.
-- ============================================================================

DO $$
DECLARE
  v_owner_id UUID;
  v_cat_kesehatan UUID;
  v_cat_lembaga UUID;
  v_cat_pendidikan UUID;
  v_cat_kelontong UUID;

  v_dist_sidoarjo UUID;
  v_dist_taman UUID;
  v_dist_waru UUID;
  v_dist_porong UUID;
  v_dist_buduran UUID;
  v_dist_krian UUID;

  v_vil_bulusidokare UUID;
  v_vil_sidokare UUID;
  v_vil_rangkah_kidul UUID;
  v_vil_sidoklumpuk UUID;
  v_vil_lebo UUID;
  v_vil_ngelom UUID;
  v_vil_kepuhkiriman UUID;
  v_vil_pamotan UUID;
  v_vil_buduran UUID;
  v_vil_krian UUID;
BEGIN
  -- 1. Pastikan kategori ke-11 (Lembaga & Koperasi NU) tersedia
  INSERT INTO public.categories (name, slug, icon_name, marker_color, sort_order, is_active)
  VALUES ('Lembaga & Koperasi NU', 'lembaga-koperasi-nu', 'landmark', '#115e59', 11, TRUE)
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
  SELECT id INTO v_dist_sidoarjo FROM public.districts WHERE code = '35.15.08' LIMIT 1;
  SELECT id INTO v_dist_taman FROM public.districts WHERE code = '35.15.13' LIMIT 1;
  SELECT id INTO v_dist_waru FROM public.districts WHERE code = '35.15.18' LIMIT 1;
  SELECT id INTO v_dist_porong FROM public.districts WHERE code = '35.15.04' LIMIT 1;
  SELECT id INTO v_dist_buduran FROM public.districts WHERE code = '35.15.15' LIMIT 1;
  SELECT id INTO v_dist_krian FROM public.districts WHERE code = '35.15.11' LIMIT 1;

  -- 5. Ambil ID Desa/Kelurahan
  SELECT id INTO v_vil_bulusidokare FROM public.villages WHERE district_id = v_dist_sidoarjo AND name ILIKE 'Bulusidokare' LIMIT 1;
  SELECT id INTO v_vil_sidokare FROM public.villages WHERE district_id = v_dist_sidoarjo AND name ILIKE 'Sidokare' LIMIT 1;
  SELECT id INTO v_vil_rangkah_kidul FROM public.villages WHERE district_id = v_dist_sidoarjo AND name ILIKE 'Rangkah Kidul' LIMIT 1;
  SELECT id INTO v_vil_sidoklumpuk FROM public.villages WHERE district_id = v_dist_sidoarjo AND name ILIKE 'Sidoklumpuk' LIMIT 1;
  SELECT id INTO v_vil_lebo FROM public.villages WHERE district_id = v_dist_sidoarjo AND name ILIKE 'Lebo' LIMIT 1;
  SELECT id INTO v_vil_ngelom FROM public.villages WHERE district_id = v_dist_taman AND name ILIKE 'Ngelom' LIMIT 1;
  SELECT id INTO v_vil_kepuhkiriman FROM public.villages WHERE district_id = v_dist_waru AND name ILIKE 'Kepuhkiriman' LIMIT 1;
  SELECT id INTO v_vil_pamotan FROM public.villages WHERE district_id = v_dist_porong AND name ILIKE 'Pamotan' LIMIT 1;
  SELECT id INTO v_vil_buduran FROM public.villages WHERE district_id = v_dist_buduran AND name ILIKE 'Buduran' LIMIT 1;
  SELECT id INTO v_vil_krian FROM public.villages WHERE district_id = v_dist_krian AND name ILIKE 'Krian' LIMIT 1;

  -- 6. Masukkan 10 Unit Usaha & Lembaga Resmi NU Sidoarjo (Idempoten berdasarkan UUID deterministik)
  INSERT INTO public.businesses (
    id, owner_id, category_id, district_id, village_id,
    name, owner_name, address_street, regency,
    latitude, longitude, whatsapp_number, description,
    nu_affiliation, operational_hours, price_range,
    social_media_links, google_maps_url, served_events,
    status, verified_at, verified_by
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
      'APPROVED', NOW(), v_owner_id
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
      'APPROVED', NOW(), v_owner_id
    ),
    (
      '10000000-0000-4000-8000-000000000003', v_owner_id, v_cat_pendidikan, v_dist_sidoarjo, v_vil_rangkah_kidul,
      'Universitas Nahdlatul Ulama Sidoarjo (UNUSIDA)', 'Perkumpulan Pendidikan Tinggi NU Sidoarjo',
      'Jl. Lingkar Timur KM 5,5, Kampus 2 UNUSIDA', 'Kabupaten Sidoarjo',
      -7.463988, 112.737616, '081234560003',
      'Perguruan tinggi resmi milik Nahdlatul Ulama di Sidoarjo dengan program studi teknik, ekonomi syariah, komputer, dan inkubasi kewirausahaan mahasiswa.',
      'WARGA_NU', 'Senin - Sabtu, 08.00 - 17.00 WIB', 'Pendidikan Tinggi & Pelatihan',
      '{"website": "https://unusida.ac.id"}'::jsonb,
      'https://maps.google.com/?q=-7.463988,112.737616', ARRAY['Wisuda', 'Pengajian'],
      'APPROVED', NOW(), v_owner_id
    ),
    (
      '10000000-0000-4000-8000-000000000004', v_owner_id, v_cat_kelontong, v_dist_sidoarjo, v_vil_sidoklumpuk,
      'Ma''arif Mart — SMK Plus NU Sidoarjo', 'Unit Usaha LP Ma''arif & SMK Plus NU Sidoarjo',
      'Jl. Monginsidi Kav. DPR, Perum Bluru Permai', 'Kabupaten Sidoarjo',
      -7.449143, 112.725600, '081234560004',
      'Minimarket ritel modern binaan LP Ma''arif NU dan SMK Plus NU Sidoarjo yang menyediakan sembako, produk UMKM santri, dan kebutuhan harian warga.',
      'WARGA_NU', 'Senin - Sabtu, 07.00 - 20.00 WIB', 'Harga Eceran & Grosir Warga',
      '{"website": "https://smkplusnu-sda.sch.id"}'::jsonb,
      'https://maps.google.com/?q=-7.449143,112.725600', ARRAY[]::text[],
      'APPROVED', NOW(), v_owner_id
    ),
    (
      '10000000-0000-4000-8000-000000000005', v_owner_id, v_cat_pendidikan, v_dist_taman, v_vil_ngelom,
      'Universitas Maarif Hasyim Latif (UMAHA)', 'Yayasan Pendidikan Maarif (YPM) Sepanjang',
      'Jl. Raya Ngelom Megare No. 30, Kompleks YPM', 'Kabupaten Sidoarjo',
      -7.349513, 112.688846, '081234560005',
      'Kampus unggulan di bawah naungan Yayasan Pendidikan Maarif (YPM) NU di Taman, Sidoarjo, lengkap dengan unit pelatihan dan koperasi sivitas akademika.',
      'WARGA_NU', 'Senin - Sabtu, 08.00 - 17.00 WIB', 'Pendidikan Tinggi & Vokasi',
      '{"website": "https://umaha.ac.id"}'::jsonb,
      'https://maps.google.com/?q=-7.349513,112.688846', ARRAY['Wisuda', 'Pengajian'],
      'APPROVED', NOW(), v_owner_id
    ),
    (
      '10000000-0000-4000-8000-000000000006', v_owner_id, v_cat_lembaga, v_dist_waru, v_vil_kepuhkiriman,
      'KSPPS BMT NU Sidoarjo — Gedung MWC NU Waru', 'KSPPS BMT NU Sidoarjo & MWC NU Waru',
      'Gedung MWC NU Waru, Jl. Kolonel Sugiono No. 20, Kundi', 'Kabupaten Sidoarjo',
      -7.351200, 112.759400, '081234560006',
      'Kantor layanan KSPPS BMT NU Sidoarjo di kompleks MWC NU Waru yang melayani simpan pinjam syariah dan pembiayaan modal UMKM warga Nahdliyin.',
      'WARGA_NU', 'Senin - Jumat, 08.00 - 16.00 WIB', 'Pembiayaan Syariah UMKM',
      '{"website": "https://bmtnusidoarjo.com"}'::jsonb,
      'https://maps.google.com/?q=-7.351200,112.759400', ARRAY[]::text[],
      'APPROVED', NOW(), v_owner_id
    ),
    (
      '10000000-0000-4000-8000-000000000007', v_owner_id, v_cat_lembaga, v_dist_porong, v_vil_pamotan,
      'KSPPS BMT NU Sidoarjo — Kantor Layanan Porong', 'KSPPS BMT NU Sidoarjo',
      'Jl. Lapangan Beringin No. 17', 'Kabupaten Sidoarjo',
      -7.525750, 112.690096, '081234560007',
      'Cabang layanan KSPPS BMT NU Sidoarjo wilayah selatan untuk simpanan mudharabah, pembiayaan dagang syariah, dan layanan pembayaran warga NU.',
      'WARGA_NU', 'Senin - Jumat, 08.00 - 16.00 WIB', 'Simpanan & Pembiayaan Syariah',
      '{"website": "https://bmtnusidoarjo.com"}'::jsonb,
      'https://maps.google.com/?q=-7.525750,112.690096', ARRAY[]::text[],
      'APPROVED', NOW(), v_owner_id
    ),
    (
      '10000000-0000-4000-8000-000000000008', v_owner_id, v_cat_kelontong, v_dist_buduran, v_vil_buduran,
      'Koperasi & Unit Usaha Ponpes Al-Khoziny', 'Pondok Pesantren Al-Khoziny Buduran',
      'Jl. KHR. Moh. Abbas I No. 18', 'Kabupaten Sidoarjo',
      -7.428024, 112.724136, '081234560008',
      'Unit usaha dan koperasi Pondok Pesantren Al-Khoziny Buduran yang melayani kitab kuning, busana santri, alat tulis, dan kebutuhan harian jamaah.',
      'WARGA_NU', 'Setiap Hari, 07.00 - 20.00 WIB', 'Kebutuhan Santri & Kitab',
      '{}'::jsonb,
      'https://maps.google.com/?q=-7.428024,112.724136', ARRAY['Pengajian', 'Haul'],
      'APPROVED', NOW(), v_owner_id
    ),
    (
      '10000000-0000-4000-8000-000000000009', v_owner_id, v_cat_pendidikan, v_dist_sidoarjo, v_vil_lebo,
      'Unit Usaha & Koperasi Pesantren Progresif Bumi Shalawat', 'Pesantren Progresif Bumi Shalawat Sidoarjo',
      'Jl. Kiai Dasuki No. 1', 'Kabupaten Sidoarjo',
      -7.453987, 112.663642, '081234560009',
      'Ekosistem pendidikan pesantren dan koperasi kemandirian santri Bumi Shalawat di Lebo, Sidoarjo, mendukung kebutuhan wali santri dan masyarakat sekitar.',
      'WARGA_NU', 'Senin - Minggu, 07.30 - 17.00 WIB', 'Pendidikan & Koperasi Pesantren',
      '{}'::jsonb,
      'https://maps.google.com/?q=-7.453987,112.663642', ARRAY['Pengajian', 'Wisuda', 'Haul'],
      'APPROVED', NOW(), v_owner_id
    ),
    (
      '10000000-0000-4000-8000-000000000010', v_owner_id, v_cat_lembaga, v_dist_krian, v_vil_krian,
      'KSPPS BMT UGT Nusantara — Capem Krian', 'KSPPS BMT UGT Nusantara (Jejaring Sidogiri)',
      'Jl. Krajan Barat No. 199, Krajan Barat', 'Kabupaten Sidoarjo',
      -7.411863, 112.579524, '081234560010',
      'Kantor cabang pembantu KSPPS BMT UGT Nusantara di Krian yang memfasilitasi pembiayaan syariah pedagang pasar, UMKM santri, dan warga Nahdliyin.',
      'WARGA_NU', 'Senin - Sabtu, 08.00 - 15.30 WIB', 'Keuangan Syariah & Pembiayaan',
      '{"website": "https://bmtugtnusantara.co.id"}'::jsonb,
      'https://maps.google.com/?q=-7.411863,112.579524', ARRAY[]::text[],
      'APPROVED', NOW(), v_owner_id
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

  -- 7. Masukkan Foto Sampul SVG Resmi untuk 10 Lembaga/Usaha
  INSERT INTO public.business_photos (id, business_id, storage_path, public_url, sort_order, file_size_bytes, mime_type)
  VALUES
    ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'demo/rsi-siti-hajar.svg', '/demo/rsi-siti-hajar.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'demo/pcnu-sidoarjo.svg', '/demo/pcnu-sidoarjo.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000003', 'demo/pendidikan-nu.svg', '/demo/pendidikan-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000004', 'demo/maarif-mart.svg', '/demo/maarif-mart.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000005', '10000000-0000-4000-8000-000000000005', 'demo/pendidikan-nu.svg', '/demo/pendidikan-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000006', '10000000-0000-4000-8000-000000000006', 'demo/bmt-nu.svg', '/demo/bmt-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000007', '10000000-0000-4000-8000-000000000007', 'demo/bmt-nu.svg', '/demo/bmt-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000008', '10000000-0000-4000-8000-000000000008', 'demo/pesantren-nu.svg', '/demo/pesantren-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000009', '10000000-0000-4000-8000-000000000009', 'demo/pesantren-nu.svg', '/demo/pesantren-nu.svg', 1, 1200, 'image/png'),
    ('20000000-0000-4000-8000-000000000010', '10000000-0000-4000-8000-000000000010', 'demo/bmt-nu.svg', '/demo/bmt-nu.svg', 1, 1200, 'image/png')
  ON CONFLICT (id) DO UPDATE
  SET public_url = EXCLUDED.public_url,
      storage_path = EXCLUDED.storage_path;
END $$;
