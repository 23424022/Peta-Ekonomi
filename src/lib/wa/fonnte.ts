/** Kirim pesan WhatsApp lewat Fonnte. Ganti isi fungsi ini jika pindah provider. */
export async function sendWa(to: string, message: string) {
  const token = process.env.FONNTE_TOKEN;
  if (!token) {
    console.warn("[wa] FONNTE_TOKEN belum diisi, pesan tidak dikirim.");
    return;
  }
  await fetch("https://api.fonnte.com/send", {
    method: "POST",
    headers: { Authorization: token },
    body: new URLSearchParams({ target: to, message }),
  });
}

/** Normalisasi ke format 08xxxxxxxx (sesuai constraint database). */
export function normalizePhone(raw: string): string {
  const d = raw.replace(/\D/g, "");
  if (d.startsWith("62")) return "0" + d.slice(2);
  if (d.startsWith("8")) return "0" + d;
  return d;
}
