# ARSITEKTUR SISTEM & PERANCANGAN DATABASE DETAIL — PETA USAHA NU SIDOARJO

| Atribut Dokumen | Keterangan |
| :--- | :--- |
| **Nama Proyek** | Platform Digital **PETA USAHA NU SIDOARJO** |
| **Dokumen** | `docs/02-arsitektur-database.md` |
| **Skema SQL Terkait** | [001_initial_schema.sql](file:///d:/peta%20cuy/supabase/migrations/001_initial_schema.sql) & [seed.sql](file:///d:/peta%20cuy/supabase/seed.sql) |
| **Referensi Utama** | [01-analisis-sistem.md](file:///d:/peta%20cuy/docs/01-analisis-sistem.md) & `supabase-postgres-best-practices` |

---

## 1. Diagram Use Case & Deskripsi Aktor

### 1.1 Diagram Use Case Sistem

```mermaid
flowchart LR
    Publik["Pengunjung Publik (Anonim)"]
    User["User Terautentikasi (USER)"]
    Pemilik["Pemilik Usaha (PEMILIK_USAHA)"]
    Admin["Admin LPNU / PCNU (ADMIN)"]

    subgraph RuangPublik["Modul Publik & Peta"]
        UC1["Lihat Homepage & Statistik"]
        UC2["Jelajahi Peta Usaha (APPROVED)"]
        UC3["Cari & Filter Kategori / Kecamatan / Desa"]
        UC4["Lihat Detail Usaha (Tanpa NIB)"]
    end

    subgraph RuangAkun["Modul Autentikasi & Chat"]
        UC5["Daftar / Login (Email atau Google OAuth)"]
        UC6["Lengkapi Profil & Nomor WhatsApp"]
        UC7["Kirim & Baca Chat Internal Real-Time"]
        UC8["Terima Notifikasi (In-App, Push, Email)"]
    end

    subgraph RuangPemilik["Modul Dashboard Pemilik Usaha"]
        UC9["Ajukan Usaha Baru & Upload 1-3 Foto"]
        UC10["Tentukan Lokasi Hybrid (Link Maps + Pin-Drop)"]
        UC11["Upload NIB Opsional (Privat)"]
        UC12["Perbaiki Revisi & Edit Data Usaha"]
        UC13["Balas Pesan Pembeli di Kotak Masuk"]
    end

    subgraph RuangAdmin["Modul Dashboard Admin"]
        UC14["Verifikasi Pengajuan (Setujui/Revisi/Tolak/Nonaktif)"]
        UC15["Pratinjau Dokumen NIB via Signed URL"]
        UC16["Kelola Master Kategori & Akun Pengguna"]
        UC17["Pantau Audit Log & Export CSV/Excel"]
    end

    Publik --> UC1
    Publik --> UC2
    Publik --> UC3
    Publik --> UC4

    User --> UC2
    User --> UC4
    User --> UC5
    User --> UC6
    User --> UC7
    User --> UC8
    User --> UC9

    Pemilik --> UC6
    Pemilik --> UC8
    Pemilik --> UC9
    Pemilik --> UC10
    Pemilik --> UC11
    Pemilik --> UC12
    Pemilik --> UC13

    Admin --> UC14
    Admin --> UC15
    Admin --> UC16
    Admin --> UC17
    Admin --> UC8
```

### 1.2 Ringkasan Kewenangan Use Case
1. **Pengunjung Publik (`anon`):** Dapat mengakses seluruh halaman publik (`UC1`–`UC4`) tanpa login, namun hanya menerima data usaha berstatus `APPROVED` dan **tidak pernah** menerima data `business_private_docs` (NIB).
2. **User Terautentikasi (`USER`):** Dapat memulai percakapan chat dengan pemilik usaha (`UC7`) dan mendaftarkan usaha pertamanya (`UC9`) setelah melengkapi nomor WhatsApp (`UC6`). Begitu pengajuan pertama tersimpan, trigger database menaikkan perannya secara otomatis menjadi `PEMILIK_USAHA`.
3. **Pemilik Usaha (`PEMILIK_USAHA`):** Mengelola hingga maksimal **10 usaha** milik sendiri, melihat catatan revisi, membalas chat pembeli, dan mengunggah dokumen NIB privat opsional.
4. **Admin (`ADMIN`):** Memeriksa antrean `PENDING`, membuka pratinjau NIB melalui *Signed URL* sementara, memutuskan status verifikasi beserta catatan wajib, mengelola master kategori/pengguna, membaca log audit, dan mengekspor laporan CSV/Excel.

---

## 2. Activity Diagram — Alur Verifikasi & Moderasi Ulang (*Re-verification*)

```mermaid
flowchart TD
    subgraph Pemilik["Pemilik Usaha"]
        P1["Login & Cek Nomor WhatsApp Profil"]
        P2["Isi Form Usaha + Lokasi Hybrid + Upload 1-3 Foto"]
        P3["Klik Kirim Pengajuan Usaha"]
        P4["Terima Notif Revisi + Baca Catatan Admin"]
        P5["Perbaiki Data & Kirim Ulang"]
        P6["Edit Usaha yang Sudah APPROVED"]
    end

    subgraph Sistem["Sistem & Trigger PostgreSQL"]
        S1["Validasi WA Wajib, Desa-Kecamatan, & Batas Maks 10 Usaha"]
        S2["Simpan Usaha (PENDING) + Foto (Maks 3) + NIB Privat"]
        S3["Upgrade Role USER ke PEMILIK_USAHA + Catat verification_logs"]
        S4["Kirim Notif In-App, Push, & Email Resend"]
        S5{"Ubah Data Krusial atau Foto?"}
        S6["Pertahankan Status APPROVED (Data Minor Langsung Tayang)"]
        S7["Trigger DB: Turunkan Status ke PENDING + Catat Log"]
    end

    subgraph Admin["Admin LPNU / PCNU"]
        A1["Buka Antrean PENDING + Pratinjau Foto & NIB Privat"]
        A2{"Keputusan Verifikasi"}
        A3["Setujui -> Status APPROVED (Tayang di Peta)"]
        A4["Minta Revisi -> Status REVISION (Catatan Wajib)"]
        A5["Tolak -> Status REJECTED (Alasan Wajib)"]
    end

    P1 --> P2 --> P3 --> S1 --> S2 --> S3 --> S4 --> A1 --> A2
    A2 -- Setujui --> A3 --> S4
    A2 -- Minta Revisi --> A4 --> S4 --> P4 --> P5 --> S1
    A2 -- Tolak --> A5 --> S4
    A3 --> P6 --> S5
    S5 -- Tidak (Data Minor) --> S6
    S5 -- Ya (Data Krusial / Foto) --> S7 --> S4
```

---

## 3. Struktur Navigasi Aplikasi

```mermaid
flowchart TD
    Root["Peta Usaha NU Sidoarjo (Next.js App Router)"]

    subgraph PublikNav["Area Publik (Floating Glass Top Navbar)"]
        Home["Beranda (/)"]
        Peta["Peta Usaha (/peta) + Collapsible Drawer / Mobile Bottom-Sheet"]
        Detail["Detail Usaha (/usaha/id) + Tombol Chat Pemilik"]
        Auth["Masuk / Daftar (/login, /register)"]
    end

    subgraph PemilikNav["Dashboard Pemilik (Collapsible Glass Sidebar)"]
        OwnSum["Ringkasan Usaha (/dashboard)"]
        OwnList["Daftar Usaha Saya (/dashboard/usaha)"]
        OwnNew["Tambah Usaha Baru (/dashboard/usaha/baru)"]
        OwnChat["Pesan Masuk (/dashboard/pesan)"]
        OwnProfile["Profil & Akun (/dashboard/profil)"]
    end

    subgraph AdminNav["Dashboard Admin (Collapsible Glass Sidebar)"]
        AdmStat["Dashboard Statistik (/admin)"]
        AdmQueue["Antrean Verifikasi (/admin/verifikasi)"]
        AdmAll["Semua Data Usaha (/admin/usaha)"]
        AdmCat["Master Kategori (/admin/kategori)"]
        AdmUser["Manajemen Pengguna (/admin/pengguna)"]
        AdmLog["Riwayat Aktivitas (/admin/aktivitas)"]
        AdmExp["Export Laporan (/admin/export)"]
    end

    Root --> PublikNav
    Root --> PemilikNav
    Root --> AdminNav
    OwnSum -. "Pintasan Cepat" .-> Peta
    AdmStat -. "Pintasan Cepat" .-> Peta
```

| Rute URL | Akses Role | Komponen Navigasi | Deskripsi Singkat |
| :--- | :--- | :--- | :--- |
| `/` | Publik | Floating Glass Top Navbar | Hero PCNU/LPNU, statistik dinamis, kategori populer, rekomendasi usaha, alur manfaat, footer. |
| `/peta` | Publik | Floating Navbar + Collapsible Drawer / Bottom-Sheet | Peta Leaflet + MarkerCluster, pencarian nama, filter bertingkat Kategori → Kecamatan → Desa, sinkronisasi *bounding box*. |
| `/usaha/[id]` | Publik | Floating Glass Top Navbar | Galeri 1–3 foto, info publik usaha, kontak WA, jam buka, layanan acara, tombol chat (tanpa NIB). |
| `/login`, `/register`, `/auth/callback` | Publik | Kartu Glass Terpusat | Email/Password + Google OAuth Supabase Auth. |
| `/onboarding/whatsapp` | `USER`, `PEMILIK_USAHA` | Kartu Glass Terpusat | Pengisian nomor WhatsApp wajib sebelum mendaftarkan usaha (khususnya pengguna Google OAuth). |
| `/dashboard/**` | `USER`, `PEMILIK_USAHA` | Collapsible Glass Sidebar | Ringkasan usaha, form tambah/edit + *pin-drop* peta, riwayat revisi, kotak masuk chat, pengaturan profil. |
| `/admin/**` | `ADMIN` | Collapsible Glass Sidebar | Statistik, antrean verifikasi + pratinjau NIB privat, CRUD usaha & kategori, manajemen user, audit log, export CSV/Excel. |

---

## 4. Entity Relationship Diagram (ERD Lengkap — 13 Tabel)

```mermaid
erDiagram
    users {
        uuid id PK "FK auth.users(id)"
        text email UK
        text full_name
        text whatsapp_number
        user_role role
        text avatar_url
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    districts {
        uuid id PK
        text code UK "35.15.01 - 35.15.18"
        text name UK
        numeric center_lat
        numeric center_lng
        timestamptz created_at
    }

    villages {
        uuid id PK
        uuid district_id FK
        text name
        village_type type "DESA | KELURAHAN"
        timestamptz created_at
    }

    categories {
        uuid id PK
        text name UK
        text slug UK
        text icon_name
        text marker_color
        integer sort_order
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    businesses {
        uuid id PK
        uuid owner_id FK
        uuid category_id FK
        uuid district_id FK
        uuid village_id FK
        text name
        text owner_name
        text address_street
        text regency
        numeric latitude
        numeric longitude
        text whatsapp_number
        text description
        nu_affiliation nu_affiliation
        text operational_hours
        text price_range
        jsonb social_media_links
        text google_maps_url
        text[] served_events
        business_status status
        text latest_review_note
        timestamptz verified_at
        timestamptz created_at
        timestamptz updated_at
    }

    business_private_docs {
        uuid business_id PK "FK businesses(id)"
        text nib_number
        text nib_document_path
        uuid uploaded_by FK
        timestamptz created_at
        timestamptz updated_at
    }

    business_photos {
        uuid id PK
        uuid business_id FK
        text storage_path
        text public_url
        smallint sort_order "1..3"
        integer file_size_bytes
        text mime_type
        timestamptz created_at
    }

    conversations {
        uuid id PK
        uuid business_id FK
        uuid buyer_id FK
        timestamptz last_message_at
        timestamptz last_email_notified_at
        timestamptz created_at
        timestamptz updated_at
    }

    messages {
        uuid id PK
        uuid conversation_id FK
        uuid sender_id FK
        text content "maks 500 char"
        boolean is_read
        timestamptz read_at
        timestamptz created_at
    }

    verification_logs {
        uuid id PK
        uuid business_id FK
        uuid actor_id FK
        business_status old_status
        business_status new_status
        text note
        timestamptz created_at
    }

    notifications {
        uuid id PK
        uuid user_id FK
        text type
        text title
        text body
        text link_url
        jsonb metadata
        boolean is_read
        timestamptz read_at
        timestamptz created_at
    }

    push_subscriptions {
        uuid id PK
        uuid user_id FK
        text endpoint UK
        text p256dh
        text auth
        text user_agent
        timestamptz created_at
        timestamptz updated_at
    }

    activity_logs {
        uuid id PK
        uuid actor_id FK
        text action
        text entity_type
        uuid entity_id
        jsonb metadata
        timestamptz created_at
    }

    districts ||--o{ villages : "membawahi"
    districts ||--o{ businesses : "lokasi kecamatan"
    villages ||--o{ businesses : "lokasi desa"
    categories ||--o{ businesses : "mengkategorikan"
    users ||--o{ businesses : "memiliki usaha"
    businesses ||--|| business_private_docs : "isolasi NIB 1:1"
    businesses ||--o{ business_photos : "1..3 foto"
    businesses ||--o{ verification_logs : "riwayat verifikasi"
    businesses ||--o{ conversations : "konteks chat"
    users ||--o{ conversations : "pembeli"
    conversations ||--o{ messages : "isi pesan"
    users ||--o{ messages : "pengirim"
    users ||--o{ verification_logs : "aktor verifikasi"
    users ||--o{ notifications : "penerima"
    users ||--o{ push_subscriptions : "perangkat"
    users ||--o{ activity_logs : "pelaku"
    users ||--o{ business_private_docs : "pengunggah"
```

---

## 5. Penjelasan Relasi & Aturan Integritas Referensial (`ON DELETE` / `ON UPDATE`)

| Relasi | Kardinalitas | Aturan `ON DELETE` & `ON UPDATE` | Alasan Teknis & Bisnis |
| :--- | :---: | :--- | :--- |
| `auth.users` → `public.users` | 1 : 1 | `ON DELETE CASCADE`, `ON UPDATE CASCADE` | Profil aplikasi wajib sinkron dengan siklus hidup akun Supabase Auth. |
| `districts` → `villages` | 1 : N | `ON DELETE RESTRICT`, `ON UPDATE CASCADE` | Master 18 kecamatan Sidoarjo tidak boleh terhapus tidak sengaja selama masih memiliki desa/kelurahan. |
| `districts` / `villages` / `categories` → `businesses` | 1 : N | `ON DELETE RESTRICT`, `ON UPDATE CASCADE` | Mencegah data usaha kehilangan referensi wilayah atau kategori; kategori cukup dinonaktifkan via `is_active = false`. |
| `users` → `businesses` | 1 : N | `ON DELETE RESTRICT`, `ON UPDATE CASCADE` | Akun pemilik yang masih memiliki usaha aktif tidak boleh terhapus langsung tanpa memindahkan/menghapus data usahanya terlebih dahulu. |
| `businesses` → `business_private_docs` | 1 : 1 | `ON DELETE CASCADE`, `ON UPDATE CASCADE` | Dokumen privat NIB hanya eksis untuk usaha terkait dan ikut terhapus bila entitas usaha dihapus. |
| `businesses` → `business_photos` | 1 : N (1–3) | `ON DELETE CASCADE`, `ON UPDATE CASCADE` | Foto milik usaha terkait otomatis dibersihkan di tabel ketika usaha dihapus. |
| `businesses` → `verification_logs` | 1 : N | `ON DELETE CASCADE`, `ON UPDATE CASCADE` | Log status terikat pada siklus hidup entitas usaha; aktor verifikator memakai `ON DELETE SET NULL` agar riwayat tetap terjaga meski akun admin keluar. |
| `businesses` & `users` → `conversations` | 1 : N | `ON DELETE CASCADE`, `ON UPDATE CASCADE` | Percakapan hanya bermakna selama usaha dan akun pembeli ada; dikunci `UNIQUE(business_id, buyer_id)`. |
| `conversations` → `messages` | 1 : N | `ON DELETE CASCADE`, `ON UPDATE CASCADE` | Menghapus percakapan otomatis membersihkan seluruh pesan di dalamnya. |
| `users` → `notifications` & `push_subscriptions` | 1 : N | `ON DELETE CASCADE`, `ON UPDATE CASCADE` | Notifikasi dan endpoint push adalah data personal pengguna. |
| `users` → `activity_logs` | 1 : N | `ON DELETE SET NULL`, `ON UPDATE CASCADE` | Audit log aktivitas sistem bersifat permanen (*append-only*) meskipun akun aktor suatu saat dihapus. |

---

## 6. Strategi Indeks, Trigger Database, & Storage Bucket

### 6.1 Indeks Kinerja Utama
1. **Seluruh Foreign Key Terindeks:** PostgreSQL tidak mengindeks kolom FK secara otomatis; seluruh kolom FK diberi indeks B-Tree untuk mempercepat `JOIN` dan pengecekan `ON DELETE`.
2. **Indeks Parsial Peta Publik (`status = 'APPROVED'`):**
   - `idx_businesses_approved_coords` pada `(latitude, longitude) WHERE status = 'APPROVED'` — membuat query *bounding box* peta hanya memindai usaha terpublikasi.
   - `idx_businesses_approved_filters` pada `(district_id, village_id, category_id) WHERE status = 'APPROVED'` — mengakselerasi filter bertingkat wilayah dan kategori.
   - `idx_businesses_approved_name_trgm` menggunakan `GIN (name gin_trgm_ops) WHERE status = 'APPROVED'` — mendukung pencarian nama usaha (`ILIKE '%kata%'`) tetap cepat.
3. **Indeks Parsial Antrean & Notifikasi:**
   - `idx_businesses_pending_created` (`WHERE status = 'PENDING'`) untuk antrean verifikasi admin.
   - `idx_notifications_user_unread` (`WHERE is_read = false`) untuk menghitung badge notifikasi belum dibaca secara instan.

### 6.2 Ringkasan Trigger & Fungsi Keamanan (`schema private`)
- `private.handle_new_auth_user()`: otomatis membuat baris `public.users` ber-role `'USER'` saat user mendaftar via Email maupun Google OAuth.
- `private.protect_user_role_and_status()`: mencegah pengguna non-admin memanipulasi kolom `role` atau `is_active` dari klien.
- `private.enforce_business_insert_rules()` & `private.handle_business_after_insert()`: memastikan nomor WA profil sudah terisi, desa cocok dengan kecamatan, batas maksimal 10 usaha per akun, status awal dipaksa `PENDING`, role `USER` naik menjadi `PEMILIK_USAHA`, dan log awal tercatat di `verification_logs`.
- `private.handle_business_before_update()` & `private.handle_business_after_update()`: mengimplementasikan **moderasi ulang otomatis (`APPROVED -> PENDING`)** saat pemilik mengubah salah satu dari 9 field krusial (`name`, `category_id`, `address_street`, `district_id`, `village_id`, `latitude`, `longitude`, `description`, `whatsapp_number`).
- `private.enforce_max_three_photos()` & `private.handle_photo_change_reverification()`: mengunci baris induk (`FOR UPDATE`) untuk membatasi maksimal **3 foto**, melarang penghapusan foto terakhir pada usaha aktif/pending, dan menurunkan status `APPROVED -> PENDING` apabila pemilik mengubah galeri foto.
- `private.enforce_conversation_rules()` & `private.enforce_chat_message_rules()`: melarang pemilik chat ke usahanya sendiri, melarang chat ke usaha non-`APPROVED`, serta membatasi pengiriman pesan **maksimal 5 pesan per menit sebelum dibalas**.

### 6.3 Konfigurasi Supabase Storage
| Nama Bucket | Visibilitas | Batas Ukuran | Tipe MIME Diizinkan | Kebijakan Akses |
| :--- | :--- | :--- | :--- | :--- |
| `business-photos` | **Publik** | 2 MB (`2097152` bytes) | `image/jpeg`, `image/png`, `image/webp` | Baca bebas oleh publik; unggah & hapus hanya pada folder `{auth.uid()}/...` atau oleh `ADMIN`. |
| `business-docs-private` | **Privat** | 5 MB (`5242880` bytes) | `application/pdf`, `image/jpeg`, `image/png`, `image/webp` | Nol akses publik; baca, unggah, & hapus hanya oleh `{auth.uid()}` pemilik folder atau `ADMIN` (pratinjau via *Signed URL* jangka pendek). |

---

## 7. Matriks Kebijakan Row Level Security (RLS)

Seluruh 13 tabel mengaktifkan `ROW LEVEL SECURITY` dan menggunakan pola optimasi `(select auth.uid())` serta fungsi helper `SECURITY DEFINER` di schema `private`.

| Tabel | `SELECT` | `INSERT` | `UPDATE` | `DELETE` |
| :--- | :--- | :--- | :--- | :--- |
| `users` | Diri sendiri atau `ADMIN` | Via trigger `auth.users` | Diri sendiri atau `ADMIN` (kolom `role` diproteksi trigger) | Tidak diizinkan |
| `districts`, `villages` | Publik (`anon` & `authenticated`) | Tidak diizinkan (via seed/migrasi) | Tidak diizinkan | Tidak diizinkan |
| `categories` | Publik jika `is_active = true`; semua jika `ADMIN` | Hanya `ADMIN` | Hanya `ADMIN` | Hanya `ADMIN` |
| `businesses` | Publik jika `status = 'APPROVED'`; pemilik untuk usahanya sendiri; `ADMIN` untuk semua | Pemilik (`owner_id = auth.uid()`) atau `ADMIN` | Pemilik (usahanya sendiri, dibatasi trigger) atau `ADMIN` | Pemilik (usahanya sendiri) atau `ADMIN` |
| `business_private_docs` | **Nol publik**; hanya pemilik usaha terkait atau `ADMIN` | Pemilik usaha terkait atau `ADMIN` | Pemilik usaha terkait atau `ADMIN` | Pemilik usaha terkait atau `ADMIN` |
| `business_photos` | Publik jika usaha induk `APPROVED`; pemilik atau `ADMIN` | Pemilik usaha terkait atau `ADMIN` | Pemilik usaha terkait atau `ADMIN` | Pemilik usaha terkait atau `ADMIN` |
| `conversations` | Hanya `buyer_id` atau pemilik usaha terkait | Hanya `buyer_id = auth.uid()` | Tidak langsung (diperbarui via trigger pesan) | Tidak diizinkan |
| `messages` | Hanya peserta percakapan terkait | Hanya peserta dengan `sender_id = auth.uid()` | Hanya penerima pesan untuk menandai `is_read = true` | Tidak diizinkan |
| `verification_logs` | Pemilik usaha terkait atau `ADMIN` | Hanya `ADMIN` (dan trigger internal) | Tidak diizinkan (*append-only*) | Tidak diizinkan |
| `notifications` | Hanya `user_id = auth.uid()` | Via backend `service_role` | Hanya `user_id = auth.uid()` (status baca) | Tidak diizinkan |
| `push_subscriptions` | Hanya `user_id = auth.uid()` | Hanya `user_id = auth.uid()` | Hanya `user_id = auth.uid()` | Hanya `user_id = auth.uid()` |
| `activity_logs` | Hanya `ADMIN` | Hanya `ADMIN` | Tidak diizinkan (*append-only*) | Tidak diizinkan |
