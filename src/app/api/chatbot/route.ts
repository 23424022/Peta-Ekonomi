import { z } from "zod";
import { jsonError, jsonSuccess } from "@/lib/auth/guards";
import { generateChatbotReply } from "@/lib/chatbot/assistant";

export const runtime = "nodejs";

const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 20;
const rateLimitStore = new Map<string, { count: number; resetAt: number }>();

function getClientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const firstIp = forwarded.split(",")[0]?.trim();
    if (firstIp) return firstIp;
  }
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

function checkRateLimit(key: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  if (rateLimitStore.size > 500) {
    for (const [k, v] of rateLimitStore.entries()) {
      if (v.resetAt <= now) rateLimitStore.delete(k);
    }
  }

  const entry = rateLimitStore.get(key);
  if (!entry || entry.resetAt <= now) {
    rateLimitStore.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return { allowed: true, retryAfterSec: 0 };
  }

  if (entry.count >= RATE_LIMIT_MAX_REQUESTS) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    };
  }

  entry.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}

const historyTurnSchema = z.object({
  role: z.enum(["user", "assistant"]),
  text: z.string().trim().min(1).max(600),
});

const chatbotSchema = z.object({
  message: z
    .string()
    .trim()
    .min(1, "Pertanyaan tidak boleh kosong.")
    .max(300, "Pertanyaan maksimal 300 karakter."),
  history: z.array(historyTurnSchema).max(8).optional(),
});

export async function POST(request: Request) {
  const rateCheck = checkRateLimit(getClientKey(request));
  if (!rateCheck.allowed) {
    return jsonError(
      "RATE_LIMITED",
      `Terlalu banyak pertanyaan dalam waktu singkat. Silakan coba lagi dalam ${rateCheck.retryAfterSec} detik.`,
      429
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("VALIDATION_ERROR", "Format permintaan tidak valid.", 400);
  }

  const parsed = chatbotSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "Pertanyaan tidak valid.",
      400
    );
  }

  try {
    const result = await generateChatbotReply(parsed.data.message, {
      channel: "web",
      history: parsed.data.history,
    });
    return jsonSuccess(result);
  } catch (err) {
    console.error("[api/chatbot] Error memproses pertanyaan:", err);
    return jsonError(
      "INTERNAL_ERROR",
      "Layanan asisten sedang mengalami gangguan sementara. Silakan coba lagi.",
      500
    );
  }
}
