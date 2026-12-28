import { z } from "zod";
import {
  formatZodErrors,
  jsonError,
  jsonSuccess,
  requireAuth,
} from "@/lib/auth/guards";
import { geocodeSidoarjoAddress } from "@/lib/maps/geocode-address";

export const runtime = "nodejs";

const geocodeRequestSchema = z
  .object({
    address: z.string().trim().max(250).optional().default(""),
    village: z.string().trim().max(100).optional().default(""),
    district: z.string().trim().max(100).optional().default(""),
  })
  .refine(
    (data) => Boolean(data.address || data.village || data.district),
    {
      message: "Isi minimal alamat, desa/kelurahan, atau kecamatan.",
    }
  );

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 25;
const userRateMap = new Map<string, number[]>();

function isRateLimited(userId: string): boolean {
  const now = Date.now();
  const recent = (userRateMap.get(userId) ?? []).filter(
    (ts) => now - ts < RATE_WINDOW_MS
  );
  if (recent.length >= RATE_MAX_REQUESTS) {
    userRateMap.set(userId, recent);
    return true;
  }
  recent.push(now);
  userRateMap.set(userId, recent);
  return false;
}

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  if (isRateLimited(auth.context.user.id)) {
    return jsonError(
      "RATE_LIMITED",
      "Terlalu banyak permintaan pencarian koordinat. Tunggu sebentar lalu coba lagi.",
      429
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("VALIDATION_ERROR", "Body permintaan harus berupa JSON.", 400);
  }

  const parsed = geocodeRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Data alamat tidak valid.",
      400,
      formatZodErrors(parsed.error)
    );
  }

  const result = await geocodeSidoarjoAddress({
    address: parsed.data.address,
    village: parsed.data.village,
    district: parsed.data.district,
  });

  if (!result.ok) {
    return jsonError("NOT_FOUND", result.reason, 404);
  }

  return jsonSuccess({
    latitude: result.latitude,
    longitude: result.longitude,
    precision: result.precision,
    display_name: result.displayName,
  });
}
