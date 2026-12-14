import {
  PROTOTYPE_CATEGORIES,
  PROTOTYPE_MAP_ITEMS,
} from "@/lib/data/prototype-businesses";
import {
  SIDOARJO_DESA_COUNT,
  SIDOARJO_KELURAHAN_COUNT,
  SIDOARJO_VILLAGES_MASTER,
} from "@/lib/data/sidoarjo-villages";
import {
  generateLlmChatbotReply,
  isChatbotLlmConfigured,
  type ChatHistoryTurn,
  type LlmSuggestedAction,
} from "@/lib/chatbot/llm";
import {
  retrieveRagContext,
  type RagSourceReference,
} from "@/lib/rag/retrieve";
import {
  hydrateBusinessesByIds,
  queryStructuredPlatformContext,
} from "@/lib/rag/structured-query";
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

export interface ChatActionLink {
  label: string;
  href: string;
}

export interface RagExecutionMeta {
  used: boolean;
  status: "ok" | "no_relevant_context" | "degraded" | "unavailable";
  retrievedCount: number;
  errorReason?: string;
}

export interface ChatbotReplyPayload {
  reply: string;
  businesses: ChatBusinessSuggestion[];
  quickReplies: string[];
  actions?: ChatActionLink[];
  sources?: RagSourceReference[];
  rag?: RagExecutionMeta;
}

export interface ChatbotGenerateOptions {
  channel?: "web" | "whatsapp";
  history?: ChatHistoryTurn[];
}

export type { ChatHistoryTurn };

export const DEFAULT_QUICK_REPLIES = [
  "Cari kuliner Sidoarjo",
  "Daftar 18 kecamatan",
  "Cara daftar usaha",
  "Cari UNUSIDA / RSI",
];

const STOP_WORDS = new Set([
  "ada",
  "aja",
  "aku",
  "alamat",
  "apa",
  "apaan",
  "apakah",
  "area",
  "atau",
  "bagaimana",
  "bagus",
  "banget",
  "bantu",
  "bantuan",
  "berapa",
  "berada",
  "bisakah",
  "bisa",
  "buat",
  "bu",
  "butuh",
  "cari",
  "carikan",
  "cariin",
  "daerah",
  "daftar",
  "dalam",
  "dan",
  "dari",
  "dekat",
  "dengan",
  "desa",
  "di",
  "dimana",
  "disini",
  "dong",
  "enak",
  "ga",
  "gak",
  "gimana",
  "gratis",
  "halo",
  "hai",
  "info",
  "informasi",
  "ingin",
  "ini",
  "itu",
  "jadi",
  "juga",
  "kab",
  "kabupaten",
  "kak",
  "kalau",
  "kami",
  "kapan",
  "kasih",
  "ke",
  "kec",
  "kecamatan",
  "kel",
  "kelurahan",
  "kita",
  "kok",
  "kunjungi",
  "lain",
  "lagi",
  "lembaga",
  "lihat",
  "list",
  "lokasi",
  "mana",
  "mas",
  "mau",
  "mbak",
  "min",
  "minta",
  "murah",
  "nah",
  "nih",
  "nggak",
  "nu",
  "nya",
  "pak",
  "peta",
  "pilih",
  "punya",
  "rekomendasi",
  "saja",
  "sama",
  "saya",
  "sekitar",
  "seluruh",
  "semua",
  "seperti",
  "sidoarjo",
  "sih",
  "silakan",
  "tampil",
  "tampilkan",
  "tempat",
  "tentang",
  "terbaru",
  "terbaik",
  "terdekat",
  "terdaftar",
  "terima",
  "terverifikasi",
  "tidak",
  "tolong",
  "toko",
  "tunjukkan",
  "untuk",
  "usaha",
  "umkm",
  "warga",
  "web",
  "wilayah",
  "ya",
  "yah",
  "yang",
]);

const CATEGORY_SYNONYM_GROUPS: Array<{
  triggers: string[];
  boostTerms: string[];
}> = [
  {
    triggers: [
      "kuliner",
      "makan",
      "makanan",
      "minum",
      "minuman",
      "warung",
      "resto",
      "restoran",
      "bakso",
      "soto",
      "rawon",
      "nasi",
      "mie",
      "kopi",
      "kafe",
      "cafe",
      "jajan",
      "jajanan",
      "kue",
      "roti",
      "camilan",
    ],
    boostTerms: ["kuliner", "minuman", "warung", "makanan"],
  },
  {
    triggers: [
      "katering",
      "catering",
      "kotak",
      "tumpeng",
      "hajatan",
      "pengajian",
      "aqiqah",
    ],
    boostTerms: ["katering", "acara"],
  },
  {
    triggers: [
      "kesehatan",
      "sehat",
      "rs",
      "rsu",
      "rsi",
      "sakit",
      "klinik",
      "dokter",
      "berobat",
      "apotek",
      "herbal",
      "jamu",
      "bekam",
    ],
    boostTerms: ["kesehatan", "herbal", "rumah sakit", "klinik", "rsi"],
  },
  {
    triggers: [
      "pendidikan",
      "sekolah",
      "kampus",
      "kuliah",
      "universitas",
      "institut",
      "madrasah",
      "pesantren",
      "pondok",
      "smk",
      "sma",
      "smp",
      "maarif",
      "unusida",
      "pelatihan",
    ],
    boostTerms: ["pendidikan", "pelatihan", "kampus", "pesantren", "ma'arif"],
  },
  {
    triggers: [
      "lembaga",
      "koperasi",
      "bmt",
      "syariah",
      "keuangan",
      "pcnu",
      "mwc",
      "lazisnu",
      "lpnu",
    ],
    boostTerms: ["lembaga", "koperasi", "bmt"],
  },
  {
    triggers: [
      "bengkel",
      "servis",
      "service",
      "motor",
      "mobil",
      "otomotif",
      "ban",
      "oli",
    ],
    boostTerms: ["bengkel", "otomotif"],
  },
  {
    triggers: [
      "busana",
      "baju",
      "pakaian",
      "muslim",
      "muslimah",
      "hijab",
      "jilbab",
      "sarung",
      "koko",
      "peci",
      "konveksi",
      "jahit",
      "batik",
    ],
    boostTerms: ["busana", "konveksi"],
  },
  {
    triggers: [
      "percetakan",
      "cetak",
      "print",
      "printing",
      "banner",
      "spanduk",
      "undangan",
      "stiker",
      "desain",
      "sablon",
    ],
    boostTerms: ["percetakan", "kreatif"],
  },
  {
    triggers: ["kelontong", "sembako", "mart", "minimarket", "grosir", "beras"],
    boostTerms: ["kelontong", "sembako"],
  },
  {
    triggers: [
      "bangunan",
      "properti",
      "kontraktor",
      "renovasi",
      "material",
      "tukang",
    ],
    boostTerms: ["bangunan", "properti"],
  },
  {
    triggers: [
      "pertanian",
      "perikanan",
      "tambak",
      "bandeng",
      "udang",
      "ikan",
      "lele",
      "olahan",
    ],
    boostTerms: ["tambak", "olahan", "bandeng", "pertanian"],
  },
];

const PURE_GREETING_RE =
  /^(assalamu'?alaikum(\s+warahmatullahi\s+wabarakatuh)?|wa'?alaikumsalam|salam(\s+sejahtera)?|halo+|hai+|hi+|hello+|hey+|permisi|punten|p|ping|tes|test|(selamat\s+)?(pagi|siang|sore|malam))(\s+(min|admin|kak|mas|mbak|pak|bu|gan|bot|asisten|nu))?$/i;

const THANKS_RE =
  /^(terima\s*kasih(\s+banyak)?|makasih(\s+banyak)?|mksh|trims|thank\s*you|thanks|tq|ty|alhamdulillah|ok|oke+|okey|siap|mantap|sip+|jos+|baik)(\s+(min|admin|kak|mas|mbak|pak|bu|ya|yah|sama\s*sama))?$/i;

const ABOUT_HELP_RE =
  /^(ini\s*(web|website|aplikasi|app|situs|peta|portal)?\s*apa|apa\s*(ini|itu)(\s*(peta|web|aplikasi|nu))?|tentang(\s*(web|aplikasi|peta|situs|ini))?|kamu\s*siapa|siapa\s*(kamu|anda)|bisa\s*(bantu|ngapain)\s*apa(\s*saja)?|cara\s*pakai|gimana\s*cara\s*pakai|fitur(\s*apa\s*saja)?|bantuan|help|menu|panduan)$/i;

const DISTRICTS_SORTED_BY_LEN = [...SIDOARJO_DISTRICTS].sort(
  (a, b) => b.name.length - a.name.length
);
const VILLAGES_SORTED_BY_LEN = [...SIDOARJO_VILLAGES_MASTER].sort(
  (a, b) => b.name.length - a.name.length
);

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasWordMatch(haystack: string, needle: string): boolean {
  const cleanNeedle = needle.trim().toLowerCase();
  if (!cleanNeedle) return false;
  const re = new RegExp(
    `(^|[^\\p{L}\\p{N}])${escapeRegex(cleanNeedle)}(?=$|[^\\p{L}\\p{N}])`,
    "iu"
  );
  return re.test(haystack);
}

function extractQueryTerms(query: string): {
  tokens: string[];
  expandedTerms: string[];
  rawPhrase: string;
} {
  const normalized = query
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s'-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

  const rawWords = normalized
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean);

  const tokens = rawWords.filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
  const boosted = new Set<string>(tokens);

  for (const token of tokens) {
    for (const group of CATEGORY_SYNONYM_GROUPS) {
      if (group.triggers.some((t) => token === t || normalized.includes(t))) {
        for (const term of group.boostTerms) {
          boosted.add(term);
        }
      }
    }
  }

  return {
    tokens,
    expandedTerms: Array.from(boosted),
    rawPhrase: tokens.join(" "),
  };
}

function scoreBusinessCandidate(
  candidate: {
    name: string;
    description: string;
    categoryName: string;
    districtName: string;
    villageName: string;
  },
  queryInfo: { tokens: string[]; expandedTerms: string[]; rawPhrase: string },
  explicitDistrictName?: string | null,
  explicitVillageName?: string | null
): number {
  const nameLower = candidate.name.toLowerCase();
  const catLower = candidate.categoryName.toLowerCase();
  const distLower = candidate.districtName.toLowerCase();
  const vilLower = candidate.villageName.toLowerCase();
  const descLower = candidate.description.toLowerCase();

  let score = 0;

  if (queryInfo.rawPhrase.length >= 3 && nameLower.includes(queryInfo.rawPhrase)) {
    score += 12;
  }

  if (
    explicitDistrictName &&
    distLower === explicitDistrictName.toLowerCase()
  ) {
    score += 6;
  }

  if (explicitVillageName && vilLower === explicitVillageName.toLowerCase()) {
    score += 7;
  }

  const termsToCheck =
    queryInfo.expandedTerms.length > 0
      ? queryInfo.expandedTerms
      : queryInfo.tokens;

  for (const term of termsToCheck) {
    const isOriginal = queryInfo.tokens.includes(term);
    const weight = isOriginal ? 1 : 0.7;

    if (term.length <= 4) {
      if (hasWordMatch(nameLower, term)) score += 6 * weight;
      else if (hasWordMatch(catLower, term)) score += 4 * weight;
      else if (hasWordMatch(vilLower, term) || hasWordMatch(distLower, term)) {
        score += 3 * weight;
      } else if (hasWordMatch(descLower, term)) {
        score += 1.5 * weight;
      }
    } else {
      if (nameLower.includes(term)) score += 6 * weight;
      else if (catLower.includes(term)) score += 4 * weight;
      else if (vilLower.includes(term) || distLower.includes(term)) {
        score += 3 * weight;
      } else if (descLower.includes(term)) {
        score += 1.5 * weight;
      }
    }
  }

  return score;
}

async function getDatabaseSnapshotMeta(): Promise<{
  hasAnyRecords: boolean;
  approvedCount: number;
  categoryNames: string[];
}> {
  if (!isSupabaseConfigured()) {
    return {
      hasAnyRecords: false,
      approvedCount: PROTOTYPE_MAP_ITEMS.length,
      categoryNames: PROTOTYPE_CATEGORIES.map((c) => c.name),
    };
  }

  try {
    const db = isSupabaseServiceRoleConfigured()
      ? createSupabaseAdminClient()
      : await createSupabaseServerClient();

    const [anyRes, approvedRes, categoriesRes] = await Promise.all([
      db.from("businesses").select("id", { count: "exact", head: true }),
      db
        .from("businesses")
        .select("id", { count: "exact", head: true })
        .eq("status", "APPROVED"),
      db
        .from("categories")
        .select("name")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
    ]);

    const hasAnyRecords = (anyRes.count ?? 0) > 0;
    const categoryNames =
      categoriesRes.data && categoriesRes.data.length > 0
        ? categoriesRes.data.map((c) => c.name)
        : PROTOTYPE_CATEGORIES.map((c) => c.name);

    return {
      hasAnyRecords,
      approvedCount: hasAnyRecords
        ? approvedRes.count ?? 0
        : PROTOTYPE_MAP_ITEMS.length,
      categoryNames,
    };
  } catch {
    return {
      hasAnyRecords: false,
      approvedCount: PROTOTYPE_MAP_ITEMS.length,
      categoryNames: PROTOTYPE_CATEGORIES.map((c) => c.name),
    };
  }
}

export async function searchPublicBusinesses(
  query: string,
  options?: {
    explicitDistrictName?: string | null;
    explicitVillageName?: string | null;
    allowUnfilteredBrowse?: boolean;
  }
): Promise<ChatBusinessSuggestion[]> {
  const queryInfo = extractQueryTerms(query);
  const hasExplicitArea = Boolean(
    options?.explicitDistrictName || options?.explicitVillageName
  );

  if (
    queryInfo.tokens.length === 0 &&
    !hasExplicitArea &&
    !options?.allowUnfilteredBrowse
  ) {
    return [];
  }

  if (isSupabaseConfigured()) {
    try {
      const db = isSupabaseServiceRoleConfigured()
        ? createSupabaseAdminClient()
        : await createSupabaseServerClient();

      const [anyRes, listRes] = await Promise.all([
        db.from("businesses").select("id", { count: "exact", head: true }),
        db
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
          .limit(120),
      ]);

      const hasAnyDatabaseRecords = (anyRes.count ?? 0) > 0;
      const data = listRes.data ?? [];

      if (hasAnyDatabaseRecords) {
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

          const item: ChatBusinessSuggestion = {
            id: row.id,
            name: row.name,
            category: cat?.name ?? "Umum",
            location: location || "Kabupaten Sidoarjo",
            href: `/usaha/${row.id}`,
            mapHref: `/peta?fokus=${encodeURIComponent(row.id)}`,
            operationalHours: row.operational_hours ?? null,
            priceRange: row.price_range ?? null,
          };

          const baseScore = scoreBusinessCandidate(
            {
              name: row.name,
              description: row.description ?? "",
              categoryName: cat?.name ?? "",
              districtName: dist?.name ?? "",
              villageName: vil?.name ?? "",
            },
            queryInfo,
            options?.explicitDistrictName,
            options?.explicitVillageName
          );

          const score =
            queryInfo.tokens.length === 0 &&
            !hasExplicitArea &&
            options?.allowUnfilteredBrowse
              ? 1
              : baseScore;

          return { item, score };
        });

        return mapped
          .filter((x) => x.score > 0)
          .sort((a, b) => b.score - a.score)
          .slice(0, 4)
          .map((x) => x.item);
      }
    } catch {
      // fallback ke direktori prototipe di bawah jika Supabase gagal dihubungi
    }
  }

  return PROTOTYPE_MAP_ITEMS.map((item) => {
    const location = `${item.village.name}, Kec. ${item.district.name}`;
    const baseScore = scoreBusinessCandidate(
      {
        name: item.name,
        description: item.short_description,
        categoryName: item.category.name,
        districtName: item.district.name,
        villageName: item.village.name,
      },
      queryInfo,
      options?.explicitDistrictName,
      options?.explicitVillageName
    );
    const score =
      queryInfo.tokens.length === 0 &&
      !hasExplicitArea &&
      options?.allowUnfilteredBrowse
        ? 1
        : baseScore;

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

function detectAreaFromText(q: string) {
  const hasExplicitKecSidoarjo = /\b(kec|kecamatan)\s+sidoarjo\b/i.test(q);
  const nonRegencySidoarjoDistrict = DISTRICTS_SORTED_BY_LEN.find(
    (d) => d.name.toLowerCase() !== "sidoarjo" && hasWordMatch(q, d.name)
  );
  const matchedDistrict =
    nonRegencySidoarjoDistrict ??
    (hasExplicitKecSidoarjo
      ? SIDOARJO_DISTRICTS.find((d) => d.name === "Sidoarjo")
      : undefined);

  const matchedVillage = VILLAGES_SORTED_BY_LEN.find(
    (v) =>
      v.name.toLowerCase() !== "sidoarjo" &&
      (!matchedDistrict ||
        v.district_id.endsWith(`-${matchedDistrict.code}`) ||
        hasWordMatch(q, v.name)) &&
      hasWordMatch(q, v.name)
  );

  return { matchedDistrict, matchedVillage };
}

function buildWhatsappHelpUrl(): string | null {
  const rawNumber = process.env.NEXT_PUBLIC_WA_BOT_NUMBER?.trim();
  if (!rawNumber) return null;
  let digits = rawNumber.replace(/\D/g, "");
  if (!digits) return null;
  if (digits.startsWith("0")) {
    digits = `62${digits.slice(1)}`;
  } else if (!digits.startsWith("62")) {
    digits = `62${digits}`;
  }
  const text = encodeURIComponent(
    "Assalamu'alaikum, saya membutuhkan bantuan terkait Peta Perekonomian NU Sidoarjo."
  );
  return `https://wa.me/${digits}?text=${text}`;
}

function isPlatformRelatedQuery(q: string): boolean {
  return /\b(peta|nu|pcnu|lpnu|mwc|sidoarjo|usaha|umkm|toko|warung|kafe|kuliner|katering|minuman|bakso|soto|kopi|makan|restoran|bengkel|servis|motor|mobil|sekolah|pesantren|ponpes|madrasah|unusida|ypm|klinik|rsi|rs\b|apotek|kesehatan|herbal|bmt|koperasi|konveksi|busana|sembako|kelontong|percetakan|desain|bangunan|properti|pertanian|perikanan|tambak|bandeng|lele|logistik|wisata|hotel|skala|mikro|kecil|menengah|afiliasi|statistik|jaringan|kemitraan|mitra|daftar|verifikasi|revisi|nib|login|masuk|akun|chat|hubungi|pemilik|kecamatan|desa|kelurahan|alamat|lokasi|harga|jam\s*buka)\b/i.test(
    q
  );
}

function buildOutOfContextReply(
  channel: "web" | "whatsapp"
): ChatbotReplyPayload {
  const waUrl = buildWhatsappHelpUrl();
  if (channel === "whatsapp") {
    return {
      reply:
        "Maaf, pertanyaan tersebut di luar konteks Peta Perekonomian NU Sidoarjo. Silakan ajukan pertanyaan yang berkaitan dengan usaha warga NU, wilayah Sidoarjo, pendaftaran usaha, atau layanan Peta Perekonomian NU Sidoarjo.\n\nJika membutuhkan bantuan lebih lanjut, silakan ketik *menu*, *daftar*, *masuk*, atau sampaikan kendala Anda terkait layanan kami.",
      businesses: [],
      quickReplies: DEFAULT_QUICK_REPLIES,
      actions: [{ label: "Jelajahi Peta Usaha", href: "/peta" }],
    };
  }

  const actions: ChatActionLink[] = [];
  if (waUrl) {
    actions.push({ label: "Chat via WhatsApp", href: waUrl });
  }
  actions.push({ label: "Jelajahi Peta Usaha", href: "/peta" });

  return {
    reply:
      "Maaf, pertanyaan tersebut di luar konteks Peta Perekonomian NU Sidoarjo. Silakan ajukan pertanyaan yang berkaitan dengan usaha warga NU, wilayah Sidoarjo, pendaftaran usaha, statistik, atau layanan Peta Perekonomian NU Sidoarjo.\n\nJika membutuhkan bantuan lebih lanjut, silakan hubungi kami melalui WhatsApp.",
    businesses: [],
    quickReplies: DEFAULT_QUICK_REPLIES,
    actions,
  };
}

function mapSuggestedAction(
  action: LlmSuggestedAction,
  districtName?: string | null
): ChatActionLink[] {
  if (!action) return [];
  switch (action) {
    case "peta":
      return [
        {
          label: "Buka Peta Usaha",
          href: districtName
            ? `/peta?kecamatan=${encodeURIComponent(districtName)}`
            : "/peta",
        },
      ];
    case "daftar":
      return [{ label: "Daftarkan Usaha", href: "/dashboard/usaha/baru" }];
    case "login":
      return [{ label: "Halaman Masuk", href: "/login" }];
    case "register":
      return [{ label: "Buat Akun Baru", href: "/register" }];
    case "dashboard":
      return [{ label: "Buka Dashboard Usaha", href: "/dashboard" }];
    case "whatsapp": {
      const waUrl = buildWhatsappHelpUrl();
      const links: ChatActionLink[] = [];
      if (waUrl) {
        links.push({ label: "Chat via WhatsApp", href: waUrl });
      }
      links.push({ label: "Jelajahi Peta Usaha", href: "/peta" });
      return links;
    }
    default:
      return [];
  }
}

function mergeBusinessSuggestions(
  primary: ChatBusinessSuggestion[],
  secondary: ChatBusinessSuggestion[]
): ChatBusinessSuggestion[] {
  const merged: ChatBusinessSuggestion[] = [];
  const seenIds = new Set<string>();

  for (const item of [...primary, ...secondary]) {
    if (seenIds.has(item.id)) continue;
    seenIds.add(item.id);
    merged.push(item);
    if (merged.length >= 4) break;
  }

  return merged;
}

export async function generateChatbotReply(
  message: string,
  options?: ChatbotGenerateOptions
): Promise<ChatbotReplyPayload> {
  const channel = options?.channel ?? "web";
  const raw = message.trim();
  const q = raw.toLowerCase().replace(/\s+/g, " ");
  const cleanAlpha = q
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

  // Alur RAG + Hybrid SQL + Gemini AI LLM (tetap tangani kegagalan retrieval secara jujur)
  if (raw && isChatbotLlmConfigured()) {
    const { matchedDistrict, matchedVillage } = detectAreaFromText(q);
    const allowUnfilteredBrowse =
      Boolean(matchedDistrict || matchedVillage) ||
      /\b(cari\s+usaha|usaha\s+di\s+sidoarjo|semua\s+usaha|rekomendasi|tampilkan\s+usaha)\b/i.test(
        q
      );

    const [ragResult, structuredCtx, keywordBusinesses] = await Promise.all([
      retrieveRagContext(raw),
      queryStructuredPlatformContext({
        matchedDistrictName: matchedDistrict?.name ?? null,
        matchedVillageName: matchedVillage?.name ?? null,
      }),
      searchPublicBusinesses(raw, {
        explicitDistrictName: matchedDistrict?.name ?? null,
        explicitVillageName: matchedVillage?.name ?? null,
        allowUnfilteredBrowse,
      }),
    ]);

    const ragBusinessCards =
      ragResult.businessIds.length > 0
        ? await hydrateBusinessesByIds(ragResult.businessIds)
        : [];
    const candidateBusinesses = mergeBusinessSuggestions(
      ragBusinessCards,
      keywordBusinesses
    );

    let ragMeta: RagExecutionMeta;
    if (ragResult.status === "ok") {
      ragMeta = {
        used: true,
        status: "ok",
        retrievedCount: ragResult.chunks.length,
      };
    } else if (ragResult.status === "no_relevant_context") {
      ragMeta = {
        used: true,
        status: "no_relevant_context",
        retrievedCount: 0,
      };
    } else {
      console.error(
        "[chatbot-rag] Retrieval gagal/tidak tersedia:",
        ragResult.status,
        ragResult.errorReason
      );
      ragMeta = {
        used: false,
        status: ragResult.status === "unavailable" ? "unavailable" : "degraded",
        retrievedCount: 0,
        errorReason: ragResult.errorReason,
      };
    }

    const aiReply = await generateLlmChatbotReply({
      message: raw,
      channel,
      history: options?.history,
      businesses: candidateBusinesses.map((b) => ({
        name: b.name,
        category: b.category,
        location: b.location,
        operationalHours: b.operationalHours ?? null,
        priceRange: b.priceRange ?? null,
      })),
      approvedCount: structuredCtx.approvedCount,
      categoryNames: structuredCtx.categoryNames,
      matchedDistrictName: matchedDistrict?.name ?? null,
      matchedVillageName: matchedVillage?.name ?? null,
      ragChunks: ragResult.chunks.map((c, idx) => ({
        index: idx + 1,
        sourceType: c.sourceType,
        title: c.title,
        content: c.content,
        location:
          typeof c.metadata.location === "string"
            ? c.metadata.location
            : undefined,
      })),
      structuredFacts: structuredCtx.summaryText,
      ragStatus: ragMeta.status,
    });

    if (aiReply) {
      const hasGuideOrCategorySource = ragResult.sources.some(
        (s) => s.sourceType !== "business"
      );
      const relevantSources =
        ragResult.status === "ok" &&
        (aiReply.includeBusinesses || hasGuideOrCategorySource)
          ? ragResult.sources
          : [];

      return {
        reply: aiReply.reply,
        businesses: aiReply.includeBusinesses ? candidateBusinesses : [],
        quickReplies:
          aiReply.quickReplies.length > 0
            ? aiReply.quickReplies
            : DEFAULT_QUICK_REPLIES,
        actions: mapSuggestedAction(
          aiReply.suggestedAction,
          matchedDistrict?.name
        ),
        sources: relevantSources,
        rag: ragMeta,
      };
    }
  }

  // 1. Sapaan murni
  if (!cleanAlpha || PURE_GREETING_RE.test(cleanAlpha)) {
    return {
      reply:
        "Assalamu'alaikum! Saya Asisten Peta Perekonomian NU Sidoarjo.\n\nSaya dapat membantu Anda mencari usaha/lembaga warga NU di 18 kecamatan Sidoarjo, mengecek kategori usaha, atau memandu pendaftaran usaha baru.",
      businesses: [],
      quickReplies: DEFAULT_QUICK_REPLIES,
      actions: [
        { label: "Jelajahi Peta Usaha", href: "/peta" },
        { label: "Daftarkan Usaha", href: "/dashboard/usaha/baru" },
      ],
    };
  }

  // 2. Ucapan terima kasih / penutup
  if (THANKS_RE.test(cleanAlpha)) {
    return {
      reply:
        "Sama-sama! Jika suatu saat ingin mencari usaha warga NU atau mendaftarkan usaha di Sidoarjo, silakan tanyakan kembali.",
      businesses: [],
      quickReplies: DEFAULT_QUICK_REPLIES,
    };
  }

  // 3. Pertanyaan tentang aplikasi / bantuan / menu
  if (ABOUT_HELP_RE.test(cleanAlpha)) {
    return {
      reply:
        "Peta Perekonomian NU Sidoarjo adalah direktori dan peta interaktif usaha warga serta lembaga Nahdlatul Ulama di seluruh Kabupaten Sidoarjo (PCNU & LPNU).\n\nAnda dapat:\n• Mencari usaha berdasarkan nama, kategori (kuliner, kesehatan, pendidikan, BMT, dll), atau kecamatan\n• Menghubungi pemilik usaha lewat chat internal maupun WhatsApp\n• Mendaftarkan usaha milik Anda untuk diverifikasi LPNU",
      businesses: [],
      quickReplies: [
        "Kategori usaha apa saja?",
        "Daftar 18 kecamatan",
        "Cara daftar usaha",
        "Cari UNUSIDA / RSI",
      ],
      actions: [
        { label: "Buka Peta Interaktif", href: "/peta" },
        { label: "Daftarkan Usaha", href: "/dashboard/usaha/baru" },
      ],
    };
  }

  // 4. Cara daftar usaha baru
  if (
    /(cara|bagaimana|gimana|syarat|panduan|langkah|tutor|mau|ingin|butuh).*(daftar|mendaftar|daftarkan|tambah|ajukan|masukin|upload|bikin).*usaha/i.test(
      q
    ) ||
    cleanAlpha === "cara daftar usaha" ||
    cleanAlpha === "cara daftar" ||
    cleanAlpha === "daftar usaha"
  ) {
    const replyText =
      channel === "whatsapp"
        ? "Untuk mendaftarkan usaha warga NU Sidoarjo:\n1. Balas *1* atau ketik *daftar* langsung di chat WhatsApp ini (tanpa perlu email/sandi).\n2. Atau daftar lewat web di menu Daftarkan Usaha.\n3. Siapkan nama usaha, kecamatan & desa, jam operasional, kisaran harga, serta titik lokasi di dalam Kab. Sidoarjo.\n4. Admin PCNU/LPNU akan memverifikasi sebelum usaha tampil di peta publik."
        : "Langkah mendaftarkan usaha warga NU Sidoarjo:\n1. Buat akun atau masuk terlebih dahulu (bisa menggunakan Google atau Email + kode OTP 6 digit).\n2. Buka Dashboard lalu pilih Tambah Usaha Baru.\n3. Lengkapi profil usaha, pilih kecamatan & desa di Sidoarjo, unggah 1–3 foto, dan tentukan titik lokasi di dalam batas Kab. Sidoarjo.\n4. Admin PCNU/LPNU akan memverifikasi data Anda sebelum tayang di peta publik.";

    return {
      reply: replyText,
      businesses: [],
      quickReplies: [
        "Syarat verifikasi admin",
        "Daftar 18 kecamatan",
        "Cari kuliner Sidoarjo",
      ],
      actions: [
        { label: "Daftarkan Usaha", href: "/dashboard/usaha/baru" },
        { label: "Buat Akun Baru", href: "/register" },
      ],
    };
  }

  // 5. Cara menghubungi / chat pemilik usaha
  if (
    /(cara|bagaimana|gimana|mau|ingin|bisa)?.*(hubungi|kontak|chat|kirim\s*pesan|telepon|whatsapp|\bwa\b).*(pemilik|penjual|usaha|toko|pedagang)/i.test(
      q
    ) ||
    /^(kontak\s*pemilik|chat\s*pemilik|chat\s*penjual)$/i.test(cleanAlpha)
  ) {
    return {
      reply:
        "Untuk menghubungi pemilik usaha:\n1. Buka halaman Peta Usaha lalu pilih usaha yang diinginkan.\n2. Klik 'Detail Usaha'.\n3. Gunakan tombol 'Chat Pemilik Usaha' (pesan langsung di web) atau 'Hubungi via WhatsApp' jika pemilik menautkan nomor WA.\n\nUntuk menggunakan chat internal web, silakan masuk akun terlebih dahulu.",
      businesses: [],
      quickReplies: ["Cari UNUSIDA / RSI", "Cara daftar usaha"],
      actions: [
        { label: "Cari di Peta Usaha", href: "/peta" },
        { label: "Masuk Akun", href: "/login" },
      ],
    };
  }

  // 6. Status verifikasi & privasi NIB
  if (
    /verifikasi|pending|revisi|ditolak|status\s*usaha|syarat\s*verifikasi|\bnib\b|privasi/i.test(
      q
    )
  ) {
    return {
      reply:
        "Setiap pengajuan usaha baru berstatus Menunggu Verifikasi oleh Admin PCNU/LPNU Kabupaten Sidoarjo. Jika ada data/foto/titik peta yang perlu dilengkapi, status berubah menjadi Perlu Revisi beserta catatan dari admin.\n\nNomor/berkas NIB (13 digit) bersifat 100% privat, hanya dapat diakses admin verifikator dan tidak pernah ditampilkan di peta publik.",
      businesses: [],
      quickReplies: [
        "Cara daftar usaha",
        "Cari usaha di Sidoarjo",
        "Berapa desa terdaftar?",
      ],
      actions: [{ label: "Buka Dashboard Usaha", href: "/dashboard" }],
    };
  }

  // 7. Panduan login / akun / OTP / sandi
  if (
    /\blogin\b|lupa\s*sandi|kata\s*sandi|password|daftar\s*akun|buat\s*akun|\botp\b|masuk\s*(akun|dashboard)/i.test(
      q
    )
  ) {
    const replyText =
      channel === "whatsapp"
        ? "Untuk masuk ke Dashboard Pemilik Usaha:\n• Jika Anda pernah mendaftar lewat WhatsApp ini, cukup ketik *masuk* atau balas *3* untuk menerima tautan masuk 1 klik tanpa sandi.\n• Jika daftar lewat web, masuk melalui halaman /login memakai Email & Kata Sandi atau tombol Google."
        : "Pemilik usaha & warga NU dapat masuk melalui halaman Masuk (/login) menggunakan Email & Kata Sandi atau akun Google.\n\nBagi pendaftar baru lewat email, kode OTP 6 digit dikirim ke email untuk aktivasi. Khusus pengurus verifikator menggunakan portal Admin PCNU.";

    return {
      reply: replyText,
      businesses: [],
      quickReplies: ["Cara daftar usaha", "Cari kuliner Sidoarjo"],
      actions: [
        { label: "Halaman Masuk", href: "/login" },
        { label: "Buat Akun Baru", href: "/register" },
      ],
    };
  }

  // 8. Daftar 18 kecamatan / "Cari di kecamatan lain"
  if (
    /(kecamatan\s*lain|daftar\s*kecamatan|list\s*kecamatan|kecamatan\s*apa\s*(saja|aja)|semua\s*kecamatan|18\s*kecamatan|mana\s*saja\s*kecamatan)/i.test(
      q
    )
  ) {
    return {
      reply:
        "Peta Perekonomian NU Sidoarjo mencakup 18 Kecamatan di Kabupaten Sidoarjo:\nTarik, Prambon, Krembung, Porong, Jabon, Tanggulangin, Candi, Sidoarjo, Tulangan, Wonoayu, Krian, Balongbendo, Taman, Sukodono, Buduran, Gedangan, Sedati, dan Waru.\n\nKetik nama kecamatan yang ingin Anda jelajahi, misalnya: 'kuliner Waru' atau 'usaha di Krian'.",
      businesses: [],
      quickReplies: [
        "Usaha di Kec. Waru",
        "Usaha di Kec. Krian",
        "Usaha di Kec. Candi",
        "Usaha di Kec. Taman",
      ],
      actions: [{ label: "Filter Kecamatan di Peta", href: "/peta" }],
    };
  }

  // 9. Daftar kategori / jenis usaha apa saja
  if (
    /(kategori|bidang\s*usaha|jenis\s*usaha|usaha\s*apa\s*(saja|aja)|ada\s*(usaha\s*)?apa\s*(saja|aja)|sektor\s*usaha)/i.test(
      q
    )
  ) {
    const meta = await getDatabaseSnapshotMeta();
    return {
      reply: `Bidang usaha yang tersedia di Peta Perekonomian NU Sidoarjo:\n• ${meta.categoryNames.join("\n• ")}\n\nKetik nama kategori atau produk yang ingin dicari, atau langsung lihat semuanya di halaman Peta.`,
      businesses: [],
      quickReplies: [
        "Cari kuliner Sidoarjo",
        "Cari pendidikan NU",
        "Cari kesehatan / RSI",
        "Cari BMT / koperasi",
      ],
      actions: [{ label: "Jelajahi Peta", href: "/peta" }],
    };
  }

  // 10. Info jumlah wilayah & statistik live
  if (
    /berapa.*(desa|kelurahan|kecamatan|usaha|umkm|titik)|jumlah\s*(desa|kecamatan|usaha)|batas.*(sidoarjo|peta)|cakupan\s*wilayah/i.test(
      q
    )
  ) {
    const meta = await getDatabaseSnapshotMeta();
    return {
      reply: `Peta Perekonomian NU Sidoarjo mencakup seluruh Kabupaten Sidoarjo:\n• 18 Kecamatan, ${SIDOARJO_DESA_COUNT} Desa, dan ${SIDOARJO_KELURAHAN_COUNT} Kelurahan (${SIDOARJO_VILLAGES_MASTER.length} wilayah administratif).\n• Saat ini terdapat ${meta.approvedCount} usaha/lembaga terverifikasi yang tampil di peta.\n• Penentuan titik pin usaha dikunci ketat hanya di dalam batas Kabupaten Sidoarjo.`,
      businesses: [],
      quickReplies: [
        "Cari UNUSIDA / RSI",
        "Daftar 18 kecamatan",
        "Cara daftar usaha",
      ],
      actions: [{ label: "Lihat Peta Lengkap", href: "/peta" }],
    };
  }

  // 11. Deteksi Kecamatan & Desa dengan word boundary ketat
  const { matchedDistrict, matchedVillage } = detectAreaFromText(q);

  const queryInfo = extractQueryTerms(raw);
  const allowUnfilteredBrowse =
    Boolean(matchedDistrict || matchedVillage) ||
    /\b(cari\s+usaha|usaha\s+di\s+sidoarjo|semua\s+usaha|rekomendasi|tampilkan\s+usaha)\b/i.test(
      q
    );

  // Jika pengguna tidak menulis kata kunci pencarian atau wilayah (misal kalimat acak non-pencarian)
  if (queryInfo.tokens.length === 0 && !allowUnfilteredBrowse) {
    return buildOutOfContextReply(channel);
  }

  const businesses = await searchPublicBusinesses(raw, {
    explicitDistrictName: matchedDistrict?.name ?? null,
    explicitVillageName: matchedVillage?.name ?? null,
    allowUnfilteredBrowse,
  });

  if (businesses.length > 0) {
    const contextPrefix = matchedVillage
      ? `Berikut hasil terkait wilayah ${matchedVillage.name}:`
      : matchedDistrict
      ? `Berikut hasil usaha/lembaga di Kecamatan ${matchedDistrict.name}:`
      : "Berikut usaha & lembaga NU terverifikasi yang cocok dengan pencarian Anda:";

    const mapActionHref = matchedDistrict
      ? `/peta?kecamatan=${encodeURIComponent(matchedDistrict.name)}`
      : "/peta";

    return {
      reply: contextPrefix,
      businesses,
      quickReplies: [
        "Daftar 18 kecamatan",
        "Kategori usaha apa saja?",
        "Cara daftar usaha",
      ],
      actions: [{ label: "Lihat Semua di Peta", href: mapActionHref }],
    };
  }

  if (matchedDistrict || matchedVillage) {
    const areaName = matchedVillage
      ? `${matchedVillage.type === "KELURAHAN" ? "Kel." : "Desa"} ${matchedVillage.name}`
      : `Kecamatan ${matchedDistrict?.name}`;
    return {
      reply: `Wilayah ${areaName} tercatat di Kabupaten Sidoarjo, namun belum ada usaha terverifikasi yang cocok dengan pencarian "${raw}". Anda dapat mengecek titik lain di Peta atau mendaftarkan usaha di wilayah ini.`,
      businesses: [],
      quickReplies: [
        "Daftar 18 kecamatan",
        "Cari kuliner Sidoarjo",
        "Cara daftar usaha",
      ],
      actions: [
        { label: "Buka Peta Sidoarjo", href: "/peta" },
        { label: "Daftarkan Usaha", href: "/dashboard/usaha/baru" },
      ],
    };
  }

  if (!isPlatformRelatedQuery(q)) {
    return buildOutOfContextReply(channel);
  }

  const waUrl = buildWhatsappHelpUrl();
  const fallbackActions: ChatActionLink[] = [
    { label: "Jelajahi Peta Usaha", href: "/peta" },
  ];
  if (channel === "web" && waUrl) {
    fallbackActions.push({ label: "Chat via WhatsApp", href: waUrl });
  }

  return {
    reply: `Belum ditemukan usaha terverifikasi untuk kata kunci "${raw}". Coba gunakan kata kunci yang lebih umum (misal: kuliner, RSI, UNUSIDA, BMT, atau nama kecamatan di Sidoarjo), jelajahi seluruh peta, atau hubungi kami via WhatsApp bila butuh bantuan lebih lanjut.`,
    businesses: [],
    quickReplies: DEFAULT_QUICK_REPLIES,
    actions: fallbackActions,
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
