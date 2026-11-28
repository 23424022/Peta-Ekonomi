/** Normalisasi ke format 08xxxxxxxx (sesuai constraint database). */
export function normalizePhone(raw: string): string {
  const d = raw.replace(/\D/g, "");
  if (d.startsWith("62")) return "0" + d.slice(2);
  if (d.startsWith("8")) return "0" + d;
  return d;
}

/** Validasi nomor seluler Indonesia dalam format 08xxxxxxxx. */
export function isValidIndonesianMobile(normalizedPhone: string): boolean {
  return /^08[1-9][0-9]{6,11}$/.test(normalizedPhone);
}

/** Menghasilkan variasi format nomor WA (08..., 628..., +628...) untuk pencocokan DB. */
export function phoneVariants(raw: string): string[] {
  const norm = normalizePhone(raw);
  if (!norm) return [];
  if (norm.startsWith("0")) {
    const rest = norm.slice(1);
    return Array.from(new Set([norm, `62${rest}`, `+62${rest}`]));
  }
  return [norm];
}

/** Membuat tautan https://wa.me/62... yang aman untuk tombol WA eksternal. */
export function formatWaMeUrl(
  rawPhone: string,
  prefillText?: string
): string | null {
  const norm = normalizePhone(rawPhone);
  if (!isValidIndonesianMobile(norm)) return null;
  const intl = `62${norm.slice(1)}`;
  if (!prefillText) return `https://wa.me/${intl}`;
  return `https://wa.me/${intl}?text=${encodeURIComponent(prefillText)}`;
}

/** Memeriksa apakah token Fonnte sudah diisi selain nilai placeholder. */
export function isFonnteConfigured(): boolean {
  const token = process.env.FONNTE_TOKEN?.trim();
  return Boolean(token && token !== "isi-token-fonnte-anda");
}

/** Kirim pesan WhatsApp lewat Fonnte. Ganti isi fungsi ini jika pindah provider. */
export async function sendWa(to: string, message: string): Promise<boolean> {
  if (!isFonnteConfigured()) {
    console.warn("[wa] FONNTE_TOKEN belum diisi, pesan tidak dikirim.");
    return false;
  }

  const token = process.env.FONNTE_TOKEN!.trim();

  try {
    const res = await fetch("https://api.fonnte.com/send", {
      method: "POST",
      headers: { Authorization: token },
      body: new URLSearchParams({ target: to, message }),
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      console.error(`[wa] Fonnte error HTTP ${res.status}:`, errBody.slice(0, 200));
      return false;
    }

    return true;
  } catch (err) {
    console.error("[wa] Gagal mengirim pesan ke Fonnte:", err);
    return false;
  }
}
