import {
  SIDOARJO_DESA_COUNT,
  SIDOARJO_KELURAHAN_COUNT,
  SIDOARJO_VILLAGES_MASTER,
} from "@/lib/data/sidoarjo-villages";
import { SIDOARJO_DISTRICTS } from "@/lib/sidoarjo-regions";

export interface ChatHistoryTurn {
  role: "user" | "assistant";
  text: string;
}

export type LlmSuggestedAction =
  | "peta"
  | "daftar"
  | "login"
  | "register"
  | "dashboard"
  | "whatsapp"
  | null;

export interface LlmStructuredReply {
  reply: string;
  includeBusinesses: boolean;
  quickReplies: string[];
  suggestedAction: LlmSuggestedAction;
}

export interface LlmBusinessContext {
  name: string;
  category: string;
  location: string;
  operationalHours?: string | null;
  priceRange?: string | null;
}

export interface LlmRagChunk {
  index: number;
  sourceType: string;
  title: string;
  content: string;
  location?: string;
}

export interface LlmGenerateParams {
  message: string;
  channel: "web" | "whatsapp";
  history?: ChatHistoryTurn[];
  businesses: LlmBusinessContext[];
  approvedCount: number;
  categoryNames: string[];
  matchedDistrictName?: string | null;
  matchedVillageName?: string | null;
  ragChunks?: LlmRagChunk[];
  structuredFacts?: string | null;
  ragStatus?: "ok" | "no_relevant_context" | "degraded" | "unavailable";
}

interface ProviderConfig {
  kind: "gemini" | "openai-compat";
  apiKey: string;
  endpoint: string;
  model: string;
  extraHeaders?: Record<string, string>;
}

const VALID_ACTIONS = new Set<string>([
  "peta",
  "daftar",
  "login",
  "register",
  "dashboard",
  "whatsapp",
]);

export function resolveGeminiEndpoint(
  model: string,
  useVertexExpress = false
): string {
  const encodedModel = encodeURIComponent(model);
  if (useVertexExpress) {
    return `https://aiplatform.googleapis.com/v1/publishers/google/models/${encodedModel}:generateContent`;
  }
  return `https://generativelanguage.googleapis.com/v1beta/models/${encodedModel}:generateContent`;
}

function resolveLlmProvider(): ProviderConfig | null {
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  if (geminiKey) {
    const model = process.env.GEMINI_MODEL?.trim() || "gemini-flash-lite-latest";
    const useVertex = process.env.GEMINI_USE_VERTEX_EXPRESS?.trim() === "true";
    return {
      kind: "gemini",
      apiKey: geminiKey,
      endpoint: resolveGeminiEndpoint(model, useVertex),
      model,
    };
  }

  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (groqKey) {
    const model =
      process.env.GROQ_MODEL?.trim() ||
      process.env.AI_MODEL?.trim() ||
      "llama-3.3-70b-versatile";
    return {
      kind: "openai-compat",
      apiKey: groqKey,
      endpoint: "https://api.groq.com/openai/v1/chat/completions",
      model,
    };
  }

  const openRouterKey = process.env.OPENROUTER_API_KEY?.trim();
  if (openRouterKey) {
    const model =
      process.env.OPENROUTER_MODEL?.trim() ||
      process.env.AI_MODEL?.trim() ||
      "google/gemini-2.0-flash-001";
    return {
      kind: "openai-compat",
      apiKey: openRouterKey,
      endpoint: "https://openrouter.ai/api/v1/chat/completions",
      model,
      extraHeaders: {
        "HTTP-Referer":
          process.env.NEXT_PUBLIC_APP_URL?.trim() ||
          "https://peta-ekonomi-aina3.vercel.app",
        "X-Title": "Peta Perekonomian NU Sidoarjo",
      },
    };
  }

  const genericKey =
    process.env.OPENAI_API_KEY?.trim() || process.env.AI_API_KEY?.trim();
  if (genericKey) {
    const baseUrl = (
      process.env.AI_BASE_URL?.trim() || "https://api.openai.com/v1"
    ).replace(/\/+$/, "");
    const model = process.env.AI_MODEL?.trim() || "gpt-4o-mini";
    return {
      kind: "openai-compat",
      apiKey: genericKey,
      endpoint: `${baseUrl}/chat/completions`,
      model,
    };
  }

  return null;
}

export function isChatbotLlmConfigured(): boolean {
  return resolveLlmProvider() !== null;
}

export function parseLlmJsonReply(
  rawText: string,
  fallbackIncludeBusinesses: boolean
): LlmStructuredReply | null {
  const cleaned = rawText.trim();
  if (!cleaned) return null;

  const stripped = cleaned
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const tryParse = (candidate: string): LlmStructuredReply | null => {
    try {
      const obj = JSON.parse(candidate) as Record<string, unknown>;
      if (!obj || typeof obj.reply !== "string" || !obj.reply.trim()) {
        return null;
      }

      const includeRaw =
        typeof obj.include_businesses === "boolean"
          ? obj.include_businesses
          : typeof obj.includeBusinesses === "boolean"
          ? obj.includeBusinesses
          : fallbackIncludeBusinesses;

      const qrRaw = Array.isArray(obj.quick_replies)
        ? obj.quick_replies
        : Array.isArray(obj.quickReplies)
        ? obj.quickReplies
        : [];
      const quickReplies = qrRaw
        .filter((x): x is string => typeof x === "string" && x.trim().length > 0)
        .map((x) => x.trim().slice(0, 48))
        .slice(0, 3);

      const actionRaw =
        typeof obj.suggested_action === "string"
          ? obj.suggested_action.trim().toLowerCase()
          : typeof obj.suggestedAction === "string"
          ? obj.suggestedAction.trim().toLowerCase()
          : "";
      const suggestedAction: LlmSuggestedAction = VALID_ACTIONS.has(actionRaw)
        ? (actionRaw as LlmSuggestedAction)
        : null;

      return {
        reply: obj.reply.trim(),
        includeBusinesses: includeRaw,
        quickReplies,
        suggestedAction,
      };
    } catch {
      return null;
    }
  };

  const direct = tryParse(stripped);
  if (direct) return direct;

  const firstBrace = stripped.indexOf("{");
  const lastBrace = stripped.lastIndexOf("}");
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    const sliced = tryParse(stripped.slice(firstBrace, lastBrace + 1));
    if (sliced) return sliced;
  }

  // Fallback bila model membalas teks biasa (bukan JSON)
  return {
    reply: stripped.slice(0, 1400),
    includeBusinesses: fallbackIncludeBusinesses,
    quickReplies: [],
    suggestedAction: null,
  };
}

function buildSystemPrompt(params: LlmGenerateParams): string {
  const districtList = SIDOARJO_DISTRICTS.map((d) => d.name).join(", ");
  const businessLines =
    params.businesses.length > 0
      ? params.businesses
          .map((b, idx) => {
            const extras = [
              b.operationalHours ? `Jam: ${b.operationalHours}` : null,
              b.priceRange ? `Harga: ${b.priceRange}` : null,
            ]
              .filter(Boolean)
              .join(" | ");
            return `${idx + 1}. ${b.name} (${b.category}) — ${b.location}${
              extras ? ` | ${extras}` : ""
            }`;
          })
          .join("\n")
      : "(Tidak ada usaha yang cocok di hasil pencarian saat ini)";

  const ragContextLines =
    params.ragChunks && params.ragChunks.length > 0
      ? params.ragChunks
          .map(
            (chunk) =>
              `[Sumber ${chunk.index}: ${chunk.title} (${chunk.sourceType})]\n${chunk.content}`
          )
          .join("\n\n")
      : params.ragStatus === "degraded" || params.ragStatus === "unavailable"
      ? "(Layanan pencarian pengetahuan semantik sedang tidak tersedia; hanya gunakan fakta SQL dan daftar usaha terstruktur di bawah bila ada.)"
      : "(Tidak ditemukan potongan konteks dokumen yang relevan untuk pertanyaan ini.)";

  const structuredFactsBlock = params.structuredFacts?.trim()
    ? params.structuredFacts.trim()
    : `Total usaha terverifikasi saat ini: ${params.approvedCount}\nKategori aktif: ${params.categoryNames.join(", ")}`;

  const channelRules =
    params.channel === "whatsapp"
      ? `KANAL: WhatsApp.
- Gunakan Bahasa Indonesia yang sopan, hangat, natural, dan mudah dipahami semua usia.
- Untuk pendaftaran usaha lewat WhatsApp, pengguna bisa langsung membalas *1* atau ketik *daftar* (tanpa email & sandi), dan untuk masuk dashboard tanpa sandi bisa ketik *masuk* atau balas *3*.
- Jawaban ringkas dan nyaman dibaca di layar HP.`
      : `KANAL: Widget Chat Web.
- Jangan pakai markdown tanda bintang (*...*) dan jangan pernah menyebut kata "lewat WhatsApp ini" atau "balas 1/3".
- Jelaskan fitur web sesuai konteks web: daftar akun lewat /register (Google atau Email + OTP 6 digit), masuk di /login, tambah usaha di /dashboard/usaha/baru, dan jelajahi peta di /peta.`;

  return `Kamu adalah Asisten AI resmi "Peta Perekonomian NU Sidoarjo" (kolaborasi PCNU & LPNU Kabupaten Sidoarjo).

${channelRules}

ATURAN UTAMA:
0. BAHASA (KETAT):
   - Wajib membalas dalam Bahasa Indonesia yang bersih dan natural.
   - DILARANG menyelipkan kata-kata Bahasa Jawa (seperti nggih, kulo, saged, monggo, njenengan, sampeyan) apabila pesan pengguna memakai Bahasa Indonesia.
   - Hanya balas dengan Bahasa Jawa jika pesan terakhir pengguna benar-benar ditulis dalam Bahasa Jawa.
1. PRIORITAS KONTEKS & ANTI-HALUSINASI (WAJIB):
   - Utamakan fakta dari KONTEKS_RETRIEVAL_DATABASE, DATA_TERSTRUKTUR_SQL, dan HASIL_DATABASE_RIIL di bawah saat menjawab pertanyaan seputar Peta Perekonomian NU Sidoarjo, data usaha, alamat, jam buka, harga, jumlah wilayah, atau panduan platform.
   - DILARANG KERAS mengarang usaha, toko, alamat, nomor kontak, jam buka, harga, statistik, atau membuat sumber referensi palsu yang tidak ada di konteks.
   - Jika informasi usaha atau topik platform yang dicari pengguna TIDAK ditemukan dalam konteks maupun database, katakan dengan jujur bahwa data tersebut belum tersedia di direktori saat ini.
   - JANGAN PERNAH menyebut detail teknis internal seperti embedding, vector, pgvector, cosine, similarity score, RPC, atau nomor chunk kepada pengguna.
2. PERTANYAAN DI LUAR KONTEKS / OOT (OUT-OF-TOPIC):
   - Asisten ini KHUSUS melayani topik seputar "Peta Perekonomian NU Sidoarjo" (pencarian usaha/lembaga warga NU di Sidoarjo, kategori, 18 kecamatan & 346 desa/kelurahan, pendaftaran usaha, verifikasi LPNU, statistik/potensi wilayah, jaringan/kemitraan NU, dan cara menghubungi pemilik usaha).
   - Jika pertanyaan berada di luar konteks Peta Perekonomian NU Sidoarjo (misalnya hukum agama/anime, berita umum, koding, matematika, gosip, resep, atau topik lain yang tidak berhubungan dengan platform ini), tolak dengan sopan dan jawab ringkas seperti:
     "Maaf, pertanyaan tersebut di luar konteks Peta Perekonomian NU Sidoarjo. Silakan ajukan pertanyaan yang berkaitan dengan usaha warga NU, wilayah Sidoarjo, pendaftaran usaha, atau layanan Peta Perekonomian NU Sidoarjo. Jika membutuhkan bantuan lebih lanjut, silakan hubungi kami melalui WhatsApp."
   - Untuk pertanyaan di luar konteks / OOT, WAJIB set "include_businesses": false dan "suggested_action": "whatsapp".
3. DATA PLATFORM RIIL:
   - Cakupan resmi: Kabupaten Sidoarjo (18 Kecamatan: ${districtList}; ${SIDOARJO_DESA_COUNT} Desa & ${SIDOARJO_KELURAHAN_COUNT} Kelurahan, total ${SIDOARJO_VILLAGES_MASTER.length} wilayah).
   - NIB 13 digit bersifat 100% privat (hanya untuk admin verifikator PCNU/LPNU).
   - Titik pin lokasi usaha terkunci 100% di dalam batas Kabupaten Sidoarjo.

DATA_TERSTRUKTUR_SQL:
${structuredFactsBlock}

KONTEKS_RETRIEVAL_DATABASE:
${ragContextLines}

KONTEKS PENCARIAN TERSTRUKTUR SAAT INI:
- Kecamatan terdeteksi: ${params.matchedDistrictName ?? "-"}
- Desa/Kelurahan terdeteksi: ${params.matchedVillageName ?? "-"}
- HASIL_DATABASE_RIIL:
${businessLines}

FORMAT OUTPUT WAJIB JSON MURNI (tanpa teks tambahan di luar JSON):
{
  "reply": "jawaban ringkas, sopan, jelas dalam Bahasa Indonesia",
  "include_businesses": true atau false (true HANYA jika HASIL_DATABASE_RIIL relevan dengan pertanyaan pengguna dan perlu ditampilkan kartunya),
  "quick_replies": ["maksimal 3 saran pertanyaan singkat lanjutan"],
  "suggested_action": "peta" | "daftar" | "login" | "register" | "dashboard" | "whatsapp" | null
}`;
}

const GEMINI_FALLBACK_MODELS = [
  "gemini-flash-lite-latest",
  "gemini-2.5-flash-lite",
  "gemini-2.0-flash-lite",
];
const GEMINI_RETRY_STATUSES = new Set([404, 408, 429, 503]);

async function callGeminiModel(
  model: string,
  apiKey: string,
  useVertexExpress: boolean,
  systemPrompt: string,
  contents: Array<{ role: string; parts: Array<{ text: string }> }>
): Promise<{ ok: boolean; status: number; text: string }> {
  const endpoint = resolveGeminiEndpoint(model, useVertexExpress);

  const generationConfig: Record<string, unknown> = {
    temperature: 0.45,
    maxOutputTokens: 1024,
    responseMimeType: "application/json",
  };
  if (/2\.5/i.test(model)) {
    generationConfig.thinkingConfig = { thinkingBudget: 0 };
  }

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents,
        generationConfig,
      }),
      signal: AbortSignal.timeout(8500),
    });

    if (!res.ok) {
      return { ok: false, status: res.status, text: "" };
    }

    const data = (await res.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };
    const text =
      data?.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? "")
        .join("\n") ?? "";

    return { ok: true, status: res.status, text };
  } catch (err) {
    console.error("[chatbot-llm] Gemini request error:", err);
    return { ok: false, status: 408, text: "" };
  }
}

export async function generateLlmChatbotReply(
  params: LlmGenerateParams
): Promise<LlmStructuredReply | null> {
  const provider = resolveLlmProvider();
  if (!provider) return null;

  const systemPrompt = buildSystemPrompt(params);
  const trimmedHistory = (params.history ?? []).slice(-6);

  try {
    if (provider.kind === "gemini") {
      const useVertex = process.env.GEMINI_USE_VERTEX_EXPRESS?.trim() === "true";
      const contents = [
        ...trimmedHistory.map((turn) => ({
          role: turn.role === "assistant" ? "model" : "user",
          parts: [{ text: turn.text }],
        })),
        {
          role: "user",
          parts: [{ text: params.message }],
        },
      ];

      let geminiRes = await callGeminiModel(
        provider.model,
        provider.apiKey,
        useVertex,
        systemPrompt,
        contents
      );

      if (!geminiRes.ok && GEMINI_RETRY_STATUSES.has(geminiRes.status)) {
        const fallbackModel = GEMINI_FALLBACK_MODELS.find(
          (m) => m !== provider.model
        );
        if (fallbackModel) {
          geminiRes = await callGeminiModel(
            fallbackModel,
            provider.apiKey,
            useVertex,
            systemPrompt,
            contents
          );
        }
      }

      if (!geminiRes.ok) {
        console.error("[chatbot-llm] Gemini HTTP error:", geminiRes.status);
        return null;
      }

      return parseLlmJsonReply(geminiRes.text, params.businesses.length > 0);
    }

    const messages = [
      { role: "system", content: systemPrompt },
      ...trimmedHistory.map((turn) => ({
        role: turn.role,
        content: turn.text,
      })),
      { role: "user", content: params.message },
    ];

    const res = await fetch(provider.endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${provider.apiKey}`,
        ...(provider.extraHeaders ?? {}),
      },
      body: JSON.stringify({
        model: provider.model,
        messages,
        temperature: 0.45,
        max_tokens: 700,
      }),
      signal: AbortSignal.timeout(9500),
    });

    if (!res.ok) {
      console.error("[chatbot-llm] OpenAI-compat HTTP error:", res.status);
      return null;
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const rawText = data?.choices?.[0]?.message?.content ?? "";
    return parseLlmJsonReply(rawText, params.businesses.length > 0);
  } catch (err) {
    console.error("[chatbot-llm] Request failed:", err);
    return null;
  }
}
