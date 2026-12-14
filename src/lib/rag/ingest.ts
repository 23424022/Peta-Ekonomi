import { isMissingExtendedSchemaError } from "@/lib/data/lpnu-taxonomy";
import {
  buildBusinessRagChunks,
  buildCategoryRagChunks,
  buildPlatformGuideChunks,
  type IndexableBusinessRow,
  type IndexableCategoryRow,
  type RagChunkDraft,
} from "@/lib/rag/chunking";
import {
  embedPassages,
  resolveEmbeddingProviderKind,
  toPgVectorLiteral,
} from "@/lib/rag/embeddings";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  isSupabaseConfigured,
  isSupabaseServiceRoleConfigured,
} from "@/lib/supabase/env";

export interface RagSyncSummary {
  totalChunks: number;
  embeddedCount: number;
  skippedCount: number;
  deletedCount: number;
  provider: string;
}

type ExistingChunkRow = {
  id: string;
  source_type: string;
  source_id: string;
  chunk_index: number;
  content_hash: string;
};

function chunkKey(
  sourceType: string,
  sourceId: string,
  chunkIndex: number
): string {
  return `${sourceType}::${sourceId}::${chunkIndex}`;
}

function normalizeBusinessJoinRow(raw: Record<string, unknown>): IndexableBusinessRow {
  const cat = Array.isArray(raw.category) ? raw.category[0] : raw.category;
  const dist = Array.isArray(raw.district) ? raw.district[0] : raw.district;
  const vil = Array.isArray(raw.village) ? raw.village[0] : raw.village;

  return {
    id: String(raw.id),
    name: String(raw.name ?? ""),
    owner_name: String(raw.owner_name ?? ""),
    address_street: String(raw.address_street ?? ""),
    regency: raw.regency ? String(raw.regency) : "Kabupaten Sidoarjo",
    description: String(raw.description ?? ""),
    nu_affiliation: raw.nu_affiliation as IndexableBusinessRow["nu_affiliation"],
    operational_hours: raw.operational_hours
      ? String(raw.operational_hours)
      : null,
    price_range: raw.price_range ? String(raw.price_range) : null,
    served_events: Array.isArray(raw.served_events)
      ? (raw.served_events as string[])
      : [],
    subcategory: raw.subcategory ? String(raw.subcategory) : null,
    business_scale:
      (raw.business_scale as IndexableBusinessRow["business_scale"]) ?? null,
    institutional_affiliation:
      (raw.institutional_affiliation as IndexableBusinessRow["institutional_affiliation"]) ??
      null,
    institution_name: raw.institution_name ? String(raw.institution_name) : null,
    products_summary: raw.products_summary ? String(raw.products_summary) : null,
    target_market:
      (raw.target_market as IndexableBusinessRow["target_market"]) ?? null,
    legal_statuses: Array.isArray(raw.legal_statuses)
      ? (raw.legal_statuses as IndexableBusinessRow["legal_statuses"])
      : [],
    partnership_needs: Array.isArray(raw.partnership_needs)
      ? (raw.partnership_needs as IndexableBusinessRow["partnership_needs"])
      : [],
    category: (cat ?? null) as IndexableBusinessRow["category"],
    district: (dist ?? null) as IndexableBusinessRow["district"],
    village: (vil ?? null) as IndexableBusinessRow["village"],
  };
}

const BUSINESS_RAG_SELECT_BASE = `
  id,
  name,
  owner_name,
  address_street,
  regency,
  description,
  nu_affiliation,
  operational_hours,
  price_range,
  served_events,
  category:categories!inner(id, name, slug),
  district:districts!inner(id, name),
  village:villages!inner(id, name, type)
`;

const BUSINESS_RAG_SELECT_EXT = `
  id,
  name,
  owner_name,
  address_street,
  regency,
  description,
  nu_affiliation,
  operational_hours,
  price_range,
  served_events,
  subcategory,
  business_scale,
  institutional_affiliation,
  institution_name,
  products_summary,
  target_market,
  legal_statuses,
  partnership_needs,
  category:categories!inner(id, name, slug),
  district:districts!inner(id, name),
  village:villages!inner(id, name, type)
`;

async function upsertEmbeddedChunks(
  chunks: RagChunkDraft[],
  batchSize: number
): Promise<number> {
  if (chunks.length === 0) return 0;

  const db = createSupabaseAdminClient();
  const vectors = await embedPassages(
    chunks.map((c) => c.content),
    batchSize
  );

  const upsertRows = chunks.map((chunk, idx) => ({
    source_type: chunk.sourceType,
    source_id: chunk.sourceId,
    chunk_index: chunk.chunkIndex,
    title: chunk.title,
    content: chunk.content,
    content_hash: chunk.contentHash,
    metadata: chunk.metadata,
    embedding: toPgVectorLiteral(vectors[idx]),
  }));

  const dbBatchSize = 20;
  for (let i = 0; i < upsertRows.length; i += dbBatchSize) {
    const slice = upsertRows.slice(i, i + dbBatchSize);
    const { error } = await db
      .from("rag_documents")
      .upsert(slice, { onConflict: "source_type,source_id,chunk_index" });
    if (error) {
      throw new Error(`Gagal menyimpan embedding RAG: ${error.message}`);
    }
  }

  return upsertRows.length;
}

export async function syncAllRagDocuments(options?: {
  batchSize?: number;
  dryRun?: boolean;
}): Promise<RagSyncSummary> {
  if (!isSupabaseConfigured() || !isSupabaseServiceRoleConfigured()) {
    throw new Error(
      "Supabase URL dan SUPABASE_SERVICE_ROLE_KEY wajib dikonfigurasi untuk sinkronisasi RAG."
    );
  }

  const db = createSupabaseAdminClient();
  const provider = resolveEmbeddingProviderKind();
  const batchSize = options?.batchSize ?? 8;

  const [initialBusinessesRes, categoriesRes, existingRes] = await Promise.all([
    db
      .from("businesses")
      .select(BUSINESS_RAG_SELECT_EXT)
      .eq("status", "APPROVED")
      .order("verified_at", { ascending: false, nullsFirst: false }),
    db
      .from("categories")
      .select("id, name, slug, sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true }),
    db
      .from("rag_documents")
      .select("id, source_type, source_id, chunk_index, content_hash"),
  ]);
  let businessesRes = initialBusinessesRes;

  if (businessesRes.error && isMissingExtendedSchemaError(businessesRes.error)) {
    const fallbackBiz = await db
      .from("businesses")
      .select(BUSINESS_RAG_SELECT_BASE)
      .eq("status", "APPROVED")
      .order("verified_at", { ascending: false, nullsFirst: false });
    businessesRes = fallbackBiz as typeof businessesRes;
  }

  if (businessesRes.error) {
    throw new Error(`Gagal membaca businesses: ${businessesRes.error.message}`);
  }
  if (categoriesRes.error) {
    throw new Error(`Gagal membaca categories: ${categoriesRes.error.message}`);
  }
  if (existingRes.error) {
    throw new Error(
      `Tabel public.rag_documents belum siap (${existingRes.error.message}). Jalankan migrasi 005_rag_pgvector.sql terlebih dahulu.`
    );
  }

  const desiredChunks: RagChunkDraft[] = [
    ...buildPlatformGuideChunks(),
    ...buildCategoryRagChunks((categoriesRes.data ?? []) as IndexableCategoryRow[]),
    ...(businessesRes.data ?? []).flatMap((raw) =>
      buildBusinessRagChunks(
        normalizeBusinessJoinRow(raw as unknown as Record<string, unknown>)
      )
    ),
  ];

  const desiredKeys = new Set(
    desiredChunks.map((c) => chunkKey(c.sourceType, c.sourceId, c.chunkIndex))
  );
  const existingMap = new Map<string, ExistingChunkRow>();
  const staleIds: string[] = [];

  for (const row of (existingRes.data ?? []) as ExistingChunkRow[]) {
    const key = chunkKey(row.source_type, row.source_id, row.chunk_index);
    existingMap.set(key, row);
    if (!desiredKeys.has(key)) {
      staleIds.push(row.id);
    }
  }

  const toEmbed = desiredChunks.filter((chunk) => {
    const existing = existingMap.get(
      chunkKey(chunk.sourceType, chunk.sourceId, chunk.chunkIndex)
    );
    return !existing || existing.content_hash !== chunk.contentHash;
  });

  const skippedCount = desiredChunks.length - toEmbed.length;

  if (options?.dryRun) {
    return {
      totalChunks: desiredChunks.length,
      embeddedCount: toEmbed.length,
      skippedCount,
      deletedCount: staleIds.length,
      provider,
    };
  }

  const embeddedCount = await upsertEmbeddedChunks(toEmbed, batchSize);

  if (staleIds.length > 0) {
    const { error: delErr } = await db
      .from("rag_documents")
      .delete()
      .in("id", staleIds);
    if (delErr) {
      throw new Error(`Gagal menghapus dokumen usang RAG: ${delErr.message}`);
    }
  }

  return {
    totalChunks: desiredChunks.length,
    embeddedCount,
    skippedCount,
    deletedCount: staleIds.length,
    provider,
  };
}

export async function syncBusinessRagDocument(
  businessId: string
): Promise<void> {
  if (!isSupabaseConfigured() || !isSupabaseServiceRoleConfigured()) return;

  const db = createSupabaseAdminClient();
  let { data: row, error: fetchErr } = await db
    .from("businesses")
    .select(`${BUSINESS_RAG_SELECT_EXT}, status`)
    .eq("id", businessId)
    .maybeSingle();

  if (fetchErr && isMissingExtendedSchemaError(fetchErr)) {
    const fallbackRow = await db
      .from("businesses")
      .select(`${BUSINESS_RAG_SELECT_BASE}, status`)
      .eq("id", businessId)
      .maybeSingle();
    row = fallbackRow.data as typeof row;
    fetchErr = fallbackRow.error;
  }

  if (fetchErr) return;

  if (!row || (row as { status?: string }).status !== "APPROVED") {
    await db
      .from("rag_documents")
      .delete()
      .eq("source_type", "business")
      .eq("source_id", businessId);
    return;
  }

  const desiredChunks = buildBusinessRagChunks(
    normalizeBusinessJoinRow(row as unknown as Record<string, unknown>)
  );

  const { data: existingRows } = await db
    .from("rag_documents")
    .select("id, chunk_index, content_hash")
    .eq("source_type", "business")
    .eq("source_id", businessId);

  const existingByIdx = new Map(
    (existingRows ?? []).map((r) => [r.chunk_index, r])
  );
  const desiredIndices = new Set(desiredChunks.map((c) => c.chunkIndex));

  const toEmbed = desiredChunks.filter((chunk) => {
    const prev = existingByIdx.get(chunk.chunkIndex);
    return !prev || prev.content_hash !== chunk.contentHash;
  });

  if (toEmbed.length > 0) {
    await upsertEmbeddedChunks(toEmbed, 8);
  }

  const staleIds = (existingRows ?? [])
    .filter((r) => !desiredIndices.has(r.chunk_index))
    .map((r) => r.id);

  if (staleIds.length > 0) {
    await db.from("rag_documents").delete().in("id", staleIds);
  }
}

export async function deleteBusinessRagDocument(
  businessId: string
): Promise<void> {
  if (!isSupabaseConfigured() || !isSupabaseServiceRoleConfigured()) return;
  const db = createSupabaseAdminClient();
  await db
    .from("rag_documents")
    .delete()
    .eq("source_type", "business")
    .eq("source_id", businessId);
}

/** Wrapper aman agar mutasi bisnis utama tidak pernah gagal saat sinkronisasi RAG. */
export async function safeSyncBusinessRag(businessId: string): Promise<void> {
  try {
    await syncBusinessRagDocument(businessId);
  } catch (err) {
    console.warn("[rag-sync] Lewati sinkronisasi bisnis:", businessId, err);
  }
}

export async function safeDeleteBusinessRag(businessId: string): Promise<void> {
  try {
    await deleteBusinessRagDocument(businessId);
  } catch (err) {
    console.warn("[rag-sync] Lewati penghapusan dokumen bisnis:", businessId, err);
  }
}
