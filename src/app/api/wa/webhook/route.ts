import { NextResponse, type NextRequest } from "next/server";
import { isPointInsideSidoarjoPolygon } from "@/lib/maps/sidoarjo-boundary";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { normalizePhone, sendWa } from "@/lib/wa/fonnte";

export const runtime = "nodejs";

type Biz = {
  name?: string;
  category_id?: string;
  district_id?: string;
  village_id?: string;
  address_street?: string;
  latitude?: number;
  longitude?: number;
  description?: string;
  nu_affiliation?: string;
};
type Opt = { id: string; name: string };
type Draft = {
  owner_name?: string;
  total?: number;
  index?: number;
  current?: Biz;
  list?: Opt[]; // opsi sementara (kategori / kecamatan / desa / status NU)
};

const NU: Opt[] = [
  { id: "WARGA_NU", name: "Warga NU" },
  { id: "SIMPATISAN_NU", name: "Simpatisan NU" },
  { id: "MITRA_NON_NU", name: "Mitra non-NU" },
];

const menu = (items: Opt[]) => items.map((x, i) => `${i + 1}. ${x.name}`).join("\n");
const pick = (list: Opt[] | undefined, text: string) => list?.[parseInt(text, 10) - 1];
const ok = () => NextResponse.json({ ok: true });

export async function POST(req: NextRequest) {
  if (req.nextUrl.searchParams.get("secret") !== process.env.WA_WEBHOOK_SECRET) {
    return NextResponse.json({ ok: false }, { status: 401 });
  }
  const body = await req.json().catch(() => ({}));
  const rawSender = String(body.sender ?? "");
  const text = String(body.message ?? "").trim();
  if (!rawSender || body.device === rawSender) return ok();

  const phone = normalizePhone(rawSender);
  const db = createSupabaseAdminClient();

  // Lokasi: sesuaikan dengan format payload provider (cek dokumentasi Fonnte)
  let lat = Number(body.latitude);
  let lng = Number(body.longitude);
  if (body.location && /^-?\d/.test(String(body.location))) {
    [lat, lng] = String(body.location).split(",").map(Number);
  }

  const { data: s } = await db.from("wa_sessions").select("*").eq("phone", phone).maybeSingle();
  const stale = !!s && Date.now() - new Date(s.updated_at).getTime() > 24 * 3600 * 1000;
  const step: string = !s || stale ? "start" : s.step;
  const d: Draft = !s || stale ? {} : (s.draft as Draft);
  d.current ??= {};
  const cur = d.current;

  const save = (next: string) =>
    db.from("wa_sessions").upsert({ phone, step: next, draft: d, updated_at: new Date().toISOString() });
  const say = async (next: string, msg: string) => {
    await save(next);
    await sendWa(phone, msg);
  };
  const stay = (msg: string) => sendWa(phone, msg);

  if (/^(batal|ulang)$/i.test(text)) {
    await db.from("wa_sessions").delete().eq("phone", phone);
    await sendWa(phone, "Pendaftaran dibatalkan. Kirim pesan apa saja untuk mulai lagi.");
    return ok();
  }

  // Warga lama minta tautan masuk lagi
  if (/^masuk$/i.test(text)) {
    const { data: u } = await db.from("users").select("email").eq("whatsapp_number", phone).maybeSingle();
    if (u) {
      const { data: link } = await db.auth.admin.generateLink({ type: "magiclink", email: u.email });
      const hashed = link?.properties?.hashed_token;
      const base = process.env.NEXT_PUBLIC_APP_URL ?? "";
      if (hashed) {
        await sendWa(phone, `Tautan masuk (sekali pakai):\n${base}/auth/wa-login?token_hash=${hashed}`);
        return ok();
      }
    }
    await sendWa(phone, "Nomor ini belum terdaftar. Kirim pesan apa saja untuk mulai mendaftar.");
    return ok();
  }

  const askCategory = async () => {
    const { data } = await db.from("categories").select("id,name").eq("is_active", true).order("sort_order");
    d.list = data ?? [];
    return say("category", `Jenis usaha ke-${(d.index ?? 0) + 1}? Balas angka:\n${menu(d.list)}`);
  };

  switch (step) {
    case "start":
      await say(
        "owner",
        "Assalamualaikum 🙏 Selamat datang di Peta Usaha NU Sidoarjo.\nSiapa nama Bapak/Ibu?\n(ketik *batal* kapan saja untuk berhenti)"
      );
      break;

    case "owner":
      if (text.length < 2) {
        await stay("Mohon tulis nama lengkap.");
        break;
      }
      d.owner_name = text;
      await say("count", `Terima kasih ${text}. Ada berapa usaha yang ingin didaftarkan? (balas angka 1-5)`);
      break;

    case "count": {
      const n = parseInt(text, 10);
      if (!n || n < 1 || n > 5) {
        await stay("Balas angka 1 sampai 5 ya.");
        break;
      }
      d.total = n;
      d.index = 0;
      d.current = {};
      await say("name", "Usaha ke-1: apa nama usahanya?");
      break;
    }

    case "name":
      if (text.length < 2) {
        await stay("Nama usaha terlalu pendek.");
        break;
      }
      cur.name = text;
      await askCategory();
      break;

    case "category": {
      const c = pick(d.list, text);
      if (!c) {
        await stay("Balas dengan angka pilihan ya.");
        break;
      }
      cur.category_id = c.id;
      const { data } = await db.from("districts").select("id,name").order("name");
      d.list = data ?? [];
      await say("district", `Di kecamatan mana?\n${menu(d.list)}`);
      break;
    }

    case "district": {
      const k = pick(d.list, text);
      if (!k) {
        await stay("Balas dengan angka kecamatan ya.");
        break;
      }
      cur.district_id = k.id;
      const { data } = await db.from("villages").select("id,name").eq("district_id", k.id).order("name");
      d.list = data ?? [];
      await say("village", `Desa/kelurahan?\n${menu(d.list)}`);
      break;
    }

    case "village": {
      const v = pick(d.list, text);
      if (!v) {
        await stay("Balas dengan angka desa ya.");
        break;
      }
      cur.village_id = v.id;
      await say("address", "Alamat lengkap usaha (jalan, RT/RW)?");
      break;
    }

    case "address":
      if (text.length < 5) {
        await stay("Alamat terlalu pendek, mohon lengkapi.");
        break;
      }
      cur.address_street = text;
      await say(
        "location",
        "Kirim lokasi usaha: tekan ikon klip 📎 → *Lokasi* → *Kirim lokasi saat ini*.\nKalau sedang tidak di tempat usaha, balas *lewati* (pengurus akan membantu menandai)."
      );
      break;

    case "location": {
      if (Number.isFinite(lat) && Number.isFinite(lng) && lat && lng) {
        if (!isPointInsideSidoarjoPolygon(lat, lng)) {
          await stay(
            "Titik lokasi yang dikirim berada di luar wilayah Kabupaten Sidoarjo. Mohon kirim lokasi di dalam Kab. Sidoarjo atau balas *lewati*."
          );
          break;
        }
        cur.latitude = lat;
        cur.longitude = lng;
      } else if (/^lewati$/i.test(text)) {
        const { data: dist } = await db
          .from("districts")
          .select("center_lat,center_lng")
          .eq("id", cur.district_id!)
          .single();
        cur.latitude = Number(dist?.center_lat);
        cur.longitude = Number(dist?.center_lng);
      } else {
        await stay("Mohon kirim lokasi lewat fitur Lokasi WhatsApp, atau balas *lewati*.");
        break;
      }
      await say(
        "desc",
        "Ceritakan singkat usahanya dan jual apa saja (maks 300 huruf).\nContoh: Jual baju, kain batik, dan mukena."
      );
      break;
    }

    case "desc":
      if (!text || text.length > 300) {
        await stay("Deskripsi 1 sampai 300 huruf ya.");
        break;
      }
      cur.description = text;
      d.list = NU;
      await say("nu", `Status Bapak/Ibu?\n${menu(NU)}`);
      break;

    case "nu": {
      const n = pick(d.list, text);
      if (!n) {
        await stay("Balas angka 1-3 ya.");
        break;
      }
      cur.nu_affiliation = n.id;
      await say(
        "confirm",
        `Cek data usaha:\n• ${cur.name}\n• ${cur.address_street}\n• ${cur.description}\n\nBalas *YA* jika benar, atau *ulang* untuk mengulang dari awal.`
      );
      break;
    }

    case "confirm": {
      if (!/^ya$/i.test(text)) {
        await stay("Balas *YA* untuk menyimpan, atau *ulang*.");
        break;
      }

      // Cari / buat akun pemilik berdasarkan nomor WA
      let u: { id: string; email: string } | null = null;
      const { data: found } = await db
        .from("users")
        .select("id,email")
        .eq("whatsapp_number", phone)
        .maybeSingle();
      u = found;
      if (!u) {
        const email = `${phone}@wa.petausaha.local`;
        const { data: created, error } = await db.auth.admin.createUser({
          email,
          email_confirm: true,
          user_metadata: { full_name: d.owner_name, whatsapp_number: phone },
        });
        if (error || !created.user) {
          console.error(error);
          await stay("Maaf, terjadi gangguan. Coba lagi nanti.");
          break;
        }
        await db.from("users").update({ whatsapp_number: phone }).eq("id", created.user.id);
        u = { id: created.user.id, email };
      }

      const { error: insErr } = await db.from("businesses").insert({
        ...cur,
        owner_id: u.id,
        owner_name: d.owner_name,
        whatsapp_number: phone,
        status: "PENDING",
      });
      if (insErr) {
        console.error(insErr);
        await stay(`Data belum bisa disimpan: ${insErr.message}\nBalas *ulang* untuk mengulang.`);
        break;
      }

      d.index = (d.index ?? 0) + 1;
      d.current = {};
      if (d.index < (d.total ?? 1)) {
        await say("name", `Tersimpan ✅\nUsaha ke-${d.index + 1}: apa nama usahanya?`);
        break;
      }

      // Selesai: kirim tautan masuk sekali klik ke dashboard
      const { data: link } = await db.auth.admin.generateLink({ type: "magiclink", email: u.email });
      const hashed = link?.properties?.hashed_token;
      const base = process.env.NEXT_PUBLIC_APP_URL ?? "";
      await db.from("wa_sessions").delete().eq("phone", phone);
      await sendWa(
        phone,
        "Alhamdulillah, semua usaha sudah tercatat dan menunggu verifikasi pengurus NU 🙏\n\n" +
          (hashed
            ? `Lihat & ubah data usaha Bapak/Ibu di sini (tautan sekali pakai):\n${base}/auth/wa-login?token_hash=${hashed}\n\nUntuk masuk lagi nanti, kirim kata *masuk* ke nomor ini.`
            : "")
      );
      break;
    }
  }
  return ok();
}
