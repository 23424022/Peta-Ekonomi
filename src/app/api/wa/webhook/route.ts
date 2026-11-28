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
  owner_email?: string;
  owner_password?: string;
  existing_user_id?: string;
  upgrade_synthetic_user_id?: string;
  total?: number;
  index?: number;
  current?: BizDraft;
  list?: WaOption[];
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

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
  "Atau langsung ketik pertanyaan (contoh: _cari UNUSIDA_, _cara daftar_, _usaha di Waru_).\n" +
  "Ketik *menu* kapan saja untuk kembali, atau *batal* untuk membatalkan pendaftaran.";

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
    `Tautan masuk ke Dashboard Pemilik Usaha (sekali pakai):\n${baseUrl}/auth/wa-login?token_hash=${encodeURIComponent(hashed)}\n\nJangan bagikan tautan ini kepada orang lain.`
  );
  return true;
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
    await sendWa(
      phone,
      "Sesi pendaftaran dihentikan.\n\n" + MENU_TEXT
    );
    return ok();
  }

  if (/^menu$/i.test(text)) {
    const cleanDraft: Draft = { current: {} };
    await say("menu", MENU_TEXT, cleanDraft);
    return ok();
  }

  if (
    /^masuk$/i.test(text) &&
    (step === "start" || step === "menu" || step === "search")
  ) {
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

      if (!existingUser.email.endsWith("@wa.petausaha.local")) {
        freshDraft.existing_user_id = existingUser.id;
        freshDraft.owner_name = existingUser.full_name || "Pemilik Usaha";
        freshDraft.owner_email = existingUser.email;
        await say(
          "count",
          `Selamat datang kembali Bapak/Ibu *${freshDraft.owner_name}* 🙏\nUsaha baru akan ditautkan ke akun *${existingUser.email}*.\n\nAda berapa usaha yang ingin didaftarkan? (balas angka *1* sampai *5*)`,
          freshDraft
        );
        return;
      }

      freshDraft.upgrade_synthetic_user_id = existingUser.id;
    }

    await say(
      "owner",
      "Siap, mari kita daftarkan usaha Bapak/Ibu ke Peta Perekonomian NU Sidoarjo.\nSiapa *nama lengkap* pemilik usaha?\n(ketik *batal* atau *menu* kapan saja untuk berhenti)",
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
      `Jenis usaha ke-${(d.index ?? 0) + 1}? Balas *angka* atau ketik *nama kategori*:\n${menu(d.list)}`
    );
  };

  const askHoursPrompt = () =>
    say(
      "hours",
      "Jam & hari operasional usaha?\nContoh: *Senin-Sabtu 08:00-21:00* atau *Setiap hari 24 jam*.\nJika ingin diisi nanti, balas *lewati*."
    );

  const askPricePrompt = () =>
    say(
      "price",
      "Rentang harga produk/jasa (Rupiah)?\nContoh: *15000 - 50000* atau *10rb - 35rb*.\nJika bervariasi/diisi nanti, balas *lewati*."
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

      if (
        /^cari\s+.+/i.test(text) ||
        (text.length >= 6 && !GREETING_ONLY_RE.test(text))
      ) {
        const replyPayload = await generateChatbotReply(text);
        const formatted = formatChatbotReplyForWhatsApp(replyPayload, baseUrl);
        await say(
          "menu",
          `${formatted}\n\nKetik *menu* untuk membuka menu utama (Daftar Usaha / Masuk Dashboard).`,
          { current: {} }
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

      const replyPayload = await generateChatbotReply(text);
      const formatted = formatChatbotReplyForWhatsApp(replyPayload, baseUrl);
      await stay(
        `${formatted}\n\nBalas *1* untuk daftar usaha, *3* untuk masuk dashboard, atau ketik *menu*.`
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
      const replyPayload = await generateChatbotReply(text);
      const formatted = formatChatbotReplyForWhatsApp(replyPayload, baseUrl);
      await stay(
        `${formatted}\n\nKetik kata kunci lain untuk mencari, atau *menu* untuk kembali.`
      );
      break;
    }

    case "owner":
      if (text.length < 2 || text.length > 100) {
        await stay("Mohon tulis nama lengkap pemilik (2 sampai 100 huruf).");
        break;
      }
      d.owner_name = text;
      await say(
        "email",
        `Terima kasih Bapak/Ibu *${text}*.\nMasukkan alamat *Gmail / Email aktif* Bapak/Ibu untuk pembuatan akun login website.\nContoh: *namabapak@gmail.com*`
      );
      break;

    case "email": {
      const candidateEmail = text.trim().toLowerCase();
      if (
        !EMAIL_RE.test(candidateEmail) ||
        candidateEmail.endsWith("@wa.petausaha.local")
      ) {
        await stay(
          "Format email belum valid. Mohon masukkan alamat Gmail/email aktif (contoh: *namabapak@gmail.com*)."
        );
        break;
      }

      const { data: emailOwner } = await db
        .from("users")
        .select("id")
        .ilike("email", candidateEmail)
        .limit(1)
        .maybeSingle<{ id: string }>();

      if (emailOwner && emailOwner.id !== d.upgrade_synthetic_user_id) {
        await stay(
          "Alamat email tersebut sudah terdaftar pada akun lain. Mohon gunakan alamat Gmail/email lain, atau masuk langsung di website dengan akun tersebut."
        );
        break;
      }

      d.owner_email = candidateEmail;
      await say(
        "password",
        "Buat *kata sandi baru* untuk login ke website nanti (minimal 6 karakter).\nContoh: *Sidoarjo2026*\n_(Demi keamanan, Anda dapat menghapus pesan sandi di chat ini setelah terkirim)_"
      );
      break;
    }

    case "password":
      if (text.length < 6 || text.length > 72) {
        await stay(
          "Kata sandi harus antara 6 sampai 72 karakter. Silakan buat kata sandi baru."
        );
        break;
      }
      d.owner_password = text;
      await say(
        "count",
        `Siap, akun untuk *${d.owner_email}* siap dibuat ✅\nAda berapa usaha yang ingin didaftarkan sekaligus? (balas angka *1* sampai *5*)`
      );
      break;

    case "count": {
      const n = parseInt(text, 10);
      if (!n || n < 1 || n > 5) {
        await stay("Balas angka *1* sampai *5* ya.");
        break;
      }
      d.total = n;
      d.index = 0;
      d.current = {};
      await say("name", "Usaha ke-1: apa *nama usaha* Bapak/Ibu?");
      break;
    }

    case "name":
      if (text.length < 2 || text.length > 120) {
        await stay("Nama usaha harus antara 2 sampai 120 huruf.");
        break;
      }
      cur.name = text;
      await askCategory();
      break;

    case "category": {
      const c = pickWaOption(d.list, text);
      if (!c) {
        await stay(
          `Pilihan kategori tidak ditemukan. Balas *angka* atau ketik *nama kategori*:\n${menu(d.list ?? [])}`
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
        await stay("Kecamatan tidak ditemukan. Balas *angka* atau ketik *nama kecamatan* (contoh: *Waru*).");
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
        await stay("Desa/kelurahan tidak ditemukan. Balas *angka* atau ketik *nama desa*.");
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
        await stay("Alamat harus antara 5 sampai 250 huruf, mohon lengkapi.");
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
        "Ceritakan singkat usahanya dan produk/layanan apa saja (maks 300 huruf).\nContoh: Jual baju muslim, kain batik, dan perlengkapan ibadah."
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
        `Status afiliasi Bapak/Ibu?\nBalas angka atau nama:\n${menu(NU_OPTIONS)}`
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
        `• Pemilik & Akun Login: ${d.owner_name} (${d.owner_email ?? "-"})`,
        `• Nama Usaha: ${cur.name}`,
        `• Kategori: ${cur.category_name ?? "-"}`,
        `• Wilayah: ${cur.village_name ?? "-"}, Kec. ${cur.district_name ?? "-"}`,
        `• Alamat: ${cur.address_street}`,
        `• Jam Operasional: ${cur.operational_hours ?? "Belum diisi"}`,
        `• Rentang Harga: ${cur.price_range ?? "Belum diisi"}`,
        `• Afiliasi: ${n.name}`,
        `• Deskripsi: ${cur.description}`,
        "",
        "Balas *YA* untuk menyimpan, atau *ulang* untuk mengulang dari awal.",
      ];
      await say("confirm", summaryLines.join("\n"));
      break;
    }

    case "confirm": {
      if (!/^ya$/i.test(text)) {
        await stay("Balas *YA* untuk menyimpan, atau *ulang* / *batal*.");
        break;
      }

      // Gunakan akun existing atau buat / upgrade akun Gmail + sandi pemilik
      let userAccount: { id: string; email: string } | null = null;

      if (d.existing_user_id && d.owner_email) {
        userAccount = { id: d.existing_user_id, email: d.owner_email };
      } else if (d.upgrade_synthetic_user_id && d.owner_email && d.owner_password) {
        const { error: updAuthErr } = await db.auth.admin.updateUserById(
          d.upgrade_synthetic_user_id,
          {
            email: d.owner_email,
            password: d.owner_password,
            email_confirm: true,
            user_metadata: {
              full_name: d.owner_name,
              whatsapp_number: phone,
            },
          }
        );
        if (updAuthErr) {
          console.error("[wa] Gagal upgrade akun WA ke Gmail:", updAuthErr);
          const isDup = /already|exists|registered/i.test(
            updAuthErr.message ?? ""
          );
          if (isDup) {
            d.owner_email = undefined;
            d.owner_password = undefined;
            await say(
              "email",
              "Alamat email tersebut sudah digunakan akun lain. Mohon masukkan alamat Gmail/email lain:"
            );
          } else {
            await stay("Maaf, gagal menautkan akun email. Coba lagi sebentar.");
          }
          break;
        }
        await db
          .from("users")
          .update({
            email: d.owner_email,
            full_name: d.owner_name,
            whatsapp_number: phone,
          })
          .eq("id", d.upgrade_synthetic_user_id);

        d.owner_password = undefined;
        d.existing_user_id = d.upgrade_synthetic_user_id;
        userAccount = { id: d.upgrade_synthetic_user_id, email: d.owner_email };
      } else if (d.owner_email && d.owner_password) {
        const { data: created, error: createErr } =
          await db.auth.admin.createUser({
            email: d.owner_email,
            password: d.owner_password,
            email_confirm: true,
            user_metadata: {
              full_name: d.owner_name,
              whatsapp_number: phone,
            },
          });
        if (createErr || !created.user) {
          console.error("[wa] Gagal buat akun WA:", createErr);
          const isDup = /already|exists|registered/i.test(
            createErr?.message ?? ""
          );
          if (isDup) {
            d.owner_email = undefined;
            d.owner_password = undefined;
            await say(
              "email",
              "Alamat email tersebut sudah terdaftar di sistem. Mohon gunakan alamat Gmail/email lain:"
            );
          } else {
            await stay(
              "Maaf, terjadi gangguan saat membuat akun. Coba lagi sebentar."
            );
          }
          break;
        }
        await db
          .from("users")
          .update({
            full_name: d.owner_name,
            whatsapp_number: phone,
          })
          .eq("id", created.user.id);

        d.owner_password = undefined;
        d.existing_user_id = created.user.id;
        userAccount = { id: created.user.id, email: d.owner_email };
      } else {
        await say(
          "email",
          "Data email akun belum lengkap. Mohon masukkan alamat *Gmail / Email aktif* Bapak/Ibu:"
        );
        break;
      }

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

      const { data: inserted, error: insErr } = await db
        .from("businesses")
        .insert({
          owner_id: userAccount.id,
          owner_name: d.owner_name!,
          name: cur.name!,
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
        businessName: cur.name!,
        ownerName: d.owner_name!,
      });

      d.index = (d.index ?? 0) + 1;
      d.current = {};
      if (d.index < (d.total ?? 1)) {
        await say(
          "name",
          `Tersimpan ✅\n\nUsaha ke-${d.index + 1}: apa *nama usaha* berikutnya?`
        );
        break;
      }

      const { data: link } = await db.auth.admin.generateLink({
        type: "magiclink",
        email: userAccount.email,
      });
      const hashed = link?.properties?.hashed_token;
      await db.from("wa_sessions").delete().eq("phone", phone);
      await sendWa(
        phone,
        "Alhamdulillah, akun & data usaha Bapak/Ibu sudah tercatat dan menunggu verifikasi Admin PCNU/LPNU Sidoarjo 🙏\n\n" +
          `📧 Email Login: *${userAccount.email}*\n` +
          (baseUrl ? `🌐 Login Website: ${baseUrl}/login\n\n` : "\n") +
          (hashed
            ? `Atau masuk langsung tanpa sandi (sekali pakai, otomatis diarahkan ke Dashboard):\n${baseUrl}/auth/wa-login?token_hash=${encodeURIComponent(hashed)}\n\n`
            : "") +
          "Untuk meminta tautan masuk cepat lagi nanti, ketik *masuk*. Ketik *menu* untuk membuka pencarian usaha."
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
