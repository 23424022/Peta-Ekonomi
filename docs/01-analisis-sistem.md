# ANALISIS KEBUTUHAN & ARSITEKTUR AWAL — PETA USAHA NU SIDOARJO

| Atribut Dokumen | Keterangan |
| :--- | :--- |
| **Nama Proyek** | Platform Digital **PETA USAHA NU SIDOARJO** |
| **Mitra Kerja Sama** | PCNU Kabupaten Sidoarjo & LPNU (Lembaga Perekonomian Nahdlatul Ulama) |
| **Dokumen** | `docs/01-analisis-sistem.md` |
| **Versi / Status** | Versi 1.1 — *Disetujui / Final (Keputusan Tim Terkunci)* |
| **Referensi Utama** | `master_prompt.md` (Keputusan Sistem Final & Spesifikasi Tahap 1–7) |
| **Target Output** | Aplikasi Web Responsif (Next.js) + PWA + `.apk` Android (TWA / Bubblewrap) |

---

## Bab 1 — Pemahaman Ulang Proyek & Batasan Ruang Lingkup

### 1.1 Pemahaman Ulang Masalah dan Tujuan
Saat ini, pendataan usaha milik warga Nahdlatul Ulama (NU) di Kabupaten Sidoarjo masih berjalan secara konvensional menggunakan file Excel terpisah dan pencatatan buku di tingkat Cabang (PCNU), Kecamatan (MWC), hingga Ranting. Kondisi ini menyebabkan data tidak terpusat, sulit diaudit oleh PCNU/LPNU, dan belum memiliki visualisasi spasial. Akibatnya, warga NU maupun masyarakat umum kesulitan menemukan dan memberdayakan usaha milik sesama warga NU di sekitarnya.

Platform **PETA USAHA NU SIDOARJO** hadir sebagai sistem terintegrasi berbasis **Web Responsif (Next.js)** yang sekaligus dikemas sebagai **Progressive Web App (PWA)** dan **aplikasi Android `.apk` melalui Trusted Web Activity (TWA)**. Platform ini menyatukan empat pilar utama:
1. **Pendataan Mandiri Terstruktur** oleh pemilik usaha dengan alamat baku 18 kecamatan di Kabupaten Sidoarjo dan penentuan titik koordinat hybrid (*Google Maps Link Resolver + Pin-Drop Peta*).
2. **Kurasi & Verifikasi Berjenjang** oleh admin LPNU/PCNU lengkap dengan mekanisme revisi dan moderasi ulang (*re-verification*) agar kualitas data publik tetap terjaga.
3. **Peta Interaktif Publik** berbasis Leaflet + OpenStreetMap dengan filter bertingkat (*Kategori → Kecamatan → Desa*) serta sinkronisasi daftar usaha berbasis area pandang peta (*bounding box*).
4. **Komunikasi Internal Real-Time & Notifikasi Multi-Kanal** agar pengunjung dapat langsung menghubungi pemilik usaha di dalam platform tanpa bergantung penuh pada aplikasi pihak ketiga, disertai notifikasi In-App, Web Push, dan Transactional Email.

### 1.2 Batasan Ruang Lingkup (*Scope Boundaries*)

| Kategori | Cakupan Sistem | Penjelasan Teknis & Operasional |
| :--- | :--- | :--- |
| **Dalam Ruang Lingkup (*In-Scope*)** | Cakupan geografis Kabupaten Sidoarjo | Master wilayah mencakup 18 kecamatan dan seluruh desa/kelurahan di Kabupaten Sidoarjo. |
| **Dalam Ruang Lingkup (*In-Scope*)** | Pendataan mandiri oleh pemilik usaha | Pemilik mendaftar akun, mengisi formulir, mengunggah 1–3 foto, menentukan koordinat, dan melampirkan NIB (opsional/privat). |
| **Dalam Ruang Lingkup (*In-Scope*)** | Verifikasi & moderasi admin | Admin memeriksa kelayakan data/foto/koordinat dan mengubah status (`APPROVED`, `REVISION`, `REJECTED`, `INACTIVE`). |
| **Dalam Ruang Lingkup (*In-Scope*)** | Peta publik, detail usaha, & chat internal | Akses peta bebas tanpa login; login diperlukan untuk chat internal real-time dan pengelolaan usaha. |
| **Dalam Ruang Lingkup (*In-Scope*)** | Satu basis kode Web + PWA + TWA `.apk` | Next.js App Router responsif dengan *mobile-first ergonomics* (area sentuh minimal 44px, *bottom-sheet*, *safe-area*) dibungkus Bubblewrap CLI. |
| **Di Luar Ruang Lingkup (*Out-of-Scope*)** | Verifikasi keanggotaan resmi NU | Pernyataan afiliasi (`WARGA_NU`, `SIMPATISAN_NU`, `MITRA_NON_NU`) adalah deklarasi mandiri pemilik. Verifikasi data usaha bukan bukti keanggotaan organisasi. |
| **Di Luar Ruang Lingkup (*Out-of-Scope*)** | Manajemen organisasi & iuran anggota NU | Sistem tidak mengelola KARTANU, struktur pengurus MWC/Ranting, maupun koordinasi internal organisasi. |
| **Di Luar Ruang Lingkup (*Out-of-Scope*)** | Transaksi pembayaran / e-commerce | Tidak ada fitur keranjang belanja, *payment gateway*, atau perhitungan ongkos kirim. |
| **Di Luar Ruang Lingkup (*Out-of-Scope*)** | Sosialisasi lapangan & sensus penuh | Sosialisasi ke pelaku usaha adalah tugas LPNU; data saat demo adalah data contoh/prototipe fungsional. |

---

## Bab 2 — Analisis Masalah & Pemetaan Solusi Sistem

| No | Permasalahan Lapangan | Dampak Bisnis & Operasional | Solusi Teknis Platform | Indikator Keberhasilan Terukur |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Pendataan usaha masih memakai Excel dan buku tulis | Format kolom tidak seragam, rawan duplikasi, typo nama kecamatan/desa, dan sulit dicari. | Form digital dengan validasi skema ketat + dropdown master data `districts` dan `villages` Kabupaten Sidoarjo. | 0% typo nama kecamatan/desa pada seluruh data baru yang masuk. |
| 2 | Data tersebar di tingkat Cabang, MWC, dan Ranting | Tidak ada *single source of truth*; data antar tingkat sulit digabungkan dan rawan hilang. | Database PostgreSQL terpusat di Supabase dengan manajemen status verifikasi dan audit log terpadu. | Seluruh pengajuan terhimpun dalam satu basis data dengan riwayat verifikasi tercatat 100%. |
| 3 | Belum tersedia database usaha terintegrasi | Tidak bisa melacak jumlah usaha per kategori/kecamatan maupun mengekspor laporan rapi. | Dashboard Admin dengan agregasi statistik real-time serta fitur ekspor ke **CSV / Excel**. | Admin dapat menarik laporan terfilter per status/wilayah dalam waktu di bawah 5 detik. |
| 4 | PCNU kesulitan memperoleh gambaran usaha menyeluruh | Pengambilan keputusan program pemberdayaan ekonomi LPNU tidak berbasis data aktual. | Grafik ringkasan status (`PENDING`, `APPROVED`, `REVISION`, `REJECTED`), kategori teratas, dan sebaran kecamatan. | Dashboard statistik menampilkan angka real-time sinkron dengan database. |
| 5 | Lokasi usaha belum divisualisasikan pada peta digital | Calon pembeli tidak tahu usaha terdekat di wilayahnya dan sulit menuju lokasi. | Peta interaktif **Leaflet + OSM** dengan custom marker per kategori, *MarkerCluster*, dan sinkronisasi *bounding box*. | Hanya usaha `APPROVED` yang muncul di peta dan daftar kartu otomatis mengikuti area peta. |
| 6 | Warga NU sulit menemukan dan menghubungi sesama pelaku usaha NU | Perputaran ekonomi internal warga NU kurang optimal; potensi transaksi terlewat. | Pencarian publik tanpa login + halaman detail lengkap + **Direct Chat Internal Real-Time** & notifikasi multi-kanal. | Pengunjung dapat mencari usaha, melihat detail, dan mengirim pesan chat kurang dari 3 langkah setelah login. |

---

## Bab 3 — Identifikasi Aktor & Matriks Hak Akses (RBAC)

Sistem membedakan empat tingkat akses: **Pengunjung Publik (Anonim)**, **User Terautentikasi (`USER`)**, **Pemilik Usaha (`PEMILIK_USAHA`)**, dan **Admin (`ADMIN`)**.

### 3.1 Deskripsi Aktor
1. **Pengunjung Publik (Anonim):** Masyarakat umum atau warga NU yang membuka web/APK tanpa login untuk menjelajahi peta dan detail usaha yang sudah disetujui (`APPROVED`).
2. **User Terautentikasi (`USER`):** Pengguna yang telah mendaftar/login via Email/Password atau Google OAuth. Role `USER` adalah role bawaan (*default*) seluruh pendaftar baru untuk memulai chat dengan pemilik usaha.
3. **Pemilik Usaha (`PEMILIK_USAHA`):** Pengguna yang mendaftarkan usaha pertamanya (atau memilih opsi menjadi pemilik usaha saat onboarding). Pemilik wajib memiliki nomor WhatsApp valid sebelum mengajukan usaha dan hanya berhak mengelola usaha miliknya sendiri.
4. **Admin (`ADMIN`):** Pengurus/operator yang ditunjuk PCNU/LPNU dengan otoritas memverifikasi pengajuan usaha, melihat dokumen NIB privat, mengelola kategori/pengguna, melihat log audit, dan mengekspor laporan.

### 3.2 Matriks Hak Akses (RBAC Matrix)

| Fitur / Sumber Daya | Publik (Anonim) | `USER` | `PEMILIK_USAHA` | `ADMIN` |
| :--- | :---: | :---: | :---: | :---: |
| Membuka Homepage, Peta Interaktif, & Filter Wilayah/Kategori | Ya | Ya | Ya | Ya |
| Melihat Daftar & Detail Usaha berstatus `APPROVED` | Ya | Ya | Ya | Ya |
| Melihat Usaha berstatus `PENDING` / `REVISION` / `REJECTED` / `INACTIVE` | Tidak | Tidak | Hanya milik sendiri | Semua |
| Melihat / Mengunduh Dokumen NIB (Privat) | Tidak | Tidak | Hanya milik sendiri | Semua |
| Registrasi & Login (Email/Password atau Google OAuth) | Ya | - | - | - |
| Melengkapi Profil & Nomor WhatsApp Wajib | Tidak | Ya (milik sendiri) | Ya (milik sendiri) | Ya (milik sendiri) |
| Memulai & Membalas Chat Internal (terkait usaha) | Tidak | Ya (milik sendiri) | Ya (milik sendiri) | Hanya jika terlibat |
| Mendaftarkan Usaha Baru (`PENDING`) | Tidak | Auto-upgrade ke Pemilik | Ya | Ya (atau CRUD langsung) |
| Mengedit / Menghapus Usaha | Tidak | Tidak | Hanya milik sendiri | Semua |
| Verifikasi Usaha (`APPROVED` / `REVISION` / `REJECTED` / `INACTIVE`) | Tidak | Tidak | Tidak | Ya |
| CRUD Master Kategori (`categories`) | Tidak | Tidak | Tidak | Ya |
| Manajemen Akun Pengguna (`users`) | Tidak | Tidak | Tidak | Ya |
| Melihat Audit Log (`verification_logs` & `activity_logs`) | Tidak | Tidak | Tidak | Ya |
| Export Laporan Data Usaha (CSV / Excel) | Tidak | Tidak | Tidak | Ya |

### 3.3 Catatan Keamanan Kritis RBAC (Wajib Diterapkan)
Sebagai standar arsitektur keamanan, pembagian peran **tidak boleh hanya berupa penyembunyian tombol di UI**:
1. **Penegakan Tiga Lapis (*Defense in Depth*):**
   - *Lapis Frontend:* Menyembunyikan menu sesuai role untuk kenyamanan navigasi.
   - *Lapis Backend (Next.js Middleware / API Routes / Server Actions):* Memvalidasi sesi JWT Supabase, memeriksa role dan kepemilikan resource sebelum memproses logika bisnis.
   - *Lapis Database (PostgreSQL Row Level Security / RLS):* Menjadi benteng final sehingga query langsung lewat REST/Realtime SDK Supabase sekalipun tetap tertolak jika melanggar hak akses.
2. **Anti-Privilege Escalation pada Kolom `users.role`:**
   - Pengguna `USER` atau `PEMILIK_USAHA` **dilarang keras** mengubah kolom `role` miliknya sendiri melalui endpoint update profil atau client Supabase.
   - Perubahan dari `USER` menjadi `PEMILIK_USAHA` hanya boleh dieksekusi oleh fungsi server terpercaya atau *database trigger* ketika pendaftaran usaha pertama berhasil divalidasi (serta memastikan `whatsapp_number` sudah terisi).
   - Role `ADMIN` tidak dapat dipilih melalui halaman registrasi publik dan hanya diberikan melalui seeding awal atau manajemen akun oleh `ADMIN` lain di backend.

---

## Bab 4 — Daftar Kebutuhan Fungsional (Terstruktur per Modul)

### 4.1 Modul Halaman Publik (`FR-PUB`)
- **FR-PUB-01:** Menampilkan *Floating Glass Top Navbar* dengan identitas platform **Peta Usaha NU Sidoarjo**, navigasi ke Peta, Tentang/Alur, Masuk/Daftar, atau pintasan Dashboard sesuai status login.
- **FR-PUB-02:** Menampilkan Hero Section dengan pesan nilai PCNU/LPNU Sidoarjo dan tombol CTA utama menuju Peta Interaktif.
- **FR-PUB-03:** Menampilkan statistik jumlah usaha terverifikasi (`APPROVED`), jumlah kategori, dan jumlah kecamatan yang memiliki usaha terdaftar secara dinamis dari database.
- **FR-PUB-04:** Menampilkan daftar kategori populer (dapat diklik untuk langsung membuka peta terfilter kategori tersebut) serta rekomendasi usaha terverifikasi.
- **FR-PUB-05:** Menampilkan penjelasan alur pendataan/verifikasi dan manfaat platform bagi warga NU, diikuti Footer informatif.

### 4.2 Modul Peta Interaktif (`FR-MAP`)
- **FR-MAP-01:** Menampilkan peta interaktif berbasis **Leaflet + OpenStreetMap** (atau tile ringan kompatibel) yang memuat **hanya** usaha berstatus `APPROVED`.
- **FR-MAP-02:** Menampilkan marker kustom (warna dan ikon sesuai master `categories`) serta menggabungkan marker berdekatan menggunakan **MarkerCluster**.
- **FR-MAP-03:** Menampilkan popup ringkas saat marker diklik (nama usaha, kategori, kecamatan/desa, foto thumbnail, tombol menuju Halaman Detail Usaha).
- **FR-MAP-04:** Menyediakan pencarian berdasarkan nama usaha (*debounced search*).
- **FR-MAP-05:** Menyediakan filter bertingkat: **Kategori**, **Kecamatan** (18 kecamatan Sidoarjo), dan **Desa/Kelurahan** (otomatis terfilter sesuai kecamatan terpilih dari master data).
- **FR-MAP-06:** Menyinkronkan daftar kartu usaha di panel samping/bawah agar selalu merefleksikan usaha yang berada di dalam area peta yang sedang dilihat (*bounding box*) serta cocok dengan filter aktif.
- **FR-MAP-07:** Menyediakan tombol **"Kembali ke Pusat Sidoarjo"** dan tombol **"Reset Filter"**.
- **FR-MAP-08:** Pada desktop, panel filter & daftar usaha menggunakan *Collapsible Glass Drawer* (dapat dibuka-tutup); pada mobile/APK, otomatis menjadi *Bottom Sheet* yang nyaman digeser.

### 4.3 Modul Halaman Detail Usaha (`FR-DET`)
- **FR-DET-01:** Menampilkan seluruh informasi wajib publik: nama usaha, nama pemilik, kategori, alamat terstruktur lengkap, koordinat (disertai tautan petunjuk arah eksternal), deskripsi (maks 300 karakter), pernyataan afiliasi NU, dan status verifikasi.
- **FR-DET-02:** Menampilkan galeri 1–3 foto usaha dengan pratinjau ukuran penuh yang ringan.
- **FR-DET-03:** Menampilkan data opsional (nomor WhatsApp yang diformat rapi, jam operasional, kisaran harga, tautan media sosial/Google Maps, serta badge jenis acara NU yang dilayani: `Wisuda`, `Pengajian`, `Haul`, `Hajatan`) **hanya jika diisi oleh pemilik**.
- **FR-DET-04:** **Menyembunyikan secara mutlak** informasi NIB maupun file dokumen izin usaha dari halaman publik dan respons API publik.
- **FR-DET-05:** Menyediakan tombol **"Chat Pemilik Usaha"** yang membuka atau melanjutkan percakapan di dalam platform (mengarahkan ke login terlebih dahulu jika pengunjung belum masuk, lalu kembali ke konteks usaha tersebut).

### 4.4 Modul Autentikasi & Onboarding Profil (`FR-AUTH`)
- **FR-AUTH-01:** Mendukung registrasi dan login menggunakan **Email/Password** serta **Google OAuth** melalui **Supabase Authentication**.
- **FR-AUTH-02:** Menetapkan role default `USER` untuk setiap akun baru dan menyinkronkan metadata ke tabel `public.users`.
- **FR-AUTH-03:** Mewajibkan pengguna (khususnya pendaftar Google OAuth yang belum memiliki nomor WA) untuk mengisi dan memvalidasi format nomor WhatsApp Indonesia (`08...` atau `+62...`) pada profil sebelum dapat mengajukan pendaftaran usaha.
- **FR-AUTH-04:** Menaikkan role pengguna secara terkontrol dari `USER` menjadi `PEMILIK_USAHA` saat mengajukan usaha pertamanya (atau saat memilih jalur pemilik usaha pada alur onboarding).

### 4.5 Modul Dashboard Pemilik Usaha (`FR-OWN`)
- **FR-OWN-01:** Menampilkan *Collapsible Glass Sidebar* khusus Pemilik Usaha (Ringkasan Usaha, Daftar Usaha Saya, Tambah Usaha Baru, Pesan Masuk dengan badge belum dibaca, Pengaturan Profil & Akun, tautan cepat "Lihat Peta Publik").
- **FR-OWN-02:** Menampilkan ringkasan status seluruh usaha milik pengguna (`PENDING`, `APPROVED`, `REVISION`, `REJECTED`, `INACTIVE`) beserta catatan revisi/alasan penolakan dari admin secara jelas.
- **FR-OWN-03:** Menyediakan form tambah dan edit usaha yang memisahkan **9 Data Wajib** dan **5 Data Opsional**, lengkap dengan validasi sisi klien dan server.
- **FR-OWN-04:** Menyediakan unggah 1–3 foto usaha (JPG/PNG/WebP, maks 2MB per file) ke bucket publik dan unggah opsional dokumen/nomor NIB ke bucket privat.
- **FR-OWN-05:** Menyediakan input alamat terstruktur (dropdown Kecamatan & Desa Sidoarjo) dan **penentuan lokasi hybrid**: input link Google Maps (termasuk shortlink `maps.app.goo.gl`) yang diekstrak koordinatnya oleh backend + *pin-drop* interaktif di peta mini untuk penempatan/koreksi presisi.
- **FR-OWN-06:** Menampilkan peringatan eksplisit saat pemilik hendak mengubah data krusial pada usaha berstatus `APPROVED` bahwa status usaha akan kembali ke `PENDING` untuk moderasi ulang.
- **FR-OWN-07:** Menyediakan daftar kotak masuk percakapan dari calon pembeli/pengguna yang terikat pada usaha terkait.

### 4.6 Modul Dashboard Admin (`FR-ADM`)
- **FR-ADM-01:** Menampilkan *Collapsible Glass Sidebar* khusus Admin (Dashboard Statistik, Antrean Verifikasi dengan badge jumlah `PENDING`, Semua Data Usaha, Master Kategori, Manajemen Pengguna, Riwayat Aktivitas, Export Laporan, tautan cepat "Lihat Peta Publik").
- **FR-ADM-02:** Menampilkan statistik agregat keseluruhan usaha per status dan jumlah pemilik usaha terdaftar.
- **FR-ADM-03:** Menampilkan antrean pengajuan terbaru dan halaman detail pemeriksaan pengajuan, termasuk pratinjau dokumen NIB privat via *Signed URL* berbatas waktu.
- **FR-ADM-04:** Menyediakan aksi verifikasi: **Setujui (`APPROVED`)**, **Minta Revisi (`REVISION` — wajib isi catatan)**, **Tolak (`REJECTED` — wajib isi alasan)**, dan **Nonaktifkan (`INACTIVE`)**. Setiap perubahan status wajib tersimpan ke `verification_logs`.
- **FR-ADM-05:** Menyediakan CRUD penuh data usaha (tanpa menurunkan status publik saat admin melakukan koreksi langsung) dan CRUD master `categories` (nama, slug, ikon, warna marker, status aktif).
- **FR-ADM-06:** Menyediakan pengelolaan akun pengguna (lihat daftar user, filter role, status aktif/nonaktif akun jika melanggar) dan penelusuran riwayat `activity_logs`.
- **FR-ADM-07:** Menyediakan fitur **Export Data Usaha** ke format **CSV** dan **Excel (.xlsx)** dengan filter status/kecamatan/kategori, tanpa mengekspos dokumen NIB ke export non-otorisasi jika tidak diperlukan.

### 4.7 Modul Internal Chat Real-Time (`FR-CHAT`)
- **FR-CHAT-01:** Mengelompokkan ruang percakapan unik per pasangan usaha dan pembeli (`business_id`, `buyer_id`). Pemilik usaha tidak dapat membuka chat ke usahanya sendiri.
- **FR-CHAT-02:** Mengirim dan menerima pesan secara real-time via **Supabase Realtime**, menampilkan *timestamp* dan indikator status terbaca (*read receipt* / `is_read`).
- **FR-CHAT-03:** Menolak pesan kosong atau melebihi **500 karakter** serta melakukan sanitasi konten teks untuk mencegah injeksi XSS.
- **FR-CHAT-04:** Menerapkan *rate-limiting* server-side: maksimal **5 pesan berturut-turut per menit** sebelum mendapat balasan dari lawan bicara (mencegah spam).
- **FR-CHAT-05:** Menjamin isolasi penuh via RLS: hanya `buyer_id` dan pemilik usaha (`businesses.owner_id`) yang dapat membaca atau mengirim pesan di percakapan tersebut.

### 4.8 Modul Notifikasi Multi-Kanal (`FR-NOTIF`)
- **FR-NOTIF-01 (In-App):** Menyimpan notifikasi pada tabel `notifications` dengan status baca (`is_read`) dan badge jumlah belum dibaca di navbar/sidebar.
- **FR-NOTIF-02 (Web Push):** Mengelola izin berlangganan notifikasi browser (`push_subscriptions`) menggunakan kunci VAPID melalui Service Worker PWA/TWA agar notifikasi muncul di tray Android/Desktop.
- **FR-NOTIF-03 (Transactional Email):** Mengirim email melalui API Route Next.js menggunakan **Resend** atau **Brevo** pada kejadian wajib.
- **FR-NOTIF-04 (Pemicu & Cooldown):**
  - Pengajuan usaha berhasil masuk (`PENDING`) → notifikasi ke pemilik (konfirmasi) & admin.
  - Perubahan status verifikasi (`APPROVED`, `REVISION` + catatan perbaikan, `REJECTED` + alasan) → notifikasi ke pemilik usaha melalui In-App, Web Push, dan Email.
  - Pesan chat baru masuk → notifikasi In-App & Web Push; pengiriman Email dikenai **jeda cooldown** (misalnya 15 menit per percakapan) agar kotak masuk email penerima tidak dibanjiri notifikasi setiap satu baris chat.

### 4.9 Modul PWA & Wrapper Android TWA (`FR-PWA`)
- **FR-PWA-01:** Menyediakan `manifest.json` lengkap (nama aplikasi, *short_name*, ikon maskable berbagai ukuran, *theme_color* `#1F6E55`, *background_color* `#F7FAF8`, *display: standalone*).
- **FR-PWA-02:** Menyediakan Service Worker yang menangani *caching* aset statis aman dan listener `push` + `notificationclick` untuk membuka halaman terkait (misalnya ruang chat atau detail usaha).
- **FR-PWA-03:** Menyediakan berkas verifikasi domain `public/.well-known/assetlinks.json` dengan SHA-256 *fingerprint* keystore Android agar aplikasi TWA berjalan layar penuh tanpa bilah alamat browser.

---

## Bab 5 — Daftar Kebutuhan Nonfungsional (NFR)

### 5.1 Keamanan (`NFR-SEC`)
- **NFR-SEC-01:** Tidak ada penyimpanan password dalam bentuk *plaintext*; seluruh kredensial dikelola Supabase Auth.
- **NFR-SEC-02:** Seluruh tabel `public` wajib mengaktifkan **Row Level Security (RLS)** dengan kebijakan *default-deny*.
- **NFR-SEC-03:** Dokumen NIB disimpan di bucket Storage privat dan tidak pernah terekspos pada endpoint/query publik; akses admin/pemilik hanya melalui *Signed URL* berdurasi singkat (misal 60–300 detik).
- **NFR-SEC-04:** Endpoint ekstraksi link Google Maps wajib menerapkan proteksi **Anti-SSRF** (hanya menerima host allowlist `maps.google.com`, `www.google.com`, `goo.gl`, `maps.app.goo.gl`, membatasi jumlah redirect maksimal 5, timeout maksimal 5 detik, memblokir IP privat/lokal, dan memvalidasi hasil koordinat berada dalam batas wilayah wajar Kabupaten Sidoarjo/sekitarnya).
- **NFR-SEC-05:** `SUPABASE_SERVICE_ROLE_KEY`, kunci privat VAPID, dan API Key Email dilarang keras memiliki awalan `NEXT_PUBLIC_` maupun dikirim ke browser.
- **NFR-SEC-06:** Seluruh trafik produksi wajib berjalan melalui **HTTPS** (persyaratan mutlak Google OAuth, Web Push, Geolocation API, dan TWA).

### 5.2 Performa & Efisiensi (`NFR-PERF`)
- **NFR-PERF-01:** Halaman publik (Homepage, Detail Usaha) memanfaatkan Next.js **Server Components** untuk meminimalkan ukuran bundle JavaScript di klien.
- **NFR-PERF-02:** Komponen peta Leaflet dimuat menggunakan `next/dynamic` dengan `{ ssr: false }` agar tidak memblokir *First Contentful Paint* dan tidak error pada saat SSR.
- **NFR-PERF-03:** Foto usaha divalidasi/dikompresi di klien sebelum diunggah (maksimal 2MB per file) dan disajikan menggunakan optimasi gambar yang ringan untuk jaringan seluler.
- **NFR-PERF-04:** Pencarian usaha berdasarkan area pandang peta (*bounding box*) didukung indeks komposit PostgreSQL pada `(status, latitude, longitude)` agar waktu respons query API berada di bawah **300 ms** untuk skala ribuan usaha.

### 5.3 Kegunaan & Estetika UI/UX (`NFR-UX`)
- **NFR-UX-01:** Menerapkan sistem desain **Clean Liquid Glass & Muted Emerald/Sage Green** (`#1F6E55` primary, `#4A8B71` secondary, `#EDF6F2` soft tint, `#F7FAF8` canvas, `#1E293B` / `#475569` tipografi).
- **NFR-UX-02:** Memenuhi prinsip *mobile-first ergonomics*: setiap elemen interaktif memiliki area sentuh minimal **44×44 px**, memperhitungkan `env(safe-area-inset-*)`, dan menjaga jarak nyaman di layar 375px maupun 1440px.
- **NFR-UX-03:** Setiap halaman wajib menyediakan *Loading State* (skeleton), *Empty State* informatif, *Error State* yang dapat dicoba ulang, *Toast Notification*, dialog konfirmasi sebelum menghapus/menolak data, navigasi keyboard (fokus terlihat), dan **nol tombol dekoratif tanpa fungsi**.
- **NFR-UX-04 (Ketentuan Bahasa):** Seluruh dokumen analisis (`docs/`), penjelasan arsitektur, Artifact rencana kerja, serta teks antarmuka aplikasi (label UI, tombol, pesan validasi, dan template email notifikasi) wajib menggunakan **Bahasa Indonesia** yang jelas dan profesional. Bahasa Inggris digunakan **hanya** untuk penamaan teknis di dalam kode (nama tabel, kolom database, variabel, fungsi, komponen, dan route API).

### 5.4 Reliabilitas & Kemudahan Pemeliharaan (`NFR-REL`)
- **NFR-REL-01:** Seluruh perubahan struktur database dicatat sebagai file migrasi SQL terurut di `supabase/migrations/`.
- **NFR-REL-02:** Proyek menggunakan TypeScript mode ketat (`npx tsc --noEmit`) dan linter (`npm run lint`) tanpa error sebelum integrasi ke branch utama.
- **NFR-REL-03:** Setiap aksi verifikasi dan perubahan sensitif tercatat di `verification_logs` dan `activity_logs` sehingga dapat diaudit oleh pengurus PCNU/LPNU.

---

## Bab 6 — Usulan Arsitektur Sistem

### 6.1 Diagram Arsitektur Sistem

```mermaid
flowchart TB
    subgraph ClientLayer["Lapis Klien (Satu Basis Kode Responsif)"]
        DesktopWeb["Browser Desktop & Laptop"]
        MobilePWA["Browser Mobile (PWA Installable)"]
        AndroidTWA["Aplikasi Android .apk (TWA Bubblewrap)"]
    end

    subgraph NextApp["Next.js App Router (Vercel HTTPS)"]
        PublicPages["Halaman Publik RSC (Homepage, Detail)"]
        MapIsland["Komponen Peta Client (Leaflet + MarkerCluster)"]
        DashboardUI["Dashboard Pemilik & Admin (Collapsible Glass Sidebar)"]
        ApiLayer["Next.js API Routes & Server Actions"]
        ServiceWorker["Service Worker PWA (Cache + Push Listener)"]
    end

    subgraph SupabasePlatform["Supabase Backend Platform"]
        SupaAuth["Supabase Auth (Email/Password + Google OAuth)"]
        SupaDB["PostgreSQL + RLS + Triggers"]
        SupaRealtime["Supabase Realtime (Chat & Status)"]
        SupaPubStorage["Storage Publik (Foto Usaha)"]
        SupaPrivStorage["Storage Privat (Dokumen NIB)"]
    end

    subgraph ExternalServices["Layanan Eksternal"]
        MapTiles["OpenStreetMap / Carto Tile Server"]
        GMapsResolver["Google Maps URL / Shortlink Target"]
        EmailProvider["Resend / Brevo Email API"]
        PushService["Web Push Service (FCM / Mozilla VAPID)"]
    end

    DesktopWeb --> PublicPages
    DesktopWeb --> MapIsland
    MobilePWA --> ServiceWorker
    AndroidTWA --> ServiceWorker
    ServiceWorker --> DashboardUI
    PublicPages --> SupaDB
    MapIsland --> ApiLayer
    MapIsland --> MapTiles
    DashboardUI --> ApiLayer
    DashboardUI --> SupaRealtime
    ApiLayer --> SupaAuth
    ApiLayer --> SupaDB
    ApiLayer --> SupaPubStorage
    ApiLayer --> SupaPrivStorage
    ApiLayer --> GMapsResolver
    ApiLayer --> EmailProvider
    ApiLayer --> PushService
    PushService --> ServiceWorker
```

### 6.2 Pemilihan Stack Teknologi & Justifikasi

| Komponen | Teknologi Terpilih | Alasan Teknis |
| :--- | :--- | :--- |
| **Framework Web & API** | Next.js (App Router) + TypeScript | Mendukung SSR/RSC untuk SEO direktori usaha, API Routes aman di server untuk logika rahasia, serta kompatibel dengan deployment Vercel. |
| **Styling & Design System** | Tailwind CSS | Memudahkan implementasi token warna *Muted Emerald/Sage* dan utilitas *Liquid Glass* (`backdrop-blur-md`, opacity layer) yang konsisten di mobile dan desktop. |
| **Database, Auth, Storage, Realtime** | Supabase (PostgreSQL, Auth, Storage, Realtime) | Satu platform terpadu sesuai keputusan final (tidak memakai Better-Auth). Mendukung RLS di tingkat database, Google OAuth bawaan, dan WebSocket Realtime untuk chat. |
| **Peta Interaktif** | Leaflet + React-Leaflet + MarkerCluster | Ringan, gratis tanpa tagihan kuota API komersial per pemuatan peta seperti Google Maps JS SDK, dan nyaman di perangkat Android kelas menengah. |
| **Email Transaksional** | Resend atau Brevo | API sederhana untuk mengirim email status verifikasi dan notifikasi chat melalui Next.js API Route. |
| **Notifikasi Push & Mobile** | Web Push (`web-push` VAPID) + PWA + Bubblewrap TWA | Memungkinkan notifikasi muncul di tray HP tanpa membangun aplikasi native terpisah (React Native/Flutter). |
| **Hosting** | Vercel (HTTPS) | Dukungan native untuk Next.js App Router, sertifikat SSL otomatis untuk TWA & Google OAuth, serta preview deployment per Pull Request. |

### 6.3 Catatan & Koreksi Arsitek (Peran Dosen Pembimbing)
Sebagai analisis kritis agar tidak terjadi kesalahan rancangan di tahap implementasi:
1. **Koreksi Isolasi NIB (Masalah RLS Tingkat Baris vs Kolom):**
   - PostgreSQL RLS bekerja pada level **baris (*row-level*)**, bukan kolom. Jika nomor/file NIB diletakkan di dalam tabel `businesses` lalu publik diberi izin `SELECT` pada baris berstatus `APPROVED`, kelalaian pemanggilan `.select('*')` di kode frontend/API dapat membocorkan data NIB ke jaringan publik.
   - **Solusi Arsitektur:** Pisahkan kolom privat (`nib_number`, `nib_document_path`, `nib_uploaded_at`) ke tabel terpisah `business_private_docs` berelasi `1:1` dengan `businesses`. Tabel tersebut diberi kebijakan RLS super ketat (hanya `owner_id` usaha bersangkutan dan `ADMIN` yang boleh `SELECT`).
2. **Keamanan Ekstraksi Link Google Maps:**
   - Proses membuka shortlink `maps.app.goo.gl` harus dilakukan di **server (API Route)**, bukan di browser (karena kendala CORS), dan wajib dilindungi *allowlist domain*, batas redirect, serta pengecekan rentang koordinat Sidoarjo agar tidak disalahgunakan sebagai celah *Server-Side Request Forgery (SSRF)*.
3. **Indeks Geografis B-Tree vs PostGIS:**
   - Untuk kebutuhan peta skala kabupaten (filter berdasarkan `status = 'APPROVED'`, `district_id`, `village_id`, dan *bounding box* `lat BETWEEN minLat AND maxLat AND lng BETWEEN minLng AND maxLng`), indeks komposit PostgreSQL standar `(status, latitude, longitude)` sudah sangat cepat, hemat memori, dan lebih mudah diintegrasikan dengan TypeScript dibanding mengaktifkan ekstensi PostGIS yang rumit untuk tipe data geometri.
4. **Pemilihan Provider Email (Resend vs Brevo):**
   - **Resend** pada paket gratis mewajibkan kepemilikan domain kustom terverifikasi DNS untuk mengirim email ke pengguna lain (jika belum punya domain, Resend hanya mengizinkan kirim ke alamat email pemilik akun). Sebaliknya, **Brevo** mengizinkan pengiriman dengan verifikasi alamat pengirim tunggal (*single sender*) meskipun memakai domain Vercel. Keputusan ini perlu dikonfirmasi tim sebelum Tahap 4.

---

## Bab 7 — Alur Kerja Pengajuan, Moderasi Ulang (*Re-verification*), & Verifikasi Usaha

### 7.1 Diagram Transisi Status Usaha

```mermaid
stateDiagram-v2
    [*] --> PENDING : "Pemilik ajukan usaha baru"
    PENDING --> APPROVED : "Admin setujui (log wajib)"
    PENDING --> REVISION : "Admin minta revisi (catatan wajib)"
    PENDING --> REJECTED : "Admin tolak (alasan wajib)"
    REVISION --> PENDING : "Pemilik kirim ulang perbaikan"
    APPROVED --> PENDING : "Pemilik ubah data krusial (auto trigger)"
    APPROVED --> INACTIVE : "Admin atau Pemilik nonaktifkan"
    INACTIVE --> PENDING : "Pemilik ajukan aktivasi ulang"
    REJECTED --> [*] : "Arsip penolakan"
```

### 7.2 Diagram Alur Kerja End-to-End (Pengajuan, Verifikasi, & Moderasi Ulang)

```mermaid
flowchart TD
    Start(["User Login (Email atau Google OAuth)"]) --> CheckWA{"Nomor WhatsApp terisi?"}
    CheckWA -- Tidak --> FillWA["Lengkapi Nomor WA di Profil"]
    FillWA --> FillForm
    CheckWA -- Ya --> FillForm["Isi Data Usaha + Lokasi Hybrid + Upload 1-3 Foto"]
    FillForm --> Submit["Simpan Usaha (Status PENDING) + Upgrade Role ke PEMILIK_USAHA"]
    Submit --> LogPending["Catat verification_logs + Kirim Notif ke Pemilik & Admin"]
    LogPending --> AdminReview{"Pemeriksaan oleh Admin"}

    AdminReview -- Setujui --> SetApproved["Status menjadi APPROVED + Tampil di Peta Publik"]
    AdminReview -- Minta Revisi --> SetRevision["Status menjadi REVISION + Simpan Catatan Wajib"]
    AdminReview -- Tolak --> SetRejected["Status menjadi REJECTED + Simpan Alasan Wajib"]

    SetRevision --> NotifyRev["Kirim Notif In-App, Push, Email ke Pemilik"]
    NotifyRev --> OwnerFix["Pemilik Perbaiki Data & Kirim Ulang"]
    OwnerFix --> Submit

    SetApproved --> NotifyApp["Kirim Notif Disetujui ke Pemilik"]
    NotifyApp --> OwnerEdit{"Pemilik mengedit usaha APPROVED?"}
    OwnerEdit -- Ubah Data Minor --> DirectUpdate["Simpan Langsung (Tetap APPROVED)"]
    OwnerEdit -- Ubah Data Krusial --> AutoPending["Trigger DB: Status Kembali PENDING + Catat Log"]
    AutoPending --> AdminReview
```

### 7.3 Aturan Pemisahan Perubahan Data Krusial vs Minor (Moderasi Ulang)

| Kategori Perubahan | Field / Tabel yang Diubah | Dampak pada Status `APPROVED` (Jika Diedit Pemilik) | Dampak Jika Diedit Admin |
| :--- | :--- | :--- | :--- |
| **Data Krusial (Wajib Moderasi Ulang)** | `name`, `category_id`, `address_street`, `district_id`, `village_id`, `latitude`, `longitude`, `description`, `whatsapp_number`, dan penambahan/penggantian/penghapusan di `business_photos` | Otomatis turun kembali menjadi `PENDING` + tercatat di `verification_logs` | Tetap `APPROVED` (admin langsung mengoreksi data terpublikasi) |
| **Data Minor (Langsung Tayang)** | `owner_name`, `operational_hours`, `price_range`, `social_media_links`, `google_maps_url`, `served_events` | Langsung diperbarui tanpa menurunkan status `APPROVED` | Langsung diperbarui |

**Catatan Implementasi Transaksi Pengajuan Baru:**
Karena sebuah usaha wajib memiliki **minimal 1 foto** (maksimal 3 foto), proses pembuatan usaha di backend harus dilakukan dengan urutan yang aman: (1) unggah file foto ke bucket sementara/folder user di Storage publik, (2) panggil transaksi pembuatan record `businesses` + `business_photos` sekaligus (atau via RPC PostgreSQL), sehingga tidak pernah ada usaha berstatus `PENDING` atau `APPROVED` yang tidak memiliki foto di database. Jika insert database gagal, file foto yang baru diunggah langsung dibersihkan (*rollback storage*).

---

## Bab 8 — Rancangan Skema Entitas Database Awal & Relasinya

### 8.1 Diagram Konseptual Entitas (ERD Awal)

```mermaid
erDiagram
    users ||--o{ businesses : "memiliki (owner_id)"
    districts ||--o{ villages : "membawahi"
    districts ||--o{ businesses : "lokasi kecamatan"
    villages ||--o{ businesses : "lokasi desa"
    categories ||--o{ businesses : "mengelompokkan"

    businesses ||--|| business_private_docs : "dokumen NIB privat"
    businesses ||--o{ business_photos : "memiliki 1-3 foto"
    businesses ||--o{ verification_logs : "riwayat status"
    businesses ||--o{ conversations : "konteks chat"

    users ||--o{ conversations : "sebagai pembeli (buyer_id)"
    conversations ||--o{ messages : "berisi pesan"
    users ||--o{ messages : "pengirim (sender_id)"

    users ||--o{ verification_logs : "verifikator (admin_id)"
    users ||--o{ notifications : "penerima"
    users ||--o{ push_subscriptions : "perangkat push"
    users ||--o{ activity_logs : "pelaku aktivitas"
```

### 8.2 Ringkasan Entitas Inti (12 Entitas Wajib + 1 Entitas Isolasi NIB)

| No | Nama Tabel | Fungsi Utama | Relasi & Foreign Key | Aturan Penting & Constraint Awal |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `users` | Profil aplikasi terhubung `auth.users` | PK `id` → FK ke `auth.users(id)` `ON DELETE CASCADE` | Menyimpan `full_name`, `whatsapp_number`, `role` (`USER` / `PEMILIK_USAHA` / `ADMIN`), `avatar_url`, `is_active`. |
| 2 | `districts` | Master 18 kecamatan di Kabupaten Sidoarjo | PK `id` (UUID/kode) | Nama unik; bersifat *read-only* untuk publik. |
| 3 | `villages` | Master desa/kelurahan per kecamatan Sidoarjo | FK `district_id` → `districts(id)` `ON DELETE RESTRICT` | Komposit `(district_id, name)` unik; mendukung dropdown bertingkat. |
| 4 | `categories` | Master kategori usaha + warna & ikon marker | PK `id` | `name` dan `slug` unik; `marker_color` hex; `icon_name`; `is_active`. |
| 5 | `businesses` | Data inti usaha (publik & status verifikasi) | FK `owner_id` → `users`, `category_id` → `categories`, `district_id` → `districts`, `village_id` → `villages` | `latitude`, `longitude` (`NUMERIC(10,7)`); `status` enum 5 nilai; `nu_affiliation` enum 3 nilai; `description` ≤ 300 karakter. |
| 6 | `business_private_docs` | **Usulan Isolasi NIB** (1:1 privat) | PK/FK `business_id` → `businesses(id)` `ON DELETE CASCADE` | Menyimpan `nib_number` & `nib_document_path`. RLS hanya izinkan pemilik usaha & admin; terpisah 100% dari query publik `businesses`. |
| 7 | `business_photos` | Foto usaha (1 s.d. 3 foto per usaha) | FK `business_id` → `businesses(id)` `ON DELETE CASCADE` | Trigger PostgreSQL membatasi maksimal **3 foto** per `business_id` dan memicu moderasi ulang jika diubah oleh pemilik pada usaha `APPROVED`. |
| 8 | `conversations` | Ruang chat terikat konteks usaha & pembeli | FK `business_id` → `businesses`, `buyer_id` → `users` | `UNIQUE(business_id, buyer_id)` agar tidak ada thread ganda; `last_message_at` untuk urutan kotak masuk; `last_email_notified_at` untuk cooldown email. |
| 9 | `messages` | Isi pesan chat real-time | FK `conversation_id` → `conversations`, `sender_id` → `users` | `content` 1–500 karakter; `is_read` boolean; indeks `(conversation_id, created_at)` + proteksi rate-limit 5 pesan/menit sebelum dibalas. |
| 10 | `verification_logs` | Audit trail setiap perubahan status usaha | FK `business_id` → `businesses`, `actor_id` → `users` | Mencatat `old_status`, `new_status`, `note` (wajib saat `REVISION`/`REJECTED`), `created_at`. Tidak boleh diubah/dihapus (*append-only*). |
| 11 | `notifications` | Notifikasi In-App pengguna | FK `user_id` → `users` `ON DELETE CASCADE` | Menyimpan `type`, `title`, `body`, `link_url`, `is_read`, `created_at`. |
| 12 | `push_subscriptions` | Token langganan Web Push (PWA/APK) | FK `user_id` → `users` `ON DELETE CASCADE` | Menyimpan `endpoint` (unik), `p256dh`, `auth`, `user_agent`. |
| 13 | `activity_logs` | Audit log aktivitas sistem penting | FK `user_id` → `users` `ON DELETE SET NULL` | Mencatat aksi admin/sistem (CRUD kategori, ubah status user, export data, hapus usaha) dalam format terstruktur `metadata` JSONB. |

> *Catatan:* Spesifikasi tipe data presisi, DDL migrasi SQL (`001_initial_schema.sql`), indeks geografis, fungsi trigger, dan kebijakan RLS detail seluruh tabel akan disusun dan diverifikasi pada **Tugas 2**.

---

## Bab 9 — Pembagian Tugas Konkret Developer 1 & Developer 2 + Kontrak Integrasi Awal

### 9.1 Pembagian Kepemilikan Wilayah Kode (*Ownership Boundaries*)

| Area Pekerjaan | Penanggung Jawab | Direktori / File Utama | Tanggung Jawab Konkret |
| :--- | :--- | :--- | :--- |
| **Database, Migrasi, & RLS** | **Developer 1** (Database & Backend) | `supabase/migrations/`, `supabase/seed.sql`, `docs/02-arsitektur-database.md` | Merancang ERD detail, DDL tabel, trigger batas 3 foto & moderasi ulang, RLS ketat, serta seed 18 kecamatan & desa Sidoarjo. |
| **Auth, API, Storage, & Notifikasi** | **Developer 1** (Database & Backend) | `src/lib/supabase/server.ts`, `src/middleware.ts`, `src/app/api/**`, `src/lib/notifications/**` | Mengatur Supabase Auth + Google OAuth, helper proteksi role, resolver link Google Maps (anti-SSRF), signed URL NIB, Resend/Brevo email, dan Web Push VAPID. |
| **Design System & Layout Shell** | **Developer 2** (Frontend & Aplikasi) | `src/app/globals.css`, `src/components/ui/**`, `src/components/layout/**` | Menerapkan token *Clean Liquid Glass & Muted Emerald/Sage*, *Floating Glass Navbar*, *Collapsible Glass Sidebar*, serta komponen skeleton, toast, empty/error state. |
| **Halaman Publik, Peta, Dashboard, & Chat UI** | **Developer 2** (Frontend & Aplikasi) | `src/app/(public)/**`, `src/app/(dashboard)/**`, `src/components/map/**`, `src/components/chat/**` | Membangun Homepage, Peta Leaflet + MarkerCluster + drawer/bottom-sheet, Halaman Detail, Dashboard Pemilik & Admin, serta antarmuka Chat Real-Time. |
| **PWA & Build Android APK** | **Developer 2** (Frontend & Aplikasi) | `public/manifest.json`, `public/sw.js`, `public/.well-known/assetlinks.json` | Mengonfigurasi PWA installable, Service Worker push receiver, uji responsivitas 375px/1440px, dan packaging `.apk` via Bubblewrap CLI. |
| **Kontrak Integrasi Bersama** | **Dev 1 + Dev 2** (Disepakati Bersama) | `docs/03-api-contract.md`, `src/types/database.ts`, `src/lib/validations/**` | Mengunci nama tabel, enum, skema Zod validasi bersama, struktur JSON API, dan event Realtime sebelum coding terpisah dimulai. |

### 9.2 Aturan Koordinasi Git (Dua Laptop, Satu Repository)
1. Branch utama: `main` (produksi/rilis stabil) dan `dev` (cabang integrasi tim).
2. Pekerjaan harian wajib dibuat di branch fitur masing-masing: `feat/dev1-<topik>` dan `feat/dev2-<topik>`.
3. Dilarang melakukan *push* langsung ke `main`; setiap penggabungan ke `dev` dilakukan melalui Pull Request dengan review silang (Dev 1 mereview penggunaan tipe/API di kode Dev 2, dan sebaliknya).
4. Perubahan pada `src/types/database.ts` atau `docs/03-api-contract.md` wajib dikomunikasikan terlebih dahulu sebelum diubah.

### 9.3 Kontrak Integrasi Awal (Nilai Baku yang Dikunci Sejak Tahap 1)

1. **Enum Baku Sistem (Huruf Kapital Konsisten antara DB, API, dan UI):**
   - `user_role`: `'USER' | 'PEMILIK_USAHA' | 'ADMIN'`
   - `business_status`: `'PENDING' | 'APPROVED' | 'REVISION' | 'REJECTED' | 'INACTIVE'`
   - `nu_affiliation`: `'WARGA_NU' | 'SIMPATISAN_NU' | 'MITRA_NON_NU'`
   - `served_event`: `'Wisuda' | 'Pengajian' | 'Haul' | 'Hajatan'`
2. **Format Respons API Standar (`/api/*`):**
   - Sukses: `{ "success": true, "data": ..., "meta": { ... } }`
   - Gagal: `{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Pesan ramah pengguna dalam Bahasa Indonesia", "details": { ... } } }`
3. **Daftar Endpoint API Inti (Akan Dirinci di `docs/03-api-contract.md` pada Tugas 2):**
   - `GET /api/businesses/public` (query bounding box, kategori, kecamatan, desa, keyword)
   - `GET /api/businesses/[id]` (detail publik tanpa field NIB)
   - `POST /api/businesses` & `PATCH /api/businesses/[id]` (pemilik usaha; validasi + cek WA + re-verifikasi)
   - `POST /api/maps/resolve` (ekstrak `lat, lng` dari link/shortlink Google Maps)
   - `POST /api/admin/businesses/[id]/verify` (aksi `APPROVED` / `REVISION` / `REJECTED` / `INACTIVE`)
   - `GET /api/admin/businesses/[id]/nib-url` (generate signed URL sementara khusus admin/pemilik)
   - `GET /api/admin/export` (unduh CSV/Excel data usaha)
   - `POST /api/chat/conversations` & `POST /api/chat/messages` (validasi, anti-spam rate limit 5/menit, pemicu notifikasi)
   - `POST /api/push/subscribe` & `DELETE /api/push/subscribe` (registrasi Web Push perangkat)

---

## Bab 10 — Roadmap Pengerjaan Realistis & Mitigasi Risiko Teknis

### 10.1 Roadmap Pelaksanaan Proyek (Estimasi 8 Minggu — Tim 2 Developer)

| Fase & Minggu | Peta ke Master Tugas | Fokus Kegiatan Utama | Deliverable & Kriteria Selesai (*Definition of Done*) |
| :--- | :--- | :--- | :--- |
| **Minggu 1** | **Tugas 1 & Tugas 2** | Analisis sistem, perancangan ERD, DDL SQL + RLS + Trigger, seed Sidoarjo, dan kunci kontrak API. | `docs/01-analisis-sistem.md`, `docs/02-arsitektur-database.md`, `docs/03-api-contract.md`, `supabase/migrations/001_initial_schema.sql` lolos review. |
| **Minggu 2** | **Tugas 3** | Setup Next.js + Tailwind, konfigurasi PWA shell, dan pembangunan Design System *Liquid Glass* + Layout Navigasi. | Repo Next.js berjalan, *Floating Navbar*, *Collapsible Sidebar* (Pemilik & Admin), serta komponen UI dasar siap pakai. |
| **Minggu 3** | **Tugas 4** | Implementasi Supabase Auth (Email + Google OAuth), alur WA wajib, Storage publik/privat, resolver Maps, log verifikasi, dan notifikasi. | Auth + middleware role berjalan, resolver Maps lolos uji shortlink, email & Web Push terkirim pada lingkungan dev. |
| **Minggu 4** | **Tugas 5** | Pembangunan Homepage dinamis, Peta Interaktif Leaflet + MarkerCluster + filter bertingkat + *bounding box*, dan Halaman Detail Usaha. | Peta menampilkan usaha `APPROVED` asli dari Supabase, drawer/bottom-sheet mulus di 375px & 1440px, NIB tertutup rapat dari publik. |
| **Minggu 5–6** | **Tugas 6** | Pembangunan Dashboard Pemilik (form + *pin-drop* + catatan revisi), Dashboard Admin (antrean + pratinjau NIB + export CSV/Excel), dan Chat Real-Time. | Alur penuh pengajuan → revisi → moderasi ulang → chat real-time + rate limit teruji end-to-end. |
| **Minggu 7** | **Tugas 7 (Bagian 1)** | Audit kode (`ponytail-audit`, `ponytail-review`, `ponytail-debt`), perbaikan temuan, `lint` & `tsc`, serta pengujian Browser Preview 1440px & 375px. | Zero lint/type error, seluruh skenario RBAC/RLS/Chat/Peta terverifikasi di browser desktop & mobile. |
| **Minggu 8** | **Tugas 7 (Bagian 2)** | Deployment produksi ke Vercel (HTTPS), konfigurasi `assetlinks.json`, build `.apk` via Bubblewrap TWA, pengisian data contoh Sidoarjo, & finalisasi dokumentasi. | Website live HTTPS, file `.apk` terinstal & jalan di perangkat Android fisik, dokumentasi demo & akun uji siap presentasi. |

### 10.2 Matriks Mitigasi Risiko Teknis

| No | Risiko Teknis | Probabilitas | Dampak | Rencana Mitigasi Konkret |
| :--- | :--- | :---: | :---: | :--- |
| 1 | Ketidakcocokan `react-leaflet` / `react-leaflet-cluster` dengan versi React/Next.js terbaru | Tinggi | Tinggi | Kunci versi React/Next.js dan library Leaflet yang sudah teruji kompatibel pada Tugas 3; bungkus peta dalam *dynamic import* `ssr: false` dan siapkan *custom Leaflet wrapper* langsung jika plugin cluster bermasalah. |
| 2 | Kebocoran data NIB melalui query publik Supabase atau endpoint API | Sedang | Sangat Tinggi | Pisahkan NIB ke tabel `business_private_docs` dengan RLS tersendiri + bucket Storage privat + akses hanya via *Signed URL* di server. |
| 3 | Kegagalan ekstraksi shortlink Google Maps (`maps.app.goo.gl`) atau celah SSRF | Tinggi | Sedang | Terapkan allowlist host, timeout 5 detik, dan parser beberapa pola URL (`@lat,lng`, `!3d...!4d...`, `q=lat,lng`); wajibkan *fallback pin-drop* peta mini di UI agar pemilik tetap bisa mengisi koordinat secara manual. |
| 4 | Batasan pengiriman email gratis pada Resend (tanpa domain kustom) | Tinggi | Sedang | Konfirmasi pilihan domain/Brevo sebelum Tugas 4; gunakan abstraksi `sendTransactionalEmail()` agar mudah beralih antara Resend dan Brevo via environment variable. |
| 5 | Bilah URL browser tetap muncul di `.apk` Android TWA | Sedang | Sedang | Pastikan domain Vercel HTTPS aktif, keluarkan file `/.well-known/assetlinks.json` dengan SHA-256 *signing key* yang benar dari Bubblewrap, dan uji menggunakan perangkat Android fisik sebelum presentasi. |
| 6 | Data master 346 desa/kelurahan Sidoarjo tidak lengkap atau ada selisih nama | Sedang | Sedang | Ambil referensi resmi kode wilayah Kemendagri/BPS Kabupaten Sidoarjo (18 kecamatan) dalam bentuk script seed SQL terverifikasi pada Tugas 2. |
| 7 | Spam chat atau lonjakan kuota email dari percakapan cepat | Sedang | Sedang | Terapkan batas 500 karakter & rate-limit 5 pesan/menit sebelum dibalas di sisi server/DB, ditambah *cooldown* 15 menit untuk email notifikasi chat per percakapan. |
| 8 | Konflik penggabungan kode (*merge conflict*) antar 2 developer | Sedang | Rendah | Pisahkan direktori tanggung jawab secara jelas sejak awal dan kunci kontrak API + tipe TypeScript di Tugas 2. |

---

## Bab 11 — Kejelasan Spesifikasi, Asumsi Kerja, & Keputusan Tim yang Dibutuhkan

Bagian ini memisahkan hal yang sudah pasti dari hal yang masih bersifat asumsi teknis sementara dan hal yang wajib disepakati bersama sebelum masuk ke **Tugas 2 (Perancangan Database & Kontrak API)**.

### 11.1 Ketentuan yang Sudah Jelas & Final
Seluruh poin pada **Bagian C (`master_prompt.md`)** adalah keputusan final yang tidak diubah:
- Sistem komunikasi menggunakan **Direct Chat Internal** (nomor WhatsApp hanya informasi kontak publik).
- Peta publik dan detail usaha dapat diakses **tanpa login**; login wajib untuk chat dan pengelolaan usaha.
- Satu basis kode **Next.js App Router + Tailwind + PWA + TWA Bubblewrap (`.apk`)** dengan ergonomi *mobile-first*.
- Autentikasi menggunakan **Supabase Auth** (Email/Password & Google OAuth) dengan kewajiban pengisian nomor WA sebelum mengajukan usaha.
- Notifikasi melalui **3 kanal** (In-App, Web Push, Transactional Email) beserta pemicu dan cooldown chat.
- Pemisahan ketat hak akses **3 role (`ADMIN`, `PEMILIK_USAHA`, `USER`)** di backend dan RLS, serta konsep visual **Clean Liquid Glass & Muted Emerald/Sage Green**.
- **Ketentuan Bahasa Baku:** Bahasa Indonesia yang jelas dan profesional digunakan untuk seluruh dokumen (`docs/`), penjelasan arsitektur, Artifact rencana kerja, serta teks antarmuka aplikasi (label UI, tombol, pesan validasi, dan template email notifikasi); Bahasa Inggris hanya untuk penamaan teknis kode.

### 11.2 Asumsi Kerja Sementara (Dapat Disesuaikan Jika Tim Memiliki Kebijakan Lain)
1. **Titik Pusat & Batas Validasi Wilayah Peta Sidoarjo:** Pusat default peta diasumsikan pada alun-alun/pusat Kabupaten Sidoarjo (`latitude: -7.4478`, `longitude: 112.7183`, zoom `12`), dengan rentang validasi geografis wajar Sidoarjo sekitar `lat: -7.62 s.d. -7.28` dan `lng: 112.43 s.d. 112.90`.
2. **Durasi Cooldown Email Chat:** Pengiriman email notifikasi pesan chat baru diasumsikan memiliki jeda minimal **15 menit per percakapan** (sedangkan notifikasi In-App & Web Push tetap berjalan real-time).
3. **Skala Master Wilayah Sidoarjo:** Kabupaten Sidoarjo terdiri atas **18 kecamatan** dan sekitar **346 desa/kelurahan** (318 desa + 28 kelurahan per data administratif resmi) yang akan dimuat lewat seed SQL di Tugas 2.
4. **Penyedia Tile Peta:** Menggunakan **OpenStreetMap / Carto Positron** (dengan atribusi resmi) yang ringan dan bersih agar selaras dengan antarmuka *Liquid Glass*.
5. **Kompresi Gambar Klien:** Foto usaha dikompresi/di-resize otomatis di sisi klien (misal lebar maks 1600px, kualitas ~80%) sebelum diunggah agar tetap di bawah batas 2MB dan cepat dibuka pada jaringan 3G/4G di APK.

### 11.3 Keputusan Tim yang Telah Ditetapkan (Final Sebelum Tugas 2)

Seluruh poin terbuka telah disepakati bersama sebagai acuan baku pelaksanaan Tugas 2–7:

1. **Layanan Email Transaksional:** Menggunakan **Resend** sebagai penyedia utama (Brevo tidak digunakan). Selama pengembangan sebelum memiliki domain kustom, pengujian email memakai mode sandbox Resend ke email penguji.
2. **Isolasi Data NIB (`business_private_docs`):** Dokumen dan nomor NIB bersifat **opsional** dan **disembunyikan sepenuhnya dari publik** melalui tabel privat terpisah `business_private_docs` (`1:1` dengan `businesses`) serta bucket Storage privat `business-docs-private`.
3. **Field Krusial Moderasi Ulang:** Perubahan pada `description` dan `whatsapp_number` pada usaha berstatus `APPROVED` oleh pemilik resmi dimasukkan ke **Data Krusial** sehingga memicu status kembali menjadi `PENDING`.
4. **Batas Jumlah Usaha per Akun Pemilik:** Satu akun `PEMILIK_USAHA` diperbolehkan mendaftarkan lebih dari 1 usaha, dengan batas pengaman anti-spam maksimal **10 usaha per akun** (dikecualikan bagi `ADMIN`).
5. **Seed Master Wilayah Sidoarjo:** Seluruh **18 kecamatan** dan **346 desa/kelurahan** (28 kelurahan + 318 desa) di Kabupaten Sidoarjo langsung di-seed penuh pada Tugas 2.
