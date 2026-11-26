# KONTRAK INTEGRASI API & TIPE BERSAMA — PETA USAHA NU SIDOARJO

| Atribut Dokumen | Keterangan |
| :--- | :--- |
| **Dokumen** | `docs/03-api-contract.md` |
| **Fungsi** | Kontrak resmi antara **Developer 1 (Backend/DB)** dan **Developer 2 (Frontend/PWA/APK)** |
| **Ketentuan Bahasa** | Seluruh pesan respons error, label status untuk pengguna, dan isi email notifikasi menggunakan **Bahasa Indonesia**; nama endpoint, properti JSON, dan tipe TypeScript menggunakan Bahasa Inggris. |

---

## 1. Konvensi Umum & Autentikasi

- **Base URL:** `/api` (dijalankan di Next.js App Router).
- **Autentikasi:** Sesi cookie Supabase Auth (`@supabase/ssr`). Endpoint privat memeriksa sesi pengguna di server melalui `supabase.auth.getUser()`, bukan hanya mengandalkan payload dari klien.
- **Keamanan NIB:** Tidak ada satu pun endpoint publik yang mengembalikan kolom `nib_number` atau `nib_document_path`. Pratinjau dokumen NIB hanya tersedia melalui endpoint terproteksi `/api/businesses/[id]/nib-url` (Pemilik terkait & Admin).

### 1.1 Format Respons JSON Baku

**Sukses:**
```json
{
  "success": true,
  "data": {},
  "meta": {
    "total": 12,
    "page": 1,
    "limit": 20
  }
}
```

**Gagal:**
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Pesan kesalahan yang jelas dalam Bahasa Indonesia.",
    "details": {
      "whatsapp_number": ["Format nomor WhatsApp tidak valid. Gunakan awalan 08 atau +62."]
    }
  }
}
```

### 1.2 Daftar Kode Error Baku

| HTTP Status | Kode Error (`code`) | Kapan Digunakan |
| :---: | :--- | :--- |
| `400` | `VALIDATION_ERROR` | Payload tidak lolos validasi Zod / batasan panjang karakter / file melebihi batas. |
| `400` | `MAPS_RESOLVE_FAILED` | Tautan Google Maps tidak valid, gagal diakses, atau koordinat tidak ditemukan. |
| `400` | `OUT_OF_SIDOARJO_BOUNDS` | Koordinat berada di luar batas geografis Kabupaten Sidoarjo (`lat: -7.70..-7.20`, `lng: 112.35..112.95`). |
| `401` | `UNAUTHORIZED` | Pengguna belum login atau sesi Supabase kedaluwarsa. |
| `403` | `FORBIDDEN` | Role atau kepemilikan sumber daya tidak mencukupi. |
| `403` | `WHATSAPP_REQUIRED` | Pengguna mencoba mendaftarkan usaha sebelum melengkapi nomor WhatsApp pada profil. |
| `403` | `MAX_BUSINESSES_REACHED` | Pemilik usaha telah mencapai batas maksimal 10 usaha per akun. |
| `404` | `NOT_FOUND` | Data usaha, kategori, percakapan, atau dokumen NIB tidak ditemukan. |
| `429` | `RATE_LIMITED` | Melebihi batas pengiriman pesan chat (maksimal 5 pesan per menit sebelum dibalas). |
| `500` | `INTERNAL_ERROR` | Kesalahan server tidak terduga. |

---

## 2. Daftar Endpoint API

### 2.1 Modul Wilayah, Kategori, & Peta Publik

#### `GET /api/master/regions`
Mengambil daftar seluruh 18 kecamatan Sidoarjo dan desa/kelurahan (bisa difilter `district_id`).
- **Akses:** Publik.
- **Query Params:** `district_id?: string (uuid)`
- **Respons `200 OK`:**
```json
{
  "success": true,
  "data": {
    "districts": [
      {
        "id": "uuid",
        "code": "35.15.08",
        "name": "Sidoarjo",
        "center_lat": -7.4478,
        "center_lng": 112.7183
      }
    ],
    "villages": [
      {
        "id": "uuid",
        "district_id": "uuid",
        "name": "Magersari",
        "type": "KELURAHAN"
      }
    ]
  }
}
```

#### `GET /api/master/categories`
Mengambil daftar kategori aktif beserta `icon_name` dan `marker_color`.
- **Akses:** Publik (hanya `is_active = true`).

#### `GET /api/businesses/public`
Mengambil daftar usaha berstatus `APPROVED` untuk Peta Interaktif dan Homepage.
- **Akses:** Publik.
- **Query Params:**
  - `q?: string` (pencarian nama usaha)
  - `category_id?: string`
  - `district_id?: string`
  - `village_id?: string`
  - `min_lat?: number`, `max_lat?: number`, `min_lng?: number`, `max_lng?: number` (*bounding box* peta)
  - `limit?: number` (default `100`, maks `300`)
- **Respons `200 OK`:** Array `PublicBusinessMapItem` (memuat nama, kategori, wilayah, `latitude`, `longitude`, `nu_affiliation`, foto utama, tanpa field NIB).

#### `GET /api/businesses/[id]`
Mengambil detail lengkap satu usaha berstatus `APPROVED` (atau milik sendiri/`ADMIN` bila terautentikasi).
- **Akses:** Publik (`APPROVED`) / Pemilik / Admin.
- **Respons `200 OK`:** Objek `PublicBusinessDetail` (memuat seluruh 1–3 `photos`, alamat lengkap, kontak WA, jam buka, harga, medsos, `served_events`, dan **tanpa** NIB).

---

### 2.2 Modul Profil & Autentikasi

#### `GET /api/profile` & `PATCH /api/profile`
Membaca dan memperbarui profil pengguna yang sedang login (`full_name`, `whatsapp_number`, `avatar_url`).
- **Akses:** Terautentikasi (`USER`, `PEMILIK_USAHA`, `ADMIN`).
- **Request Body (`PATCH`):**
```json
{
  "full_name": "Ahmad Fauzi",
  "whatsapp_number": "081234567890"
}
```
- **Validasi:** `whatsapp_number` wajib memenuhi pola `^(\+62|62|0)8[1-9][0-9]{6,11}$`. Perubahan kolom `role` pada payload akan ditolak/diabaikan.

---

### 2.3 Modul Pemilik Usaha & Ekstraksi Lokasi

#### `POST /api/maps/resolve`
Mengekstrak koordinat `latitude` dan `longitude` dari tautan Google Maps atau shortlink (`maps.app.goo.gl`) di backend dengan proteksi anti-SSRF.
- **Akses:** Terautentikasi.
- **Request Body:**
```json
{
  "url": "https://maps.app.goo.gl/xxxxxxxx"
}
```
- **Respons `200 OK`:**
```json
{
  "success": true,
  "data": {
    "latitude": -7.4478123,
    "longitude": 112.7183456,
    "resolved_url": "https://www.google.com/maps/place/..."
  }
}
```
- **Error:** `MAPS_RESOLVE_FAILED` atau `OUT_OF_SIDOARJO_BOUNDS`.

#### `GET /api/owner/businesses`
Mengambil daftar seluruh usaha milik pengguna yang login (semua status) beserta jumlah pesan belum dibaca dan catatan revisi admin terbaru.
- **Akses:** Terautentikasi (`USER`, `PEMILIK_USAHA`, `ADMIN`).

#### `POST /api/businesses`
Mengajukan usaha baru (`status = 'PENDING'`). Otomatis menaikkan role `USER` ke `PEMILIK_USAHA` apabila berhasil.
- **Akses:** Terautentikasi (wajib memiliki `whatsapp_number` pada profil).
- **Request Body:**
```json
{
  "name": "Warung Soto Cak Arif",
  "owner_name": "Arif Rahman",
  "category_id": "uuid",
  "district_id": "uuid",
  "village_id": "uuid",
  "address_street": "Jl. Majapahit No. 14",
  "latitude": -7.4481234,
  "longitude": 112.7192345,
  "whatsapp_number": "081234567890",
  "description": "Soto ayam kampung khas Lamongan halal dan terjangkau.",
  "nu_affiliation": "WARGA_NU",
  "operational_hours": "07.00 - 21.00 WIB",
  "price_range": "Rp12.000 - Rp25.000",
  "social_media_links": {
    "instagram": "https://instagram.com/sotocakarif"
  },
  "google_maps_url": "https://maps.app.goo.gl/...",
  "served_events": ["Pengajian", "Hajatan"],
  "photos": [
    {
      "storage_path": "user-uuid/photo-1.webp",
      "public_url": "https://...",
      "sort_order": 1,
      "file_size_bytes": 345120,
      "mime_type": "image/webp"
    }
  ],
  "private_doc": {
    "nib_number": "1234567890123",
    "nib_document_path": "user-uuid/nib-1.pdf"
  }
}
```
- **Validasi:** `photos` wajib 1 s.d. 3 item (maks 2MB/file); `private_doc` opsional; pemicu notifikasi In-App, Web Push, dan Email Resend untuk konfirmasi pengajuan `PENDING`.

#### `PATCH /api/businesses/[id]`
Memperbarui data usaha milik sendiri (atau perbaikan status `REVISION`, atau pengubahan usaha `APPROVED`).
- **Akses:** Pemilik usaha terkait atau `ADMIN`.
- **Perilaku Moderasi Ulang:** Jika pemilik mengubah data krusial (`name`, `category_id`, `address_street`, `district_id`, `village_id`, `latitude`, `longitude`, `description`, `whatsapp_number`, atau foto), status `APPROVED` otomatis kembali ke `PENDING` dan mengirim notifikasi moderasi ulang ke Admin. Jika yang dikirim ulang berasal dari status `REVISION`, tambahkan flag `"resubmit": true` agar status berubah kembali menjadi `PENDING`.

#### `GET /api/businesses/[id]/nib-url`
Membuat *Signed URL* berdurasi 120 detik untuk melihat file dokumen NIB dari bucket privat `business-docs-private`.
- **Akses:** Pemilik usaha terkait atau `ADMIN`.
- **Respons `200 OK`:**
```json
{
  "success": true,
  "data": {
    "nib_number": "1234567890123",
    "signed_url": "https://...supabase.co/storage/v1/object/sign/business-docs-private/...",
    "expires_in": 120
  }
}
```

---

### 2.4 Modul Dashboard Admin

#### `GET /api/admin/stats`
Ringkasan statistik keseluruhan usaha per status (`PENDING`, `APPROVED`, `REVISION`, `REJECTED`, `INACTIVE`), jumlah pemilik usaha, dan distribusi per kecamatan.
- **Akses:** Hanya `ADMIN`.

#### `GET /api/admin/businesses`
Daftar seluruh usaha lintas status untuk antrean verifikasi dan pengelolaan admin (mendukung filter `status`, `district_id`, `category_id`, `q`, dan paginasi).
- **Akses:** Hanya `ADMIN`.

#### `POST /api/admin/businesses/[id]/verify`
Memproses keputusan verifikasi admin, mencatat `verification_logs` & `activity_logs`, serta mengirim notifikasi 3 kanal (In-App, Web Push, Email Resend) ke pemilik usaha.
- **Akses:** Hanya `ADMIN`.
- **Request Body:**
```json
{
  "decision": "REVISION",
  "note": "Foto tampak depan buram dan titik pin masih di jalan raya, mohon geser tepat ke lokasi ruko."
}
```
- **Validasi:** `decision` bernilai `'APPROVED' | 'REVISION' | 'REJECTED' | 'INACTIVE'`. Field `note` **wajib diisi** untuk `REVISION` dan `REJECTED`.

#### `POST /api/admin/categories`, `PATCH /api/admin/categories/[id]`, `DELETE /api/admin/categories/[id]`
CRUD master kategori usaha. Menghapus kategori yang masih dipakai usaha akan ditolak dan disarankan menonaktifkan (`is_active: false`).
- **Akses:** Hanya `ADMIN`.

#### `GET /api/admin/users` & `PATCH /api/admin/users/[id]`
Melihat daftar pengguna dan mengelola status aktif akun (`is_active`) atau peran (`role`), tercatat di `activity_logs`.
- **Akses:** Hanya `ADMIN`.

#### `GET /api/admin/activity-logs`
Mengambil riwayat aktivitas sistem dengan filter aksi dan paginasi.
- **Akses:** Hanya `ADMIN`.

#### `GET /api/admin/export`
Mengekspor daftar usaha (mendukung query `format=csv` atau `format=xlsx`, serta filter `status`, `district_id`, `category_id`).
- **Akses:** Hanya `ADMIN`.
- **Respons:** Stream file unduhan (`text/csv` atau `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`) tanpa kolom sensitif privat kecuali opsi resmi admin terotorisasi.

---

### 2.5 Modul Internal Chat Real-Time & Notifikasi

#### `GET /api/chat/conversations`
Daftar kotak masuk percakapan milik pengguna (baik sebagai pembeli maupun pemilik usaha), diurutkan berdasarkan `last_message_at` terbaru beserta jumlah pesan belum dibaca.
- **Akses:** Terautentikasi.

#### `POST /api/chat/conversations`
Membuat atau mengambil ruang percakapan yang sudah ada untuk `business_id` tertentu.
- **Akses:** Terautentikasi (bukan pemilik usaha tersebut, usaha harus `APPROVED`).
- **Request Body:** `{ "business_id": "uuid" }`

#### `GET /api/chat/conversations/[id]/messages`
Mengambil riwayat pesan dalam percakapan dan menandai pesan lawan bicara sebagai terbaca (`is_read = true`).
- **Akses:** Peserta percakapan (`buyer_id` atau `businesses.owner_id`).

#### `POST /api/chat/messages`
Mengirim pesan baru (maks 500 karakter, sanitasi teks, rate-limit 5 pesan/menit sebelum dibalas), menyimpan ke PostgreSQL sehingga langsung tersiar melalui Supabase Realtime, dan memicu notifikasi In-App, Web Push, serta Email Resend (dengan *cooldown* 15 menit per percakapan).
- **Akses:** Peserta percakapan.
- **Request Body:**
```json
{
  "conversation_id": "uuid",
  "content": "Assalamualaikum, apakah melayani katering untuk acara pengajian hari Ahad?"
}
```

#### `GET /api/notifications` & `PATCH /api/notifications/read`
Mengambil daftar notifikasi In-App pengguna dan menandai notifikasi telah dibaca.
- **Akses:** Terautentikasi.

#### `POST /api/push/subscribe` & `DELETE /api/push/subscribe`
Mendaftarkan atau menghapus langganan Web Push (endpoint, `p256dh`, `auth`) perangkat PWA/TWA.
- **Akses:** Terautentikasi.

### 2.6 Kanal Langganan Supabase Realtime (Frontend)
Developer 2 berlangganan (*subscribe*) langsung melalui Supabase JS Client pada kanal berikut (dijamin aman oleh PostgreSQL RLS):
- `messages` (`INSERT` & `UPDATE` difilter `conversation_id=eq.<id>`) — menampilkan pesan baru dan status *read receipt* secara seketika.
- `conversations` (`UPDATE` untuk pengguna terkait) — memperbarui urutan kotak masuk dan badge belum dibaca.
- `notifications` (`INSERT` difilter `user_id=eq.<uid>`) — menampilkan toast & badge notifikasi In-App seketika.

---

## 3. Definisi Tipe TypeScript Bersama (`src/types/database.ts` & `src/types/api.ts`)

Seluruh tipe berikut menjadi acuan baku yang disalin ke codebase Next.js pada **Tugas 3**:

```typescript
export type UserRole = 'USER' | 'PEMILIK_USAHA' | 'ADMIN';

export type BusinessStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'REVISION'
  | 'REJECTED'
  | 'INACTIVE';

export type NuAffiliation = 'WARGA_NU' | 'SIMPATISAN_NU' | 'MITRA_NON_NU';

export type VillageType = 'DESA' | 'KELURAHAN';

export type ServedEvent = 'Wisuda' | 'Pengajian' | 'Haul' | 'Hajatan';

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  whatsapp_number: string | null;
  role: UserRole;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface District {
  id: string;
  code: string;
  name: string;
  center_lat: number;
  center_lng: number;
}

export interface Village {
  id: string;
  district_id: string;
  name: string;
  type: VillageType;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon_name: string;
  marker_color: string;
  sort_order: number;
  is_active: boolean;
}

export interface BusinessPhoto {
  id: string;
  business_id: string;
  storage_path: string;
  public_url: string;
  sort_order: 1 | 2 | 3;
  file_size_bytes: number;
  mime_type: 'image/jpeg' | 'image/png' | 'image/webp';
  created_at: string;
}

export interface PublicBusinessMapItem {
  id: string;
  name: string;
  category: Pick<Category, 'id' | 'name' | 'slug' | 'icon_name' | 'marker_color'>;
  district: Pick<District, 'id' | 'name'>;
  village: Pick<Village, 'id' | 'name' | 'type'>;
  latitude: number;
  longitude: number;
  nu_affiliation: NuAffiliation;
  primary_photo_url: string | null;
  short_description: string;
}

export interface PublicBusinessDetail {
  id: string;
  owner_id: string;
  name: string;
  owner_name: string;
  address_street: string;
  regency: string;
  latitude: number;
  longitude: number;
  whatsapp_number: string;
  description: string;
  nu_affiliation: NuAffiliation;
  operational_hours: string | null;
  price_range: string | null;
  social_media_links: Record<string, string>;
  google_maps_url: string | null;
  served_events: ServedEvent[];
  status: BusinessStatus;
  verified_at: string | null;
  category: Category;
  district: District;
  village: Village;
  photos: BusinessPhoto[];
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: {
    total?: number;
    page?: number;
    limit?: number;
  };
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code:
      | 'VALIDATION_ERROR'
      | 'MAPS_RESOLVE_FAILED'
      | 'OUT_OF_SIDOARJO_BOUNDS'
      | 'UNAUTHORIZED'
      | 'FORBIDDEN'
      | 'WHATSAPP_REQUIRED'
      | 'MAX_BUSINESSES_REACHED'
      | 'NOT_FOUND'
      | 'RATE_LIMITED'
      | 'INTERNAL_ERROR';
    message: string;
    details?: Record<string, string[]>;
  };
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;
```
