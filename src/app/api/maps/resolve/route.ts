import {
  formatZodErrors,
  jsonError,
  jsonSuccess,
  requireAuth,
} from "@/lib/auth/guards";
import { resolveGoogleMapsUrl } from "@/lib/maps/resolve-google-maps";
import { mapsResolveSchema } from "@/lib/validations/business";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await requireAuth();
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("VALIDATION_ERROR", "Body permintaan harus berupa JSON.", 400);
  }

  const parsed = mapsResolveSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Tautan Google Maps tidak valid.",
      400,
      formatZodErrors(parsed.error)
    );
  }

  const resolved = await resolveGoogleMapsUrl(parsed.data.url);
  if (!resolved.ok) {
    return jsonError(resolved.code, resolved.message, 400);
  }

  return jsonSuccess({
    latitude: resolved.latitude,
    longitude: resolved.longitude,
    resolved_url: resolved.resolvedUrl,
  });
}
