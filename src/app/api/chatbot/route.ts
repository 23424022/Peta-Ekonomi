import { z } from "zod";
import { jsonError, jsonSuccess } from "@/lib/auth/guards";
import { generateChatbotReply } from "@/lib/chatbot/assistant";

export const runtime = "nodejs";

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
