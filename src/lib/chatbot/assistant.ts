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

export interface ChatBusinessSuggestion {
  id: string;
  name: string;
  category: string;
  location: string;
  href: string;
  mapHref: string;
  operationalHours?: string | null;
  priceRange?: string | null;
}

export interface ChatbotReplyPayload {
  reply: string;
  businesses: ChatBusinessSuggestion[];
  quickReplies: string[];
}

export const DEFAULT_QUICK_REPLIES = [
  "Cara daftar usaha",
  "Cari usaha di Sidoarjo",
  "Cari UNUSIDA / RSI",
  "Berapa desa terdaftar?",
];

const STOP_WORDS = new Set([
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

export async function searchPublicBusinesses(
  query: string
): Promise<ChatBusinessSuggestion[]> {
  const lowerQ = query.toLowerCase();
  const tokens = lowerQ
    .split(/[\s,?.!]+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));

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
          operational_hours,
          price_range,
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
          const cat = Array.isArray(row.category)
            ? row.category[0]
            : row.category;
          const dist = Array.isArray(row.district)
            ? row.district[0]
            : row.district;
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
              operationalHours: row.operational_hours ?? null,
              priceRange: row.price_range ?? null,
            } satisfies ChatBusinessSuggestion,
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
      } satisfies ChatBusinessSuggestion,
      score,
    };
  })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => x.item);
}

export async function generateChatbotReply(
  message: string
): Promise<ChatbotReplyPayload> {
  const q = message.trim().toLowerCase();

  if (
    /(cara|bagaimana|gimana|syarat|mau|ingin).*(daftar|tambah|ajukan|upload).*usaha/i.test(
      q
    ) ||
    q === "cara daftar usaha"
  ) {
    return {
      reply:
        "Untuk mendaftarkan usaha warga NU Sidoarjo:\n1. Masuk/daftar di menu Masuk (bisa pakai Google, Email + OTP 6 digit, atau langsung lewat WhatsApp ini).\n2. Buka Dashboard -> Tambah Usaha Baru (atau ketik *daftar* di chat WhatsApp).\n3. Isi nama usaha, kecamatan & desa, jam operasional, rentang harga, serta titik lokasi di dalam Kab. Sidoarjo.\n4. Admin PCNU/LPNU akan memverifikasi pengajuan sebelum tayang di peta publik.",
      businesses: [],
      quickReplies: [
        "Cari usaha di Sidoarjo",
        "Syarat verifikasi admin",
        "Cek batas wilayah",
      ],
    };
  }

  if (/verifikasi|pending|revisi|admin\s*pcnu|lpnu/i.test(q)) {
    return {
      reply:
        "Setiap pengajuan usaha baru berstatus Menunggu Verifikasi oleh Admin PCNU/LPNU Kabupaten Sidoarjo. Jika ada data yang perlu dilengkapi (foto/alamat/koordinat), status berubah menjadi Perlu Revisi beserta catatan dari admin. Nomor/berkas NIB bersifat 100% privat dan tidak tampil di peta publik.",
      businesses: [],
      quickReplies: [
        "Cara daftar usaha",
        "Cari usaha di Sidoarjo",
        "Berapa desa terdaftar?",
      ],
    };
  }

  if (
    /berapa.*(desa|kelurahan|kecamatan)|wilayah|batas.*(sidoarjo|peta)|area/i.test(
      q
    )
  ) {
    return {
      reply: `Peta Perekonomian NU Sidoarjo mencakup seluruh Kabupaten Sidoarjo: 18 Kecamatan, ${SIDOARJO_DESA_COUNT} Desa, dan ${SIDOARJO_KELURAHAN_COUNT} Kelurahan (${SIDOARJO_VILLAGES_MASTER.length} wilayah administratif). Penentuan titik pin usaha dikunci ketat hanya di dalam batas Kabupaten Sidoarjo.`,
      businesses: [],
      quickReplies: [
        "Cari UNUSIDA / RSI",
        "Cara daftar usaha",
        "Cari usaha di Waru",
      ],
    };
  }

  if (/login|masuk|daftar akun|otp|google|whatsapp/i.test(q)) {
    return {
      reply:
        "Pemilik Usaha & warga NU bisa masuk lewat halaman /login (Email + Kata Sandi atau Google), pakai kode OTP 6 digit saat daftar email baru, atau ketik *masuk* di chatbot WhatsApp dengan nomor terdaftar. Halaman /admin/login khusus pengurus verifikator PCNU/LPNU.",
      businesses: [],
      quickReplies: ["Cara daftar usaha", "Cari usaha di Sidoarjo"],
    };
  }

  const matchedDistrict = SIDOARJO_DISTRICTS.find((d) =>
    q.includes(d.name.toLowerCase())
  );
  const matchedVillage = SIDOARJO_VILLAGES_MASTER.find((v) =>
    q.includes(v.name.toLowerCase())
  );

  const businesses = await searchPublicBusinesses(message);

  if (businesses.length > 0) {
    const contextPrefix = matchedVillage
      ? `Berikut hasil terkait wilayah ${matchedVillage.name}:`
      : matchedDistrict
      ? `Berikut hasil usaha/lembaga di Kecamatan ${matchedDistrict.name}:`
      : "Berikut usaha & lembaga NU terverifikasi yang cocok dengan pencarian Anda:";

    return {
      reply: contextPrefix,
      businesses,
      quickReplies: [
        "Cara daftar usaha",
        "Berapa desa terdaftar?",
        "Cari di kecamatan lain",
      ],
    };
  }

  if (matchedDistrict || matchedVillage) {
    const areaName = matchedVillage
      ? `${matchedVillage.type === "KELURAHAN" ? "Kel." : "Desa"} ${matchedVillage.name}`
      : `Kecamatan ${matchedDistrict?.name}`;
    return {
      reply: `Wilayah ${areaName} tercatat di direktori Kabupaten Sidoarjo, namun belum ada usaha terverifikasi yang cocok dengan kata kunci tersebut. Anda bisa membuka /peta untuk melihat seluruh titik atau mendaftarkan usaha di wilayah ini.`,
      businesses: [],
      quickReplies: [
        "Cara daftar usaha",
        "Cari UNUSIDA / RSI",
        "Berapa desa terdaftar?",
      ],
    };
  }

  return {
    reply:
      "Halo! Saya Asisten Peta Perekonomian NU Sidoarjo. Anda bisa menanyakan lokasi usaha/lembaga NU (misal: UNUSIDA, RSI, BMT, kuliner), info 18 kecamatan & 318 desa, atau cara mendaftarkan usaha.",
    businesses: [],
    quickReplies: DEFAULT_QUICK_REPLIES,
  };
}

export function formatChatbotReplyForWhatsApp(
  payload: ChatbotReplyPayload,
  baseUrl: string
): string {
  const cleanBase = baseUrl.replace(/\/+$/, "");
  if (!payload.businesses || payload.businesses.length === 0) {
    return payload.reply;
  }

  const lines = payload.businesses.map((biz, idx) => {
    const details = [
      `${idx + 1}. *${biz.name}*`,
      `   ${biz.category} • ${biz.location}`,
    ];
    if (biz.operationalHours) {
      details.push(`   Jam: ${biz.operationalHours}`);
    }
    if (biz.priceRange) {
      details.push(`   Harga: ${biz.priceRange}`);
    }
    if (cleanBase) {
      details.push(`   Detail: ${cleanBase}${biz.href}`);
    }
    return details.join("\n");
  });

  return `${payload.reply}\n\n${lines.join("\n\n")}`;
}
