import { embedQuery, toPgVectorLiteral } from "@/lib/rag/embeddings";
import type { RagSourceType } from "@/lib/rag/chunking";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  isSupabaseConfigured,
  isSupabaseServiceRoleConfigured,
} from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface RetrievedRagChunk {
  id: string;
  sourceType: RagSourceType;
  sourceId: string;
  chunkIndex: number;
  title: string;
  content: string;
  metadata: Record<string, unknown>;
  similarity: number;
}

export interface RagSourceReference {
  sourceType: RagSourceType;
  sourceId: string;
  title: string;
  href?: string;
}

export type RagRetrievalStatus =
  | "ok"
  | "no_relevant_context"
  | "unavailable"
  | "error";

export interface RagRetrievalResult {
  status: RagRetrievalStatus;
  chunks: RetrievedRagChunk[];
  sources: RagSourceReference[];
  businessIds: string[];
  errorReason?: string;
}

export function getRagMatchThreshold(): number {
  const raw = Number(process.env.RAG_MATCH_THRESHOLD ?? "0.76");
  if (!Number.isFinite(raw)) return 0.76;
  return Math.min(Math.max(raw, 0.3), 0.95);
}

export function getRagTopK(): number {
  const raw = Number(process.env.RAG_TOP_K ?? "5");
  if (!Number.isFinite(raw)) return 5;
  return Math.min(Math.max(Math.trunc(raw), 1), 10);
}

function isMissingPgvectorSetupError(message: string, code?: string): boolean {
  const lower = message.toLowerCase();
  const c = (code ?? "").toLowerCase();
  return (
    c === "42883" ||
    c === "42p01" ||
    c === "pgrst202" ||
    lower.includes("match_rag_documents") ||
    lower.includes("rag_documents") ||
    lower.includes("does not exist") ||
    lower.includes("could not find the function")
  );
}

type RpcMatchRow = {
  id: string;
  source_type: RagSourceType;
  source_id: string;
  chunk_index: number;
  title: string;
  content: string;
  metadata: Record<string, unknown> | null;
  similarity: number;
};

export async function retrieveRagContext(
  query: string,
  options?: {
    threshold?: number;
    topK?: number;
    sourceType?: RagSourceType | null;
  }
): Promise<RagRetrievalResult> {
  const cleanQuery = query.trim();
  if (!cleanQuery) {
    return {
      status: "no_relevant_context",
      chunks: [],
      sources: [],
      businessIds: [],
    };
  }

  if (!isSupabaseConfigured()) {
    return {
      status: "unavailable",
      chunks: [],
      sources: [],
      businessIds: [],
      errorReason: "Supabase belum dikonfigurasi.",
    };
  }

  const threshold = options?.threshold ?? getRagMatchThreshold();
  const topK = options?.topK ?? getRagTopK();

  let queryVector: number[];
  try {
    queryVector = await embedQuery(cleanQuery);
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Gagal membuat embedding pertanyaan.";
    return {
      status: "error",
      chunks: [],
      sources: [],
      businessIds: [],
      errorReason: msg,
    };
  }

  try {
    const db = isSupabaseServiceRoleConfigured()
      ? createSupabaseAdminClient()
      : await createSupabaseServerClient();

    const { data, error } = await db.rpc("match_rag_documents", {
      query_embedding: toPgVectorLiteral(queryVector),
      match_threshold: threshold,
      match_count: Math.min(topK * 2, 12),
      filter_source_type: options?.sourceType ?? null,
    });

    if (error) {
      const missing = isMissingPgvectorSetupError(error.message, error.code);
      return {
        status: missing ? "unavailable" : "error",
        chunks: [],
        sources: [],
        businessIds: [],
        errorReason: error.message,
      };
    }

    const rows = (data ?? []) as RpcMatchRow[];
    if (rows.length === 0) {
      return {
        status: "no_relevant_context",
        chunks: [],
        sources: [],
        businessIds: [],
      };
    }

    const seenChunkKeys = new Set<string>();
    const perSourceCounts = new Map<string, number>();
    const chunks: RetrievedRagChunk[] = [];
    const seenSources = new Set<string>();
    const sources: RagSourceReference[] = [];
    const businessIds: string[] = [];
    let totalChars = 0;

    for (const row of rows) {
      const chunkKey = `${row.source_type}::${row.source_id}::${row.chunk_index}`;
      if (seenChunkKeys.has(chunkKey)) continue;

      const sourceKey = `${row.source_type}::${row.source_id}`;
      const sourceCount = perSourceCounts.get(sourceKey) ?? 0;
      if (sourceCount >= 2) continue;

      if (chunks.length >= topK) break;
      if (totalChars + row.content.length > 3500 && chunks.length > 0) break;

      seenChunkKeys.add(chunkKey);
      perSourceCounts.set(sourceKey, sourceCount + 1);
      totalChars += row.content.length;

      const meta = row.metadata ?? {};
      chunks.push({
        id: row.id,
        sourceType: row.source_type,
        sourceId: row.source_id,
        chunkIndex: row.chunk_index,
        title: row.title,
        content: row.content,
        metadata: meta,
        similarity: Number(row.similarity),
      });

      if (!seenSources.has(sourceKey)) {
        seenSources.add(sourceKey);
        const href =
          typeof meta.href === "string"
            ? meta.href
            : row.source_type === "business"
            ? `/usaha/${row.source_id}`
            : undefined;
        sources.push({
          sourceType: row.source_type,
          sourceId: row.source_id,
          title: row.title,
          ...(href ? { href } : {}),
        });
      }

      if (row.source_type === "business" && !businessIds.includes(row.source_id)) {
        businessIds.push(row.source_id);
      }
    }

    return {
      status: chunks.length > 0 ? "ok" : "no_relevant_context",
      chunks,
      sources,
      businessIds,
    };
  } catch (err) {
    const msg =
      err instanceof Error ? err.message : "Gagal melakukan pencarian vector.";
    return {
      status: "error",
      chunks: [],
      sources: [],
      businessIds: [],
      errorReason: msg,
    };
  }
}
