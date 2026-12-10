import { z } from "zod";
import { jsonError, jsonSuccess, requireAdmin } from "@/lib/auth/guards";
import { syncAllRagDocuments } from "@/lib/rag/ingest";

export const runtime = "nodejs";

const syncRequestSchema = z
  .object({
    dryRun: z.boolean().optional(),
    batchSize: z.number().int().min(1).max(16).optional(),
  })
  .optional();

export async function POST(request: Request) {
  const auth = await requireAdmin();
  if (!auth.ok) return auth.response;

  let body: unknown = undefined;
  try {
    const raw = await request.text();
    if (raw.trim()) {
      body = JSON.parse(raw);
    }
  } catch {
    return jsonError("VALIDATION_ERROR", "Body permintaan harus JSON valid.", 400);
  }

  const parsed = syncRequestSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError("VALIDATION_ERROR", "Parameter sinkronisasi tidak valid.", 400);
  }

  try {
    const summary = await syncAllRagDocuments({
      dryRun: parsed.data?.dryRun ?? false,
      batchSize: parsed.data?.batchSize ?? 8,
    });
    return jsonSuccess(summary);
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Gagal menyinkronkan indeks RAG.";
    return jsonError("INTERNAL_ERROR", msg, 500);
  }
}
