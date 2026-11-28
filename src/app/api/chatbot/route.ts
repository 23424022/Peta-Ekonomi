import { z } from "zod";
import { jsonError, jsonSuccess } from "@/lib/auth/guards";
import { PROTOTYPE_MAP_ITEMS } from "@/lib/data/prototype-businesses";
import {
  SIDOARJO_DESA_COUNT,
  SIDOARJO_KELURAHAN_COUNT,
  SIDOARJO_VILLAGES_MASTER,
} from "@/lib/data/sidoarjo-villages";
import { SIDOARJO_DISTRICTS } from "@/lib/sidoarjo-regions";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  isSupabaseConfigured,
  isSupabaseServiceRoleConfigured,
} from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const chatbotSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Pertanyaan tidak boleh kosong.")
    .max(300, "Pertanyaan maksimal 300 karakter."),
});

interface ChatBusinessSuggestion {
  id: string;
  name: string;
  category: string;
  location: string;
  href: string;
  mapHref: string;
}

const DEFAULT_QUICK_REPLIES = [
  "Cara daftar usaha",
  "Cari usaha di Sidoarjo",
  "Cari UNUSIDA / RSI",
  "Berapa desa terdaftar?",
];

async function searchPublicBusinesses(
  query: string
): Promise<ChatBusinessSuggestion[]> {
  const lowerQ = query.toLowerCase();
  const stopWords = new Set([
    "cari",
    "dimana",
    "di",
    "mana",
    "usaha",
    "toko",
    "ada",
    "yang",
    "ke",
    "nu",
    "sidoarjo",
    "tolong",
    "info",
    "daftar",
    "alamat",
    "lokasi",
    "rekomendasi",
    "lembaga",
    "terdekat",
  ]);
  const tokens = lowerQ
    .split(/[\s,?.!]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !stopWords.has(t));

  if (isSupabaseConfigured()) {
    try {
      const db = isSupabaseServiceRoleConfigured()
        ? createSupabaseAdminClient()
        : await createSupabaseServerClient();

      const { data } = await db
        .from("businesses")
        .select(
          `
          id,
          name,
          description,
          category:categories!inner(name),
          district:districts!inner(name),
          village:villages!inner(name)
          `
        )
        .eq("status", "APPROVED")
        .order("verified_at", { ascending: false, nullsFirst: false })
        .limit(80);

      if (data && data.length > 0) {
        const mapped = data.map((row) => {
          const cat = Array.isArray(row.category) ? row.category[0] : row.category;
          const dist = Array.isArray(row.district) ? row.district[0] : row.district;
          const vil = Array.isArray(row.village) ? row.village[0] : row.village;
          const location = [vil?.name, dist?.name ? `Kec. ${dist.name}` : ""]
            .filter(Boolean)
            .join(", ");
          const searchable =
            `${row.name} ${row.description ?? ""} ${cat?.name ?? ""} ${location}`.toLowerCase();

          return {
            item: {
              id: row.id,
              name: row.name,
              category: cat?.name ?? "Umum",
              location: location || "Kabupaten Sidoarjo",
              href: `/usaha/${row.id}`,
              mapHref: `/peta?fokus=${encodeURIComponent(row.id)}`,
            },
            score:
              tokens.length === 0
                ? 1
                : tokens.reduce(
                    (acc, tok) => (searchable.includes(tok) ? acc + 1 : acc),
                    0
                  ),
          };
        });

        const matched = mapped
          .filter((x) => x.score > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, 4)
          .map((x) => x.item);

        if (matched.length > 0) return matched;
      }
    } catch {
      // fallback ke direktori prototipe di bawah
    }
  }

  return PROTOTYPE_MAP_ITEMS.map((item) => {
    const location = `${item.village.name}, Kec. ${item.district.name}`;
    const searchable =
      `${item.name} ${item.short_description} ${item.category.name} ${location}`.toLowerCase();
    const score =
      tokens.length === 0
        ? 1
        : tokens.reduce(
            (acc, tok) => (searchable.includes(tok) ? acc + 1 : acc),
            0
          );
    return {
      item: {
        id: item.id,
        name: item.name,
        category: item.category.name,
        location,
        href: `/usaha/${item.id}`,
        mapHref: `/peta?fokus=${encodeURIComponent(item.id)}`,
      },
      score,
    };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.item);
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("VALIDATION_ERROR", "Format permintaan tidak valid.", 400);
  }

  const parsed = chatbotSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Pertanyaan tidak valid.",
      400
    );
  }

  const message = parsed.data.message;
  const q = message.toLowerCase();

  // 1. Cek niat FAQ: Cara daftar / tambah usaha
  if (
    /(cara|bagaimana|gimana|syarat|mau|ingin).*(daftar|tambah|ajukan|upload).*usaha/i.test(
      q
    ) ||
    q === "cara daftar usaha"
  ) {
    return jsonSuccess({
      reply:
        "Untuk mendaftarkan usaha warga NU Sidoarjo:\n1. Masuk/daftar di menu Masuk (atau pakai Google / OTP 6 digit).\n2. Buka Dashboard -> Tambah Usaha Baru.\n3. Isi nama usaha, kecamatan & desa, pilih titik lokasi langsung di peta (khusus area Kab. Sidoarjo) atau klik 'Gunakan Lokasi Saya Saat Ini', lalu unggah minimal 1 foto.\n4. Admin PCNU/LPNU akan memverifikasi pengajuan sebelum tayang di peta publik.",
      businesses: [],
      quickReplies: ["Cari usaha di Sidoarjo", "Syarat verifikasi admin", "Cek batas wilayah"],
    });
  }

  // 2. Cek niat FAQ: Admin / verifikasi
  if (/verifikasi|pending|revisi|admin\s*pcnu|lpnu/i.test(q)) {
    return jsonSuccess({
      reply:
        "Setiap pengajuan usaha baru berstatus Menunggu Verifikasi oleh Admin PCNU/LPNU Kabupaten Sidoarjo. Jika ada data yang perlu dilengkapi (foto/alamat/koordinat), status berubah menjadi Perlu Revisi beserta catatan dari admin. Nomor/berkas NIB bersifat 100% privat dan tidak tampil di peta publik.",
      businesses: [],
      quickReplies: ["Cara daftar usaha", "Cari usaha di Sidoarjo", "Berapa desa terdaftar?"],
    });
  }

  // 3. Cek niat FAQ: Wilayah Sidoarjo, jumlah kecamatan/desa, batas area
  if (
    /berapa.*(desa|kelurahan|kecamatan)|wilayah|batas.*(sidoarjo|peta)|area/i.test(
      q
    )
  ) {
    return jsonSuccess({
      reply: `Peta Perekonomian NU mencakup seluruh Kabupaten Sidoarjo: 18 Kecamatan, ${SIDOARJO_DESA_COUNT} Desa, dan ${SIDOARJO_KELURAHAN_COUNT} Kelurahan (${SIDOARJO_VILLAGES_MASTER.length} wilayah administratif). Penentuan titik pin usaha dikunci ketat hanya di dalam batas Kabupaten Sidoarjo.`,
      businesses: [],
      quickReplies: ["Cari UNUSIDA / RSI", "Cara daftar usaha", "Cari usaha di Waru"],
    });
  }

  // 4. Cek niat FAQ: Login / OTP / Google
  if (/login|masuk|daftar akun|otp|google/i.test(q)) {
    return jsonSuccess({
      reply:
        "Pemilik Usaha & warga NU masuk lewat halaman /login (bisa pakai Email + Kata Sandi atau Google). Untuk pendaftaran email baru, masukkan kode OTP 6 digit yang dikirim ke email Anda. Halaman /admin/login khusus untuk pengurus verifikator PCNU/LPNU.",
      businesses: [],
      quickReplies: ["Cara daftar usaha", "Cari usaha di Sidoarjo"],
    });
  }

  // 5. Cek kecamatan atau desa spesifik jika disebut
  const matchedDistrict = SIDOARJO_DISTRICTS.find((d) =>
    q.includes(d.name.toLowerCase())
  );
  const matchedVillage = SIDOARJO_VILLAGES_MASTER.find((v) =>
    q.includes(v.name.toLowerCase())
  );

  // 6. Pencarian usaha/lembaga nyata
  const businesses = await searchPublicBusinesses(message);

  if (businesses.length > 0) {
    const contextPrefix = matchedVillage
      ? `Berikut hasil terkait wilayah ${matchedVillage.name}:`
      : matchedDistrict
      ? `Berikut hasil usaha/lembaga di Kecamatan ${matchedDistrict.name}:`
      : "Berikut usaha & lembaga NU terverifikasi yang cocok dengan pencarian Anda:";

    return jsonSuccess({
      reply: contextPrefix,
      businesses,
      quickReplies: ["Cara daftar usaha", "Berapa desa terdaftar?", "Cari di kecamatan lain"],
    });
  }

  if (matchedDistrict || matchedVillage) {
    const areaName = matchedVillage
      ? `${matchedVillage.type === "KELURAHAN" ? "Kel." : "Desa"} ${matchedVillage.name}`
      : `Kecamatan ${matchedDistrict?.name}`;
    return jsonSuccess({
      reply: `Wilayah ${areaName} tercatat di direktori Kabupaten Sidoarjo, namun belum ada usaha terverifikasi yang cocok dengan kata kunci tersebut. Anda bisa membuka /peta untuk melihat seluruh titik atau mendaftarkan usaha di wilayah ini.`,
      businesses: [],
      quickReplies: ["Cara daftar usaha", "Cari UNUSIDA / RSI", "Berapa desa terdaftar?"],
    });
  }

  return jsonSuccess({
    reply:
      "Halo! Saya Asisten Peta Perekonomian NU Sidoarjo. Anda bisa menanyakan lokasi usaha/lembaga NU (misal: UNUSIDA, RSI, BMT, kuliner), info 18 kecamatan & 318 desa, atau cara mendaftarkan usaha.",
    businesses: [],
    quickReplies: DEFAULT_QUICK_REPLIES,
  });
}
