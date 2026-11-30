import { NextResponse, type NextRequest } from "next/server";
import {
  formatChatbotReplyForWhatsApp,
  generateChatbotReply,
} from "@/lib/chatbot/assistant";
import { resolveGoogleMapsUrl } from "@/lib/maps/resolve-google-maps";
import { isPointInsideSidoarjoPolygon } from "@/lib/maps/sidoarjo-boundary";
import { notifyAdminsNewSubmission } from "@/lib/notifications/dispatch";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { isSupabaseServiceRoleConfigured } from "@/lib/supabase/env";
import {
  isFonnteConfigured,
  isValidIndonesianMobile,
  normalizePhone,
  phoneVariants,
  sendWa,
} from "@/lib/wa/fonnte";
import { createWaLoginToken } from "@/lib/wa/login-token";
import {
  extractFirstHttpsUrl,
  parseWaOperationalHours,
  parseWaPriceRange,
  pickWaOption,
  type WaOption,
} from "@/lib/wa/parsers";

export const runtime = "nodejs";

type BizDraft = {
  name?: string;
  category_id?: string;
  category_name?: string;
  district_id?: string;
  district_name?: string;
  village_id?: string;
  village_name?: string;
  address_street?: string;
  latitude?: number;
  longitude?: number;
  operational_hours?: string | null;
  price_range?: string | null;
  description?: string;
  nu_affiliation?: "WARGA_NU" | "SIMPATISAN_NU" | "MITRA_NON_NU";
  nu_label?: string;
};

type Draft = {
  owner_name?: string;
  existing_user_id?: string;
  existing_user_email?: string;
  saved_count?: number;
  current?: BizDraft;
  list?: WaOption[];
  chat_history?: Array<{ role: "user" | "assistant"; text: string }>;
};

const NU_OPTIONS: WaOption[] = [
  { id: "WARGA_NU", name: "Warga NU" },
  { id: "SIMPATISAN_NU", name: "Simpatisan NU" },
  { id: "MITRA_NON_NU", name: "Mitra non-NU" },
];

const GREETING_ONLY_RE =
  /^(assalamualaikum|assalamu'?alaikum|salam|halo|hai|hi|hello|permisi|tes|test|ping|p|pagi|siang|sore|malam)$/i;

const MENU_TEXT =
  "Assalamualaikum 🙏 Selamat datang di *Asisten Peta Perekonomian NU Sidoarjo*.\n\n" +
  "Silakan pilih layanan:\n" +
  "1. *Daftar Usaha Baru*\n" +
  "2. *Cari Usaha & Lembaga NU*\n" +
  "3. *Masuk ke Dashboard Pemilik*\n" +
  "4. *Info & Panduan Wilayah Sidoarjo*\n\n" +
  "Atau langsung tanya apa saja (misal: _cari UNUSIDA_, _usaha di Waru_, atau pertanyaan umum lainnya).\n" +
  "Ketik *menu* kapan saja untuk kembali, atau *batal* untuk membatalkan pendaftaran.";

function appendWaChatHistory(
  draft: Draft,
  userText: string,
  assistantText: string
) {
  const prev = Array.isArray(draft.chat_history) ? draft.chat_history : [];
  draft.chat_history = [
    ...prev,
    { role: "user" as const, text: userText.slice(0, 450) },
    { role: "assistant" as const, text: assistantText.slice(0, 450) },
  ].slice(-6);
}

const menu = (items: WaOption[]) =>
  items.map((x, i) => `${i + 1}. ${x.name}`).join("\n");

const ok = () => NextResponse.json({ ok: true });

function resolveAppBaseUrl(req: NextRequest): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "");
  const isLocalEnvUrl = Boolean(
    envUrl && /:\/\/(localhost|127\.0\.0\.1)(:|\/|$)/i.test(envUrl)
  );

  if (envUrl && (process.env.NODE_ENV === "development" || !isLocalEnvUrl)) {
    return envUrl;
  }

  const forwardedHost = req.headers
    .get("x-forwarded-host")
    ?.split(",")[0]
    ?.trim();
  if (forwardedHost) {
    const forwardedProto =
      req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || "https";
    return `${forwardedProto}://${forwardedHost}`.replace(/\/+$/, "");
  }

  return envUrl || req.nextUrl.origin.replace(/\/+$/, "");
}

function buildInfoPanduan(baseUrl: string): string {
  return (
    "*Info Peta Perekonomian NU Sidoarjo* 🗺️\n" +
    "• Cakupan: 18 Kecamatan, 318 Desa, dan 28 Kelurahan khusus di dalam Kabupaten Sidoarjo.\n" +
    "• Pin peta wajib berada di dalam batas Kabupaten Sidoarjo.\n" +
    "• Berkas/nomor NIB bersifat 100% privat (hanya untuk verifikator PCNU/LPNU).\n" +
    (baseUrl ? `• Jelajahi Peta Publik: ${baseUrl}/peta\n` : "") +
    "\nBalas *1* untuk mendaftarkan usaha, *2* untuk mencari usaha, atau *menu*."
  );
}

async function handleMagicLinkLogin(
  db: ReturnType<typeof createSupabaseAdminClient>,
  phone: string,
  baseUrl: string
): Promise<boolean> {
  const variants = phoneVariants(phone);
  const { data: byPhone } = await db
    .from("users")
    .select("id, email, role, is_active")
    .in("whatsapp_number", variants)
    .limit(1)
    .maybeSingle<{
      id: string;
      email: string;
      role: string;
      is_active: boolean;
    }>();

  let account = byPhone;
  if (!account) {
    const { data: bySyntheticEmail } = await db
      .from("users")
      .select("id, email, role, is_active")
      .eq("email", `${phone}@wa.petausaha.local`)
      .limit(1)
      .maybeSingle<{
        id: string;
        email: string;
        role: string;
        is_active: boolean;
      }>();
    account = bySyntheticEmail;
  }

  if (!account) {
    await sendWa(
      phone,
      "Nomor WhatsApp ini belum terdaftar di Peta Perekonomian NU Sidoarjo.\nBalas *1* atau *daftar* untuk mendaftarkan usaha baru, atau *menu* untuk pilihan lain."
    );
    return false;
  }

  if (account.is_active === false) {
    await sendWa(
      phone,
      "Maaf, akun Anda sedang dinonaktifkan oleh Admin PCNU / LPNU Sidoarjo."
    );
    return true;
  }

  if (account.role === "ADMIN") {
    await sendWa(
      phone,
      `Nomor ini terdaftar sebagai Pengurus/Admin PCNU. Silakan masuk melalui portal admin web${baseUrl ? `: ${baseUrl}/admin/login` : ""}.`
    );
    return true;
  }

  const signedToken = createWaLoginToken(account.id);
  if (signedToken) {
    await sendWa(
      phone,
      `Cukup sentuh tautan di bawah ini untuk langsung masuk ke Dashboard Pemilik Usaha (otomatis, tanpa perlu sandi — berlaku 60 menit):\n${baseUrl}/auth/wa-login?t=${encodeURIComponent(signedToken)}\n\nJangan bagikan tautan ini kepada orang lain.`
    );
    return true;
  }

  const { data: link, error: linkErr } = await db.auth.admin.generateLink({
    type: "magiclink",
    email: account.email,
  });
  const hashed = link?.properties?.hashed_token;

  if (linkErr || !hashed) {
    console.error("[wa] Gagal generate magic link:", linkErr);
    await sendWa(
      phone,
      "Maaf, tautan masuk belum bisa dibuat saat ini. Silakan coba lagi sebentar."
    );
    return true;
  }

  await sendWa(
    phone,
    `Cukup sentuh tautan di bawah ini untuk langsung masuk ke Dashboard Pemilik Usaha (otomatis, tanpa perlu sandi):\n${baseUrl}/auth/wa-login?token_hash=${encodeURIComponent(hashed)}\n\nJangan bagikan tautan ini kepada orang lain.`
  );
  return true;
}

async function sendCompletionWithMagicLink(
  db: ReturnType<typeof createSupabaseAdminClient>,
  phone: string,
  userId: string | undefined,
  email: string,
  baseUrl: string,
  savedCount: number
) {
  let loginPath = "";
  let resolvedUserId = userId;
  if (!resolvedUserId) {
    const { data: userRow } = await db
      .from("users")
      .select("id")
      .eq("email", email)
      .limit(1)
      .maybeSingle<{ id: string }>();
    resolvedUserId = userRow?.id;
  }

  const signedToken = resolvedUserId
    ? createWaLoginToken(resolvedUserId)
    : null;
  if (signedToken) {
    loginPath = `${baseUrl}/auth/wa-login?t=${encodeURIComponent(signedToken)}`;
  } else {
    const { data: link } = await db.auth.admin.generateLink({
      type: "magiclink",
      email,
    });
    const hashed = link?.properties?.hashed_token;
    if (hashed) {
      loginPath = `${baseUrl}/auth/wa-login?token_hash=${encodeURIComponent(hashed)}`;
    }
  }

  await db.from("wa_sessions").delete().eq("phone", phone);

  const countLabel = savedCount > 1 ? `${savedCount} usaha` : "usaha";
  await sendWa(
    phone,
    `Alhamdulillah, semua data ${countLabel} Bapak/Ibu sudah tercatat dan menunggu verifikasi Admin PCNU/LPNU Sidoarjo 🙏\n\n` +
      (loginPath
        ? `Cukup sentuh tautan ini untuk langsung masuk ke Dashboard (otomatis, tanpa perlu sandi — berlaku 60 menit):\n${loginPath}\n\n`
        : "") +
      "Kalau suatu saat ingin membuka Dashboard lagi, cukup ketik *masuk* di chat ini. Ketik *menu* untuk kembali ke menu utama."
  );
}

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "peta-ekonomi-wa-chatbot",
    ready: isSupabaseServiceRoleConfigured() && isFonnteConfigured(),
  });
}

export async function POST(req: NextRequest) {
  const configuredSecret = process.env.WA_WEBHOOK_SECRET?.trim();
  const providedSecret =
    req.nextUrl.searchParams.get("secret")?.trim() ||
    req.headers.get("x-webhook-secret")?.trim() ||
    "";

  if (
    !configuredSecret ||
    configuredSecret === "isi-secret-acak-panjang" ||
    providedSecret !== configuredSecret
  ) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }

  if (!isSupabaseServiceRoleConfigured()) {
    return NextResponse.json(
      { ok: false, error: "Supabase service role belum dikonfigurasi." },
      { status: 503 }
    );
  }

  const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
  const rawSender = String(body.sender ?? "");
  const text = String(body.message ?? "").trim();

  if (
    !rawSender ||
    body.device === rawSender ||
    body.isgroup === true ||
    rawSender.includes("@g.us") ||
    rawSender.includes("status@broadcast")
  ) {
    return ok();
  }

  const phone = normalizePhone(rawSender);
  if (!isValidIndonesianMobile(phone)) {
    return ok();
  }

  const db = createSupabaseAdminClient();
  const baseUrl = resolveAppBaseUrl(req);

  // Ekstrak lokasi bila Fonnte mengirim attachment lokasi
  let lat = Number(body.latitude);
  let lng = Number(body.longitude);
  if (body.location && /^-?\d/.test(String(body.location))) {
    const parts = String(body.location).split(",").map(Number);
    if (parts.length >= 2) {
      lat = parts[0];
      lng = parts[1];
    }
  }

  const { data: sessionRow } = await db
    .from("wa_sessions")
    .select("phone, step, draft, updated_at")
    .eq("phone", phone)
    .maybeSingle();

  const stale =
    Boolean(sessionRow) &&
    Date.now() - new Date(sessionRow!.updated_at).getTime() > 24 * 3600 * 1000;
  const step: string = !sessionRow || stale ? "start" : sessionRow.step;
  const d: Draft = !sessionRow || stale ? {} : ((sessionRow.draft ?? {}) as Draft);
  d.current ??= {};
  const cur = d.current;

  const save = (next: string, nextDraft: Draft = d) =>
    db.from("wa_sessions").upsert({
      phone,
      step: next,
      draft: nextDraft,
      updated_at: new Date().toISOString(),
    });

  const say = async (next: string, msg: string, nextDraft: Draft = d) => {
    await save(next, nextDraft);
    await sendWa(phone, msg);
  };

  const stay = (msg: string) => sendWa(phone, msg);

  if (/^(batal|ulang)$/i.test(text)) {
    await db.from("wa_sessions").delete().eq("phone", phone);
    await sendWa(phone, "Sesi pendaftaran dihentikan.\n\n" + MENU_TEXT);
    return ok();
  }

  if (/^menu$/i.test(text)) {
    const cleanDraft: Draft = { current: {} };
    await say("menu", MENU_TEXT, cleanDraft);
    return ok();
  }

  if (
    /^masuk$/i.test(text) &&
    (step === "start" || step === "menu" || step === "search" || step === "more")
  ) {
    await db.from("wa_sessions").delete().eq("phone", phone);
    await handleMagicLinkLogin(db, phone, baseUrl);
    return ok();
  }

  const startRegistration = async () => {
    const freshDraft: Draft = { current: {} };
    const variants = phoneVariants(phone);

    const { data: existingByPhone } = await db
      .from("users")
      .select("id, email, full_name, role, is_active")
      .in("whatsapp_number", variants)
      .limit(1)
      .maybeSingle<{
        id: string;
        email: string;
        full_name: string;
        role: string;
        is_active: boolean;
      }>();

    let existingUser = existingByPhone;
    if (!existingUser) {
      const { data: syntheticRow } = await db
        .from("users")
        .select("id, email, full_name, role, is_active")
        .eq("email", `${phone}@wa.petausaha.local`)
        .limit(1)
        .maybeSingle<{
          id: string;
          email: string;
          full_name: string;
          role: string;
          is_active: boolean;
        }>();
      existingUser = syntheticRow;
    }

    if (existingUser) {
      if (existingUser.is_active === false) {
        await stay(
          "Maaf, akun Anda sedang dinonaktifkan oleh Admin PCNU Sidoarjo."
        );
        return;
      }
      if (existingUser.role === "ADMIN") {
        await stay(
          `Nomor ini terdaftar sebagai Pengurus/Admin PCNU. Silakan kelola data melalui portal web${baseUrl ? `: ${baseUrl}/admin` : ""}.`
        );
        return;
      }

      freshDraft.existing_user_id = existingUser.id;
      freshDraft.existing_user_email = existingUser.email;
      freshDraft.owner_name = existingUser.full_name || "Pemilik Usaha";

      await say(
        "name",
        `Selamat datang kembali Bapak/Ibu *${freshDraft.owner_name}* 🙏\nApa *nama usaha* yang ingin didaftarkan?`,
        freshDraft
      );
      return;
    }

    await say(
      "owner",
      "Siap Bapak/Ibu 🙏 Mari kita daftarkan usahanya ke Peta Perekonomian NU Sidoarjo (tanpa perlu bikin email atau sandi).\n\nSiapa *nama lengkap* Bapak/Ibu?\n_(Ketik *batal* kapan saja kalau ingin berhenti)_",
      freshDraft
    );
  };

  const askCategory = async () => {
    const { data } = await db
      .from("categories")
      .select("id,name")
      .eq("is_active", true)
      .order("sort_order");
    d.list = data ?? [];
    if (d.list.length === 0) {
      await stay("Maaf, data kategori usaha belum tersedia di server.");
      return;
    }
    await say(
      "category",
      `Jenis usahanya apa? Balas *angka* atau ketik *nama jenis usaha*:\n${menu(d.list)}`
    );
  };

  const askHoursPrompt = () =>
    say(
      "hours",
      "Jam & hari bukanya kapan?\nContoh: *Senin-Sabtu 08:00-21:00* atau *Setiap hari 24 jam*.\nJika ingin diisi nanti, balas *lewati*."
    );

  const askPricePrompt = () =>
    say(
      "price",
      "Kisaran harga produk/jasanya berapa (Rupiah)?\nContoh: *15000 - 50000* atau *10rb - 35rb*.\nJika harganya bermacam-macam, balas *lewati*."
    );

  switch (step) {
    case "start": {
      if (text === "1" || /^daftar(\s+usaha)?$/i.test(text)) {
        await startRegistration();
        break;
      }
      if (text === "2" || /^cari$/i.test(text)) {
        await say(
          "search",
          "Ketik nama usaha, lembaga NU, kategori, atau kecamatan di Sidoarjo yang ingin dicari.\nContoh: *UNUSIDA*, *kuliner Waru*, atau *BMT*.\n(ketik *menu* untuk kembali)"
        );
        break;
      }
      if (text === "3") {
        await handleMagicLinkLogin(db, phone, baseUrl);
        break;
      }
      if (text === "4" || /^(info|panduan|bantuan)$/i.test(text)) {
        await say("menu", buildInfoPanduan(baseUrl), { current: {} });
        break;
      }

      if (text.length >= 2 && !GREETING_ONLY_RE.test(text)) {
        const replyPayload = await generateChatbotReply(text, {
          channel: "whatsapp",
          history: d.chat_history,
        });
        const formatted = formatChatbotReplyForWhatsApp(replyPayload, baseUrl);
        const nextDraft: Draft = { current: {}, chat_history: d.chat_history };
        appendWaChatHistory(nextDraft, text, formatted);
        await say(
          "menu",
          `${formatted}\n\nKetik *menu* untuk membuka menu utama (Daftar Usaha / Masuk Dashboard).`,
          nextDraft
        );
        break;
      }

      await say("menu", MENU_TEXT, { current: {} });
      break;
    }

    case "menu": {
      if (text === "1" || /^daftar(\s+usaha)?$/i.test(text)) {
        await startRegistration();
        break;
      }
      if (text === "2" || /^cari$/i.test(text)) {
        await say(
          "search",
          "Ketik nama usaha, lembaga NU, kategori, atau kecamatan di Sidoarjo yang ingin dicari.\nContoh: *UNUSIDA*, *kuliner Waru*, atau *BMT*.\n(ketik *menu* untuk kembali)"
        );
        break;
      }
      if (text === "3") {
        await handleMagicLinkLogin(db, phone, baseUrl);
        break;
      }
      if (text === "4" || /^(info|panduan|bantuan)$/i.test(text)) {
        await stay(buildInfoPanduan(baseUrl));
        break;
      }

      if (!text || GREETING_ONLY_RE.test(text)) {
        await stay(MENU_TEXT);
        break;
      }

      const replyPayload = await generateChatbotReply(text, {
        channel: "whatsapp",
        history: d.chat_history,
      });
      const formatted = formatChatbotReplyForWhatsApp(replyPayload, baseUrl);
      appendWaChatHistory(d, text, formatted);
      await say(
        "menu",
        `${formatted}\n\nBalas *1* untuk daftar usaha, *3* untuk masuk dashboard, atau ketik *menu*.`,
        d
      );
      break;
    }

    case "search": {
      if (!text || GREETING_ONLY_RE.test(text)) {
        await stay(
          "Silakan tulis nama usaha, produk, atau kecamatan di Sidoarjo yang ingin dicari (atau ketik *menu*)."
        );
        break;
      }
      const replyPayload = await generateChatbotReply(text, {
        channel: "whatsapp",
        history: d.chat_history,
      });
      const formatted = formatChatbotReplyForWhatsApp(replyPayload, baseUrl);
      appendWaChatHistory(d, text, formatted);
      await say(
        "search",
        `${formatted}\n\nKetik kata kunci lain untuk mencari, atau *menu* untuk kembali.`,
        d
      );
      break;
    }

    case "owner":
      if (text.length < 2 || text.length > 100) {
        await stay("Mohon tulis nama lengkap pemilik (minimal 2 huruf).");
        break;
      }
      d.owner_name = text;
      await say(
        "name",
        `Terima kasih Bapak/Ibu *${text}*.\nSekarang, apa *nama usaha* Bapak/Ibu?`
      );
      break;

    case "name":
      if (text.length < 2 || text.length > 120) {
        await stay("Nama usaha terlalu pendek. Mohon tulis nama usaha Bapak/Ibu.");
        break;
      }
      cur.name = text;
      await askCategory();
      break;

    case "category": {
      const c = pickWaOption(d.list, text);
      if (!c) {
        await stay(
          `Pilihan kategori tidak ditemukan. Balas *angka* atau ketik *nama jenis usaha*:\n${menu(d.list ?? [])}`
        );
        break;
      }
      cur.category_id = c.id;
      cur.category_name = c.name;
      const { data } = await db
        .from("districts")
        .select("id,name")
        .order("name");
      d.list = data ?? [];
      await say(
        "district",
        `Di kecamatan mana lokasi usaha berada?\nBalas *angka* atau ketik *nama kecamatan*:\n${menu(d.list)}`
      );
      break;
    }

    case "district": {
      const k = pickWaOption(d.list, text);
      if (!k) {
        await stay(
          "Kecamatan tidak ditemukan. Balas *angka* atau ketik *nama kecamatan* (contoh: *Waru*)."
        );
        break;
      }
      cur.district_id = k.id;
      cur.district_name = k.name;
      const { data } = await db
        .from("villages")
        .select("id,name")
        .eq("district_id", k.id)
        .order("name");
      d.list = data ?? [];
      await say(
        "village",
        `Desa/kelurahan di Kec. ${k.name}?\nBalas *angka* atau ketik *nama desa*:\n${menu(d.list)}`
      );
      break;
    }

    case "village": {
      const v = pickWaOption(d.list, text);
      if (!v) {
        await stay(
          "Desa/kelurahan tidak ditemukan. Balas *angka* atau ketik *nama desa*."
        );
        break;
      }
      cur.village_id = v.id;
      cur.village_name = v.name;
      await say(
        "address",
        "Alamat lengkap usaha (nama jalan, nomor/blok, RT/RW)?"
      );
      break;
    }

    case "address":
      if (text.length < 5 || text.length > 250) {
        await stay("Alamat masih terlalu singkat, mohon lengkapi ya.");
        break;
      }
      cur.address_street = text;
      await say(
        "location",
        "Kirim titik lokasi usaha (khusus area *Kab. Sidoarjo*):\n" +
          "• Tekan ikon klip 📎 → *Lokasi* → *Kirim lokasi saat ini*, ATAU\n" +
          "• Kirim tautan *Google Maps* tempat usaha.\n\n" +
          "Kalau sedang tidak di tempat usaha, balas *lewati* (akan ditandai di pusat kecamatan)."
      );
      break;

    case "location": {
      const hasAttachmentCoords =
        Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0);

      if (hasAttachmentCoords) {
        if (!isPointInsideSidoarjoPolygon(lat, lng)) {
          await stay(
            "Titik lokasi yang dikirim berada di luar batas wilayah Kabupaten Sidoarjo. Mohon kirim lokasi di dalam Kab. Sidoarjo atau balas *lewati*."
          );
          break;
        }
        cur.latitude = Number(lat.toFixed(7));
        cur.longitude = Number(lng.toFixed(7));
        await askHoursPrompt();
        break;
      }

      const candidateUrl =
        extractFirstHttpsUrl(text) ||
        extractFirstHttpsUrl(String(body.url ?? ""));
      if (candidateUrl) {
        const resolved = await resolveGoogleMapsUrl(candidateUrl);
        if (!resolved.ok) {
          await stay(
            `${resolved.message}\nAnda juga dapat mengirim pin Lokasi WhatsApp langsung atau balas *lewati*.`
          );
          break;
        }
        cur.latitude = resolved.latitude;
        cur.longitude = resolved.longitude;
        await askHoursPrompt();
        break;
      }

      if (/^lewati$/i.test(text)) {
        const { data: dist } = await db
          .from("districts")
          .select("center_lat,center_lng")
          .eq("id", cur.district_id!)
          .maybeSingle();
        const fallbackLat = Number(dist?.center_lat);
        const fallbackLng = Number(dist?.center_lng);
        if (
          Number.isFinite(fallbackLat) &&
          Number.isFinite(fallbackLng) &&
          isPointInsideSidoarjoPolygon(fallbackLat, fallbackLng)
        ) {
          cur.latitude = fallbackLat;
          cur.longitude = fallbackLng;
        } else {
          cur.latitude = -7.4478;
          cur.longitude = 112.7183;
        }
        await askHoursPrompt();
        break;
      }

      await stay(
        "Mohon kirim lokasi lewat fitur Lokasi WhatsApp 📎, kirim tautan Google Maps, atau balas *lewati*."
      );
      break;
    }

    case "hours": {
      if (/^lewati$/i.test(text)) {
        cur.operational_hours = null;
        await askPricePrompt();
        break;
      }

      const formattedHours = parseWaOperationalHours(text);
      if (!formattedHours) {
        await stay(
          "Format jam operasional belum terbaca.\nContoh: *Senin-Sabtu 08:00-21:00*, *Setiap hari 24 jam*, atau balas *lewati*."
        );
        break;
      }

      cur.operational_hours = formattedHours;
      await askPricePrompt();
      break;
    }

    case "price": {
      if (/^lewati$/i.test(text)) {
        cur.price_range = null;
      } else {
        const formattedPrice = parseWaPriceRange(text);
        if (!formattedPrice) {
          await stay(
            "Masukkan angka harga Rupiah (contoh: *15000 - 50000*, *20rb - 100rb*, *15000*) atau balas *lewati*."
          );
          break;
        }
        cur.price_range = formattedPrice;
      }

      await say(
        "desc",
        "Ceritakan singkat usahanya dan jual/melayani apa saja?\nContoh: _Jual baju muslim, kain batik, dan mukena._"
      );
      break;
    }

    case "desc":
      if (!text || text.length > 300) {
        await stay("Deskripsi wajib 1 sampai 300 huruf ya.");
        break;
      }
      cur.description = text;
      d.list = NU_OPTIONS;
      await say(
        "nu",
        `Status Bapak/Ibu?\nBalas *angka* atau ketik *pilihannya*:\n${menu(NU_OPTIONS)}`
      );
      break;

    case "nu": {
      const n = pickWaOption(d.list, text);
      if (!n) {
        await stay("Balas angka *1*, *2*, atau *3* ya.");
        break;
      }
      cur.nu_affiliation = n.id as BizDraft["nu_affiliation"];
      cur.nu_label = n.name;

      const summaryLines = [
        "*Cek Ulang Data Usaha:*",
        `• Pemilik: ${d.owner_name ?? "-"}`,
        `• Nama Usaha: ${cur.name}`,
        `• Kategori: ${cur.category_name ?? "-"}`,
        `• Wilayah: ${cur.village_name ?? "-"}, Kec. ${cur.district_name ?? "-"}`,
        `• Alamat: ${cur.address_street}`,
        `• Jam Operasional: ${cur.operational_hours ?? "Belum diisi"}`,
        `• Kisaran Harga: ${cur.price_range ?? "Belum diisi"}`,
        `• Afiliasi: ${n.name}`,
        `• Keterangan: ${cur.description}`,
        "",
        "Balas *YA* jika sudah benar untuk menyimpan, atau *ulang* jika ingin mengulang.",
      ];
      await say("confirm", summaryLines.join("\n"));
      break;
    }

    case "confirm": {
      if (!/^ya$/i.test(text)) {
        await stay("Balas *YA* untuk menyimpan, atau *ulang* / *batal*.");
        break;
      }

      // Cari atau buat akun otomatis berbasis nomor WhatsApp (tanpa Gmail/sandi)
      let userAccount: { id: string; email: string } | null =
        d.existing_user_id && d.existing_user_email
          ? { id: d.existing_user_id, email: d.existing_user_email }
          : null;

      if (!userAccount) {
        const variants = phoneVariants(phone);
        const { data: foundByPhone } = await db
          .from("users")
          .select("id, email")
          .in("whatsapp_number", variants)
          .limit(1)
          .maybeSingle<{ id: string; email: string }>();
        userAccount = foundByPhone;
      }

      if (!userAccount) {
        const syntheticEmail = `${phone}@wa.petausaha.local`;
        const { data: foundByEmail } = await db
          .from("users")
          .select("id, email")
          .eq("email", syntheticEmail)
          .limit(1)
          .maybeSingle<{ id: string; email: string }>();
        userAccount = foundByEmail;
      }

      if (!userAccount) {
        const syntheticEmail = `${phone}@wa.petausaha.local`;
        const { data: created, error: createErr } =
          await db.auth.admin.createUser({
            email: syntheticEmail,
            email_confirm: true,
            user_metadata: {
              full_name: d.owner_name,
              whatsapp_number: phone,
            },
          });
        if (createErr || !created.user) {
          console.error("[wa] Gagal buat akun WA otomatis:", createErr);
          await stay(
            "Maaf, terjadi gangguan saat menyiapkan akun. Silakan coba lagi sebentar."
          );
          break;
        }
        await db
          .from("users")
          .update({
            full_name: d.owner_name,
            whatsapp_number: phone,
          })
          .eq("id", created.user.id);
        userAccount = { id: created.user.id, email: syntheticEmail };
      }

      d.existing_user_id = userAccount.id;
      d.existing_user_email = userAccount.email;

      const { count: existingCount } = await db
        .from("businesses")
        .select("id", { count: "exact", head: true })
        .eq("owner_id", userAccount.id);

      if ((existingCount ?? 0) >= 10) {
        await db.from("wa_sessions").delete().eq("phone", phone);
        await stay(
          "Batas maksimal 10 usaha per akun sudah tercapai. Ketik *masuk* untuk mengelola usaha Anda di Dashboard."
        );
        break;
      }

      const savedBizName = cur.name!;
      const { data: inserted, error: insErr } = await db
        .from("businesses")
        .insert({
          owner_id: userAccount.id,
          owner_name: d.owner_name!,
          name: savedBizName,
          category_id: cur.category_id!,
          district_id: cur.district_id!,
          village_id: cur.village_id!,
          address_street: cur.address_street!,
          latitude: cur.latitude!,
          longitude: cur.longitude!,
          whatsapp_number: phone,
          description: cur.description!,
          nu_affiliation: cur.nu_affiliation ?? "WARGA_NU",
          operational_hours: cur.operational_hours ?? null,
          price_range: cur.price_range ?? null,
          status: "PENDING",
        })
        .select("id")
        .single();

      if (insErr || !inserted) {
        console.error("[wa] Gagal simpan usaha WA:", insErr);
        await stay(
          `Data belum bisa disimpan: ${insErr?.message ?? "kesalahan sistem"}\nBalas *ulang* untuk mengulang.`
        );
        break;
      }

      await notifyAdminsNewSubmission({
        businessId: inserted.id,
        businessName: savedBizName,
        ownerName: d.owner_name!,
      });

      d.saved_count = (d.saved_count ?? 0) + 1;
      d.current = {};

      if ((existingCount ?? 0) + 1 >= 10) {
        await sendCompletionWithMagicLink(
          db,
          phone,
          userAccount.id,
          userAccount.email,
          baseUrl,
          d.saved_count
        );
        break;
      }

      await say(
        "more",
        `Alhamdulillah, usaha *${savedBizName}* sudah tersimpan ✅\n\nApakah masih ada usaha lain yang ingin didaftarkan?\n• Balas *YA* jika ingin tambah usaha lagi\n• Balas *TIDAK* jika sudah selesai`
      );
      break;
    }

    case "more": {
      if (/^(ya|iya|mau|tambah|lagi)$/i.test(text)) {
        d.current = {};
        await say("name", "Baik Bapak/Ibu, apa *nama usaha* berikutnya?");
        break;
      }
      if (
        /^(tidak|nggak|enggak|gak|ga|ndak|cukup|selesai|sudah|tidak ada)$/i.test(
          text
        )
      ) {
        const emailToUse =
          d.existing_user_email || `${phone}@wa.petausaha.local`;
        await sendCompletionWithMagicLink(
          db,
          phone,
          d.existing_user_id,
          emailToUse,
          baseUrl,
          d.saved_count ?? 1
        );
        break;
      }
      await stay(
        "Balas *YA* untuk menambah usaha lain, atau *TIDAK* untuk selesai & mendapatkan tautan masuk Dashboard."
      );
      break;
    }

    default: {
      await say("menu", MENU_TEXT, { current: {} });
      break;
    }
  }

  return ok();
}
