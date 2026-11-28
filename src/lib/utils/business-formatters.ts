export interface DayOption {
  key: string;
  full: string;
}

export const DAY_OPTIONS: DayOption[] = [
  { key: "Sen", full: "Senin" },
  { key: "Sel", full: "Selasa" },
  { key: "Rab", full: "Rabu" },
  { key: "Kam", full: "Kamis" },
  { key: "Jum", full: "Jumat" },
  { key: "Sab", full: "Sabtu" },
  { key: "Min", full: "Minggu" },
];

export interface OperationalHoursDraft {
  days: string[];
  openTime: string;
  closeTime: string;
  is24Hours: boolean;
}

const DAY_INDEX = new Map(DAY_OPTIONS.map((d, idx) => [d.key, idx]));

function formatDaySummary(selectedKeys: string[]): string {
  const ordered = DAY_OPTIONS.filter((d) => selectedKeys.includes(d.key));
  if (ordered.length === 0) return "";
  if (ordered.length === DAY_OPTIONS.length) return "Setiap Hari";
  if (ordered.length === 1) return ordered[0].full;

  const indices = ordered.map((d) => DAY_INDEX.get(d.key) ?? 0);
  const isContiguous = indices.every(
    (idx, pos) => pos === 0 || idx === indices[pos - 1] + 1
  );

  if (isContiguous) {
    return `${ordered[0].full}–${ordered[ordered.length - 1].full}`;
  }

  return ordered.map((d) => d.key).join(", ");
}

export function formatOperationalHours(
  draft: OperationalHoursDraft
): string | null {
  const dayLabel = formatDaySummary(draft.days);
  if (!dayLabel) return null;

  if (draft.is24Hours) {
    return `${dayLabel}, 24 Jam`.slice(0, 120);
  }

  if (draft.openTime && draft.closeTime) {
    return `${dayLabel}, ${draft.openTime}–${draft.closeTime} WIB`.slice(0, 120);
  }

  return dayLabel.slice(0, 120);
}

const FULL_TO_KEY: Array<[RegExp, string]> = [
  [/\bsen(in)?\b/i, "Sen"],
  [/\bsel(asa)?\b/i, "Sel"],
  [/\brab(u)?\b/i, "Rab"],
  [/\bkam(is)?\b/i, "Kam"],
  [/\bjum('?at)?\b/i, "Jum"],
  [/\bsab(tu)?\b/i, "Sab"],
  [/\bmin(ggu)?\b/i, "Min"],
];

export function parseOperationalHours(
  raw: string | null | undefined
): OperationalHoursDraft {
  const text = (raw ?? "").trim();
  if (!text) {
    return {
      days: ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab"],
      openTime: "08:00",
      closeTime: "21:00",
      is24Hours: false,
    };
  }

  const is24Hours = /24\s*jam/i.test(text);
  const days = new Set<string>();

  if (/setiap\s*hari|tiap\s*hari|daily/i.test(text)) {
    DAY_OPTIONS.forEach((d) => days.add(d.key));
  } else {
    const rangeMatch = text.match(
      /\b(sen(?:in)?|sel(?:asa)?|rab(?:u)?|kam(?:is)?|jum(?:'?at)?|sab(?:tu)?|min(?:ggu)?)\s*[-–—s/d.]+\s*(sen(?:in)?|sel(?:asa)?|rab(?:u)?|kam(?:is)?|jum(?:'?at)?|sab(?:tu)?|min(?:ggu)?)/i
    );
    if (rangeMatch) {
      const startKey = FULL_TO_KEY.find(([re]) => re.test(rangeMatch[1]))?.[1];
      const endKey = FULL_TO_KEY.find(([re]) => re.test(rangeMatch[2]))?.[1];
      if (startKey && endKey) {
        const startIdx = DAY_INDEX.get(startKey) ?? 0;
        const endIdx = DAY_INDEX.get(endKey) ?? 6;
        if (startIdx <= endIdx) {
          for (let i = startIdx; i <= endIdx; i++) {
            days.add(DAY_OPTIONS[i].key);
          }
        }
      }
    }

    if (days.size === 0) {
      for (const [re, key] of FULL_TO_KEY) {
        if (re.test(text)) days.add(key);
      }
    }
  }

  const normalizedTimes = [...text.matchAll(/\b(\d{1,2})[:.](\d{2})\b/g)].map(
    (m) => `${m[1].padStart(2, "0")}:${m[2]}`
  );

  return {
    days:
      days.size > 0
        ? DAY_OPTIONS.filter((d) => days.has(d.key)).map((d) => d.key)
        : ["Sen", "Sel", "Rab", "Kam", "Jum", "Sab"],
    openTime: normalizedTimes[0] ?? "08:00",
    closeTime: normalizedTimes[1] ?? "21:00",
    is24Hours,
  };
}

export function sanitizeDigits(raw: string): string {
  return raw.replace(/\D/g, "").slice(0, 10);
}

export function formatRupiahDigits(digits: string): string {
  const clean = sanitizeDigits(digits);
  if (!clean) return "";
  const num = Number(clean);
  if (!Number.isFinite(num)) return "";
  return num.toLocaleString("id-ID");
}

export function formatPriceRange(
  minDigits: string,
  maxDigits: string
): string | null {
  const cleanMin = sanitizeDigits(minDigits);
  const cleanMax = sanitizeDigits(maxDigits);

  const minVal = cleanMin ? Number(cleanMin) : null;
  const maxVal = cleanMax ? Number(cleanMax) : null;

  if (minVal !== null && maxVal !== null) {
    if (minVal === maxVal) {
      return `Rp ${minVal.toLocaleString("id-ID")}`.slice(0, 100);
    }
    const low = Math.min(minVal, maxVal);
    const high = Math.max(minVal, maxVal);
    return `Rp ${low.toLocaleString("id-ID")} – Rp ${high.toLocaleString("id-ID")}`.slice(
      0,
      100
    );
  }

  if (minVal !== null) {
    return `Mulai Rp ${minVal.toLocaleString("id-ID")}`.slice(0, 100);
  }

  if (maxVal !== null) {
    return `Hingga Rp ${maxVal.toLocaleString("id-ID")}`.slice(0, 100);
  }

  return null;
}

export function parsePriceRange(raw: string | null | undefined): {
  minPrice: string;
  maxPrice: string;
} {
  const text = (raw ?? "").trim();
  if (!text) return { minPrice: "", maxPrice: "" };

  const matches = [...text.matchAll(/\d[\d.]*/g)]
    .map((m) => m[0].replace(/\./g, ""))
    .filter((s) => s.length > 0);

  if (matches.length === 0) return { minPrice: "", maxPrice: "" };
  if (matches.length === 1) return { minPrice: matches[0], maxPrice: "" };
  return { minPrice: matches[0], maxPrice: matches[1] };
}
