export const EMBEDDING_DIMENSION = 768;
export const DEFAULT_LOCAL_ONNX_MODEL = "Xenova/multilingual-e5-base";
export const DEFAULT_HF_MODEL = "intfloat/multilingual-e5-base";

export type EmbeddingProviderKind =
  | "service"
  | "hf_api"
  | "local_onnx"
  | "disabled";

type FeatureExtractorFn = (
  inputs: string | string[],
  options: { pooling: "mean"; normalize: boolean }
) => Promise<{
  dims?: number[];
  data?: Float32Array | number[];
  tolist?: () => unknown;
}>;

let extractorPromise: Promise<FeatureExtractorFn> | null = null;
let loadedLocalModelId: string | null = null;

export function formatPassageText(text: string): string {
  const clean = text.trim();
  if (!clean) return "";
  return /^passage:\s/i.test(clean) ? clean : `passage: ${clean}`;
}

export function formatQueryText(text: string): string {
  const clean = text.trim();
  if (!clean) return "";
  return /^query:\s/i.test(clean) ? clean : `query: ${clean}`;
}

export function resolveEmbeddingProviderKind(): EmbeddingProviderKind {
  const explicit = process.env.EMBEDDING_PROVIDER?.trim().toLowerCase();
  if (explicit === "disabled" || explicit === "off" || explicit === "none") {
    return "disabled";
  }
  if (process.env.EMBEDDING_SERVICE_URL?.trim()) {
    return "service";
  }
  if (
    process.env.HF_API_TOKEN?.trim() ||
    process.env.HUGGINGFACE_API_KEY?.trim()
  ) {
    return "hf_api";
  }
  return "local_onnx";
}

export function toPgVectorLiteral(vec: number[]): string {
  if (vec.length !== EMBEDDING_DIMENSION) {
    throw new Error(
      `Dimensi embedding tidak valid: ${vec.length} (wajib ${EMBEDDING_DIMENSION}).`
    );
  }
  return `[${vec.map((n) => (Number.isFinite(n) ? n.toFixed(7) : "0")).join(",")}]`;
}

export function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length || a.length === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

function normalizeL2(vec: number[]): number[] {
  let normSq = 0;
  for (const val of vec) {
    normSq += val * val;
  }
  const norm = Math.sqrt(normSq);
  if (!Number.isFinite(norm) || norm <= 0) {
    return vec;
  }
  return vec.map((v) => v / norm);
}

function validateAndNormalizeVector(raw: unknown): number[] {
  if (!Array.isArray(raw)) {
    throw new Error("Respons embedding bukan array angka.");
  }

  let vec: number[];
  if (Array.isArray(raw[0])) {
    // 2D token matrix [seq_len, 768] -> lakukan mean pooling sebelum L2 normalize
    const tokenRows = raw as number[][];
    const dims = tokenRows[0]?.length ?? 0;
    if (dims !== EMBEDDING_DIMENSION) {
      throw new Error(
        `Dimensi token embedding tidak sesuai: ${dims} (wajib ${EMBEDDING_DIMENSION}).`
      );
    }
    const accum = new Array<number>(dims).fill(0);
    for (const token of tokenRows) {
      for (let i = 0; i < dims; i++) {
        accum[i] += Number(token[i] ?? 0);
      }
    }
    const count = Math.max(tokenRows.length, 1);
    vec = accum.map((sum) => sum / count);
  } else {
    vec = raw.map((v) => Number(v));
  }

  if (vec.length !== EMBEDDING_DIMENSION) {
    throw new Error(
      `Dimensi embedding tidak sesuai: ${vec.length} (wajib ${EMBEDDING_DIMENSION}).`
    );
  }

  return normalizeL2(vec);
}

async function getLocalOnnxExtractor(): Promise<FeatureExtractorFn> {
  const modelId =
    process.env.EMBEDDING_MODEL?.trim() || DEFAULT_LOCAL_ONNX_MODEL;

  if (extractorPromise && loadedLocalModelId === modelId) {
    return extractorPromise;
  }

  loadedLocalModelId = modelId;
  extractorPromise = (async () => {
    const transformers = await import("@huggingface/transformers");
    if (transformers.env) {
      transformers.env.allowLocalModels = true;
    }
    const pipe = await transformers.pipeline("feature-extraction", modelId, {
      dtype: "q8",
    });
    return pipe as unknown as FeatureExtractorFn;
  })();

  try {
    return await extractorPromise;
  } catch (err) {
    extractorPromise = null;
    loadedLocalModelId = null;
    throw err;
  }
}

async function embedViaExternalService(
  prefixedTexts: string[],
  mode: "passage" | "query"
): Promise<number[][]> {
  const baseUrl = process.env.EMBEDDING_SERVICE_URL?.trim().replace(/\/+$/, "");
  if (!baseUrl) {
    throw new Error("EMBEDDING_SERVICE_URL belum dikonfigurasi.");
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  const bearer = process.env.EMBEDDING_SERVICE_TOKEN?.trim();
  if (bearer) {
    headers.Authorization = `Bearer ${bearer}`;
  }

  const res = await fetch(`${baseUrl}/embed`, {
    method: "POST",
    headers,
    body: JSON.stringify({ texts: prefixedTexts, mode }),
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    throw new Error(`Layanan embedding HTTP ${res.status}.`);
  }

  const json = (await res.json()) as {
    embeddings?: unknown[];
    embedding?: unknown;
  };
  const rows = Array.isArray(json.embeddings)
    ? json.embeddings
    : json.embedding
    ? [json.embedding]
    : null;

  if (!rows || rows.length !== prefixedTexts.length) {
    throw new Error("Format respons layanan embedding tidak sesuai.");
  }

  return rows.map((row) => validateAndNormalizeVector(row));
}

async function embedViaHuggingFaceApi(
  prefixedTexts: string[]
): Promise<number[][]> {
  const token =
    process.env.HF_API_TOKEN?.trim() || process.env.HUGGINGFACE_API_KEY?.trim();
  if (!token) {
    throw new Error("HF_API_TOKEN belum diisi.");
  }

  const rawModel = process.env.EMBEDDING_MODEL?.trim();
  const modelId =
    rawModel && !rawModel.startsWith("Xenova/")
      ? rawModel
      : DEFAULT_HF_MODEL;

  const endpoint = `https://router.huggingface.co/hf-inference/models/${modelId}/pipeline/feature-extraction`;
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      inputs: prefixedTexts,
      options: { wait_for_model: true },
    }),
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    throw new Error(`Hugging Face Inference API HTTP ${res.status}.`);
  }

  const payload = (await res.json()) as unknown;
  if (!Array.isArray(payload)) {
    throw new Error("Respons Hugging Face API bukan array.");
  }

  if (prefixedTexts.length === 1 && typeof payload[0] === "number") {
    return [validateAndNormalizeVector(payload)];
  }

  if (payload.length !== prefixedTexts.length) {
    throw new Error("Jumlah embedding Hugging Face tidak sesuai input.");
  }

  return payload.map((item) => validateAndNormalizeVector(item));
}

async function embedViaLocalOnnx(prefixedTexts: string[]): Promise<number[][]> {
  const extractor = await getLocalOnnxExtractor();
  const output = await extractor(prefixedTexts, {
    pooling: "mean",
    normalize: true,
  });

  if (typeof output.tolist === "function") {
    const rawList = output.tolist();
    if (Array.isArray(rawList)) {
      if (prefixedTexts.length === 1 && typeof rawList[0] === "number") {
        return [validateAndNormalizeVector(rawList)];
      }
      if (rawList.length === prefixedTexts.length) {
        return rawList.map((row) => validateAndNormalizeVector(row));
      }
    }
  }

  if (output.data && Array.isArray(output.dims)) {
    const dims = output.dims;
    const width = dims[dims.length - 1] ?? EMBEDDING_DIMENSION;
    if (width !== EMBEDDING_DIMENSION) {
      throw new Error(
        `Dimensi tensor ONNX tidak valid: ${width} (wajib ${EMBEDDING_DIMENSION}).`
      );
    }
    const vectors: number[][] = [];
    for (let i = 0; i < prefixedTexts.length; i++) {
      const slice = Array.from(
        output.data.slice(i * width, (i + 1) * width)
      ) as number[];
      vectors.push(normalizeL2(slice));
    }
    return vectors;
  }

  throw new Error("Gagal mengekstrak tensor embedding lokal.");
}

export async function embedTexts(
  texts: string[],
  mode: "passage" | "query"
): Promise<number[][]> {
  if (texts.length === 0) return [];

  const provider = resolveEmbeddingProviderKind();
  if (provider === "disabled") {
    throw new Error("Provider embedding dinonaktifkan melalui EMBEDDING_PROVIDER.");
  }

  const prefixed = texts.map((t) =>
    mode === "query" ? formatQueryText(t) : formatPassageText(t)
  );
  if (prefixed.some((t) => !t)) {
    throw new Error("Teks input embedding tidak boleh kosong.");
  }

  if (provider === "service") {
    return embedViaExternalService(prefixed, mode);
  }
  if (provider === "hf_api") {
    return embedViaHuggingFaceApi(prefixed);
  }
  return embedViaLocalOnnx(prefixed);
}

/**
 * Memproses embedding passage dalam batch kecil secara berurutan untuk menjaga
 * penggunaan RAM tetap hemat pada perangkat dengan memori terbatas.
 */
export async function embedPassages(
  texts: string[],
  batchSize = 8
): Promise<number[][]> {
  if (texts.length === 0) return [];
  const safeBatchSize = Math.max(1, Math.min(batchSize, 16));
  const results: number[][] = [];

  for (let i = 0; i < texts.length; i += safeBatchSize) {
    const batch = texts.slice(i, i + safeBatchSize);
    const vectors = await embedTexts(batch, "passage");
    results.push(...vectors);
  }

  return results;
}

export async function embedQuery(text: string): Promise<number[]> {
  const vectors = await embedTexts([text], "query");
  if (!vectors[0]) {
    throw new Error("Gagal menghasilkan embedding untuk pertanyaan.");
  }
  return vectors[0];
}
