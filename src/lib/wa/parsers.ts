import {
  formatOperationalHours,
  formatPriceRange,
  parseOperationalHours,
} from "@/lib/utils/business-formatters";

export type WaOption = {
  id: string;
  name: string;
};

/** Mencocokkan jawaban pengguna dari nomor urut ATAU nama opsi (eksak/awalan/sebagian). */
export function pickWaOption(
  list: WaOption[] | undefined,
  rawText: string
): WaOption | undefined {
  if (!list || list.length === 0) return undefined;
  const trimmed = rawText.trim();
  if (!trimmed) return undefined;

  if (/^\d+$/.test(trimmed)) {
    const idx = parseInt(trimmed, 10) - 1;
    return idx >= 0 && idx < list.length ? list[idx] : undefined;
  }

  const q = trimmed.toLowerCase();
  const exact = list.find((item) => item.name.toLowerCase() === q);
  if (exact) return exact;

  if (q.length >= 2) {
    const starts = list.find((item) => item.name.toLowerCase().startsWith(q));
    if (starts) return starts;

    const contains = list.find((item) => item.name.toLowerCase().includes(q));
    if (contains) return contains;
  }

  return undefined;
}

const HOURS_INDICATOR_RE =
  /(24\s*jam|setiap\s*hari|tiap\s*hari|daily|\b(?:sen(?:in)?|sel(?:asa)?|rab(?:u)?|kam(?:is)?|jum(?:'?at)?|sab(?:tu)?|min(?:ggu)?)\b|\b\d{1,2}[:.]\d{2}\b)/i;

/** Memvalidasi & memformat teks jam operasional dari WhatsApp menjadi string standar. */
export function parseWaOperationalHours(rawText: string): string | null {
  const trimmed = rawText.trim();
  if (!trimmed || !HOURS_INDICATOR_RE.test(trimmed)) {
    return null;
  }

  return formatOperationalHours(parseOperationalHours(trimmed));
}

function parseShorthandAmount(rawNum: string, unit: string): number {
  const u = unit.toLowerCase();
  if (u) {
    const normalized = rawNum.includes(",") || /^\d+\.\d{1,2}$/.test(rawNum)
      ? Number(rawNum.replace(",", "."))
      : Number(rawNum.replace(/[.,]/g, ""));
    if (!Number.isFinite(normalized) || normalized <= 0) return 0;
    const multiplier = u === "jt" || u === "juta" ? 1_000_000 : 1_000;
    return Math.round(normalized * multiplier);
  }

  const withoutDecimalSuffix = rawNum.replace(/,\d{2}$/, "");
  const cleanDigits = withoutDecimalSuffix.replace(/[.,]/g, "");
  const val = Number(cleanDigits);
  return Number.isFinite(val) && val > 0 ? Math.round(val) : 0;
}

/** Mengubah input angka/rb/jt dari WhatsApp menjadi rentang harga Rupiah standar 2 angka. */
export function parseWaPriceRange(rawText: string): string | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  const matches = [
    ...trimmed.matchAll(/(\d+(?:[.,]\d+)?)\s*(jt|juta|rb|ribu|k)?/gi),
  ];

  const amounts: number[] = [];
  for (const m of matches) {
    const val = parseShorthandAmount(m[1], m[2] ?? "");
    if (val > 0) {
      amounts.push(val);
    }
  }

  if (amounts.length === 0) return null;
  if (amounts.length === 1) {
    return formatPriceRange(String(amounts[0]), "");
  }

  return formatPriceRange(String(amounts[0]), String(amounts[1]));
}

/** Mengekstrak tautan HTTPS pertama (misalnya tautan Google Maps) dari pesan WhatsApp. */
export function extractFirstHttpsUrl(rawText: string): string | null {
  const match = rawText.match(/https:\/\/[^\s]+/i);
  if (!match) return null;
  return match[0].replace(/[),.;]+$/, "");
}
