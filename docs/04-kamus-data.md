# Kamus Data Resmi — Peta Perekonomian NU Sidoarjo

Dokumen ini menjadi rujukan baku seluruh kolom, format, kategori, klasifikasi skala (PP Nomor 7 Tahun 2021), atribut kelembagaan NU, pemisahan data publik vs internal, serta aturan pelindungan data pribadi (UU Nomor 27 Tahun 2022).

---

## 1. Status Usaha & Alur Siklus Hidup (`public.businesses.status`)

| Nilai Enum | Label Tampilan | Visibilitas Publik | Keterangan |
| --- | --- | --- | --- |
| `DRAFT` | Draf | Tidak | Data masih disiapkan dan belum diajukan untuk verifikasi (enum sudah disiapkan di Migrasi 006). |
| `PENDING` | Menunggu Verifikasi | Tidak | Pengajuan baru atau pembaruan data krusial menunggu pemeriksaan Admin LPNU. |
| `APPROVED` | Terverifikasi | Ya (kecuali `is_simulation` disembunyikan dari statistik resmi) | Lolos verifikasi admin dan tampil di peta/direktori publik. |
| `REVISION` | Perlu Revisi | Tidak | Dikembalikan oleh admin disertai catatan perbaikan wajib di `latest_review_note`. |
| `REJECTED` | Ditolak | Tidak | Ditolak oleh admin disertai alasan di `latest_review_note`. |
| `INACTIVE` | Nonaktif | Tidak | Usaha tutup sementara/permanen atau dinonaktifkan oleh pemilik/admin. |

Seluruh perpindahan status tercatat *append-only* pada tabel `public.verification_logs` (`old_status`, `new_status`, `note`, `actor_id`, `created_at`).

---

## 2. Daftar Kategori Utama & Subkategori (`public.categories`)

Untuk menjaga kompatibilitas 11 kategori existing sekaligus memenuhi 14 cakupan sektor masukan LPNU Sidoarjo, sistem menyimpan 16 entri kategori terstandar (11 slug awal + 5 slug pelengkap) beserta array `subcategories`:

1. **Kuliner & Minuman** (`kuliner-minuman`) — Warung & Rumah Makan, Kafe & Kopi, Jajanan & Kue Tradisional, Produk Makanan & Minuman Kemasan, Minuman Herbal & Segar.
2. **Katering & Layanan Acara** (`katering-acara`) — Katering Harian & Keluarga, Katering Pengajian & Haul, Nasi Kotak & Tumpeng, Sewa Tenda & Perlengkapan Acara, Dekorasi & Dokumentasi.
3. **Busana Muslim & Konveksi** (`busana-konveksi`) — Konveksi Seragam & Atribut NU, Busana Muslim & Sarung, Bordir & Sablon, Jahit & Permak, Kerajinan Kulit, Tas & Sepatu.
4. **Toko Kelontong & Sembako** (`kelontong-sembako`) — Toko Kelontong & Warung Sembako, Grosir & Agen Sembako, Minimarket & Toko Koperasi, Air Minum Isi Ulang & Gas LPG, Alat Tulis & Kebutuhan Harian.
5. **Jasa Percetakan & Kreatif** (`percetakan-kreatif`) — Percetakan Banner & Undangan, Desain Grafis & Kemasan, Foto, Video & Konten Digital, Pengembangan Perangkat Lunak & Web, Pemasaran Digital.
6. **Bengkel & Otomotif** (`bengkel-otomotif`) — Bengkel Motor & Servis Berkala, Bengkel Mobil & AC, Toko Suku Cadang & Ban, Cuci Motor & Mobil, Layanan Elektronik & Listrik.
7. **Pendidikan & Pelatihan** (`pendidikan-pelatihan`) — Madrasah & Sekolah Ma'arif, Pondok Pesantren & TPQ/Madin, Perguruan Tinggi NU, Kursus & Bimbingan Belajar, Pelatihan Vokasi & Keterampilan.
8. **Kesehatan & Herbal** (`kesehatan-herbal`) — Rumah Sakit & Klinik NU, Apotek & Toko Obat, Praktik Bidan/Perawat/Dokter, Jamu, Herbal & Thibbun Nabawi, Terapi & Kebugaran.
9. **Jasa Bangunan & Properti** (`bangunan-properti`) — Toko Bahan Bangunan & Material, Kontraktor & Jasa Tukang, Renovasi & Interior, Properti & Kos/Hunian, Bengkel Las & Konstruksi Baja.
10. **Pertanian, Perikanan & Olahan** (`pertanian-perikanan`) — Budidaya Padi & Palawija, Hortikultura & Hidroponik, Peternakan Sapi/Kambing/Unggas, Saprotan/Pupuk/Pakan, Pasca Panen & Hasil Tani.
11. **Lembaga, Koperasi & BMT NU** (`lembaga-koperasi-nu`) — KSPPS & BMT NU, Koperasi Pondok Pesantren, Unit Usaha MWC/Ranting NU, Layanan ZISWAF & Filantropi, Lembaga Layanan Masyarakat NU.
12. **Perikanan & Kelautan** (`perikanan-kelautan`) — Tambak Bandeng & Udang Sidoarjo, Budidaya Lele/Nila/Patin, Pengolahan Ikan, Pemasaran Hasil Perikanan, Pakan & Benih Perikanan.
13. **Industri & Manufaktur** (`industri-manufaktur`) — Industri Makanan & Minuman Kemasan, Industri Rumahan, Pengolahan Barang & Kemasan, Manufaktur Komponen & Peralatan, Maklon Produksi UMKM.
14. **Jasa & Profesional** (`jasa-profesional`) — Konsultan Bisnis & Pendampingan UMKM, Akuntansi/Pajak/Keuangan, Bantuan Hukum & Notaris, Jasa Laundry & Kebersihan, Layanan Perawatan & Jasa Harian.
15. **Transportasi & Logistik** (`transportasi-logistik`) — Angkutan Barang & Sewa Pick-up/Truk, Ekspedisi & Kurir Lokal, Pergudangan & Distribusi, Travel/Carter/Transportasi Ziarah, Jasa Pindahan.
16. **Pariwisata & Hospitality** (`pariwisata-hospitality`) — Wisata Religi & Ziarah Wali, Wisata Edukasi & Kampung Tematik, Hotel/Penginapan/Homestay, Biro Perjalanan Haji & Umrah, Oleh-Oleh Khas Sidoarjo.

---

## 3. Kamus Kolom `public.businesses` & `public.business_private_docs`

### A. Data Profil Publik (Tampil bila `status = 'APPROVED'` sesuai pengaturan privasi)

| Kolom | Tipe | Format / Aturan | Sumber Data | Keterangan |
| --- | --- | --- | --- | --- |
| `name` | `text` | 2–120 karakter (Wajib) | Formulir Pemilik / Admin | Nama usaha atau unit usaha. |
| `owner_name` | `text` | 2–100 karakter (Wajib) | Formulir Pemilik / Admin | Nama penanggung jawab / pemilik. |
| `category_id` | `uuid` | FK ke `public.categories` (Wajib) | Master Kategori | Kategori utama usaha. |
| `subcategory` | `text` | Teks subkategori (Opsional) | Pilihan Subkategori | Subsektor spesifik usaha. |
| `established_year` | `smallint` | Tahun `1900..2100` (Opsional) | Formulir Pemilik | Tahun mulai beroperasi. |
| `district_id` | `uuid` | FK ke 18 Kecamatan Sidoarjo (Wajib) | Master Kecamatan | Wajib konsisten dengan `village_id`. |
| `village_id` | `uuid` | FK ke 346 Desa/Kelurahan (Wajib) | Master Desa/Kelurahan | Divalidasi oleh trigger DB. |
| `address_street` | `text` | 5–250 karakter (Wajib) | Formulir Pemilik | Alamat tempat usaha (hindari alamat rumah pribadi bila usaha daring). |
| `latitude`, `longitude` | `numeric(10,7)` | Dalam poligon Kab. Sidoarjo | Pin Peta / Resolve Maps | Divalidasi bounding box & poligon Sidoarjo. |
| `whatsapp_number` | `text` | Format `+628...` / `08...` | Formulir Pemilik | **Disembunyikan dari halaman publik jika `show_whatsapp_public = false`**. |
| `description` | `text` | 1–300 karakter (Wajib) | Formulir Pemilik | Ringkasan profil usaha yang faktual & profesional. |
| `nu_affiliation` | `enum` | `WARGA_NU \| SIMPATISAN_NU \| MITRA_NON_NU` | Formulir Pemilik | Atribut keterkaitan dasar (backward compatible). |
| `institutional_affiliation` | `text` | `WARGA_NAHDLIYIN \| PENGURUS_NU \| BADAN_OTONOM \| LEMBAGA_NU \| PESANTREN \| KOPERASI_BMT \| MITRA_NON_NU` | Formulir Pemilik | Atribut resmi afiliasi kelembagaan NU (terpisah dari pemilik/pengelola). |
| `manager_role` | `text` | `PEMILIK_LANGSUNG \| PENGELOLA \| PENGURUS_LEMBAGA` | Formulir Pemilik | Membedakan pemilik langsung, pengelola harian, atau pengurus unit lembaga. |
| `institution_name` | `text` | Maks. 120 karakter (Opsional) | Formulir Pemilik | Nama pesantren / MWC / banom / lembaga / koperasi induk bila ada. |
| `business_scale` | `text` | `MIKRO \| KECIL \| MENENGAH \| BESAR \| STARTUP` | Formulir Pemilik | Mengacu **PP Nomor 7 Tahun 2021** (modal usaha/hasil penjualan tahunan). |
| `scale_basis` | `text` | Maks. 160 karakter (Opsional) | Formulir Pemilik | Dasar penetapan skala agar dapat dipertanggungjawabkan. |
| `products_summary` | `text` | Maks. 240 karakter (Opsional) | Formulir Pemilik | Daftar produk/jasa utama. |
| `production_capacity` | `text` | Maks. 120 karakter (Opsional) | Formulir Pemilik | Kapasitas/kisaran produksi per periode (bila relevan). |
| `target_market` | `text` | `LOKAL_DESA \| KABUPATEN_SIDOARJO \| JAWA_TIMUR \| NASIONAL \| EKSPOR` | Formulir Pemilik | Jangkauan pasar utama. |
| `employee_count_range` | `text` | `1_4 \| 5_19 \| 20_99 \| 100_PLUS` | Formulir Pemilik | Rentang jumlah tenaga kerja (**hanya tampil di publik jika `show_employee_public = true`**). |
| `legal_statuses` | `text[]` | Subset `NIB, PIRT, HALAL, BPOM, BADAN_HUKUM, BELUM_ADA` | Formulir Pemilik | Status pemenuhan legalitas (tanpa menampilkan nomor/file dokumen). |
| `partnership_needs` | `text[]` | Subset `BAHAN_BAKU, PEMASOK, DISTRIBUTOR, TENAGA_KERJA, PELATIHAN, PEMBIAYAAN, PEMASARAN_DIGITAL, CALON_MITRA` | Formulir Pemilik | Kebutuhan dan peluang kemitraan usaha. |
| `partnership_note` | `text` | Maks. 240 karakter (Opsional) | Formulir Pemilik | Detail singkat kebutuhan bahan baku/mitra. |
| `operational_hours` | `text` | Maks. 120 karakter (Opsional) | Formulir Pemilik | Jam & hari operasional. |
| `price_range` | `text` | Maks. 100 karakter (Opsional) | Formulir Pemilik | Rentang harga dalam Rupiah. |
| `served_events` | `text[]` | `Wisuda, Pengajian, Haul, Hajatan` | Formulir Pemilik | Layanan acara yang dilayani. |

### B. Data Internal, Privasi, Kepatuhan, & Kualitas Data (Admin & Pemilik Saja)

| Kolom / Tabel | Sifat Akses | Keterangan |
| --- | --- | --- |
| `business_private_docs.nib_number` | Privat (Pemilik & Admin saja) | Wajib 13 digit angka. Diblokir di halaman publik, ekspor CSV/XLSX, dan indeks RAG. |
| `business_private_docs.nib_document_path` | Privat (Signed URL maks 120-300 dtk) | Disimpan di bucket privat `business-private-docs`. |
| `show_whatsapp_public`, `show_employee_public` | Kontrol Privasi Pemilik | Mengatur keterbukaan nomor WhatsApp dan rentang tenaga kerja di halaman publik. |
| `consent_data_processing`, `consent_public_display`, `consent_accepted_at` | Kepatuhan UU No. 27/2022 | Bukti persetujuan pemrosesan data dan publikasi profil oleh pemilik usaha. |
| `is_simulation` | Penanda Kualitas Data | Menandai data contoh/simulasi agar **tidak tercampur** dalam metrik resmi PCNU/LPNU. |
| `last_data_confirmed_at` | Pemeliharaan Data Berkala | Timestamp konfirmasi keakuratan data terakhir oleh pemilik usaha. |
| `public.business_reports` | Pelaporan Warga/Pemilik -> Admin | Laporan usaha tutup, pindah, tidak aktif, koreksi data, atau duplikat. |

---

## 4. Kriteria Skala Usaha (Mengacu PP Nomor 7 Tahun 2021)

- **Rintisan / Startup** (`STARTUP`): Usaha tahap awal berbasis inovasi/digital atau rintisan baru yang sedang memvalidasi pasar.
- **Usaha Mikro** (`MIKRO`): Modal usaha maksimal Rp1 miliar (tidak termasuk tanah & bangunan tempat usaha) **atau** hasil penjualan tahunan maksimal Rp2 miliar.
- **Usaha Kecil** (`KECIL`): Modal usaha lebih dari Rp1 miliar s.d. Rp5 miliar **atau** hasil penjualan tahunan lebih dari Rp2 miliar s.d. Rp15 miliar.
- **Usaha Menengah** (`MENENGAH`): Modal usaha lebih dari Rp5 miliar s.d. Rp10 miliar **atau** hasil penjualan tahunan lebih dari Rp15 miliar s.d. Rp50 miliar.
- **Usaha Besar** (`BESAR`): Modal usaha lebih dari Rp10 miliar **atau** hasil penjualan tahunan lebih dari Rp50 miliar.
