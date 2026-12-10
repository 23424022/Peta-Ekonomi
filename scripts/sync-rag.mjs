import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";

const rootDir = process.cwd();
const require = createRequire(path.join(rootDir, "package.json"));
const ts = require("typescript");

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const text = fs.readFileSync(filePath, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx <= 0) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(rootDir, ".env"));
loadEnvFile(path.join(rootDir, ".env.local"));

const moduleCache = new Map();

function loadTsModule(relPath) {
  const fullPath = path.resolve(rootDir, relPath);
  if (moduleCache.has(fullPath)) {
    return moduleCache.get(fullPath).exports;
  }

  const src = fs.readFileSync(fullPath, "utf8");
  const transpiled = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });

  const mod = { exports: {} };
  moduleCache.set(fullPath, mod);

  const localRequire = (spec) => {
    if (spec.startsWith("@/")) {
      const baseTarget = path.resolve(rootDir, spec.replace("@/", "src/"));
      if (fs.existsSync(`${baseTarget}.ts`)) {
        return loadTsModule(path.relative(rootDir, `${baseTarget}.ts`));
      }
      if (fs.existsSync(`${baseTarget}.tsx`)) {
        return loadTsModule(path.relative(rootDir, `${baseTarget}.tsx`));
      }
    }
    return require(spec);
  };

  const fn = new Function("exports", "require", "module", transpiled.outputText);
  fn(mod.exports, localRequire, mod);
  return mod.exports;
}

const dryRun = process.argv.includes("--dry-run");
const batchSize = Number(process.env.RAG_SYNC_BATCH_SIZE || "8");

const { syncAllRagDocuments } = loadTsModule("src/lib/rag/ingest.ts");

console.log(
  `[rag:sync] Memulai sinkronisasi RAG (dryRun=${dryRun}, batchSize=${batchSize})...`
);

try {
  const summary = await syncAllRagDocuments({ dryRun, batchSize });
  console.log("[rag:sync] Selesai:", JSON.stringify(summary, null, 2));
} catch (err) {
  console.error(
    "[rag:sync] Gagal:",
    err instanceof Error ? err.message : String(err)
  );
  process.exit(1);
}
