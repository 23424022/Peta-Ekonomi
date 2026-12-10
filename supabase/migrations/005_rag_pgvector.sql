-- ============================================================================
-- MIGRASI 005: SUPABASE PGVECTOR & DOKUMEN RAG UNTUK CHATBOT
-- Deskripsi : Mengaktifkan ekstensi vector, membuat tabel rag_documents (768 dim
--             sesuai intfloat/multilingual-e5-base), indeks HNSW cosine,
--             kebijakan RLS publik-baca/service-role-tulis, dan fungsi RPC
--             match_rag_documents yang terparameterisasi.
-- Aman dijalankan ulang (idempoten). Tidak mengubah tabel bisnis yang ada.
-- ============================================================================

-- 1. AKTIFKAN EKSTENSI PGVECTOR
create extension if not exists vector;

-- 2. TABEL PENYIMPANAN CHUNK DOKUMEN & EMBEDDING (768 DIMENSI)
create table if not exists public.rag_documents (
  id uuid primary key default gen_random_uuid(),
  source_type text not null,
  source_id text not null,
  chunk_index integer not null default 0,
  title text not null,
  content text not null,
  content_hash text not null,
  metadata jsonb not null default '{}'::jsonb,
  embedding vector(768) not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint rag_documents_source_type_check check (
    source_type in ('business', 'category', 'platform_guide')
  ),
  constraint rag_documents_chunk_index_check check (chunk_index >= 0),
  constraint rag_documents_source_chunk_unique unique (source_type, source_id, chunk_index)
);

-- 3. INDEKS VECTOR HNSW & INDEKS LOOKUP/DEDUPLIKASI
create index if not exists idx_rag_documents_embedding_hnsw
  on public.rag_documents using hnsw (embedding vector_cosine_ops);

create index if not exists idx_rag_documents_source_lookup
  on public.rag_documents (source_type, source_id);

create index if not exists idx_rag_documents_content_hash
  on public.rag_documents (content_hash);

-- Gunakan ulang trigger updated_at dari Migrasi 001 jika tersedia
do $$
begin
  if exists (
    select 1
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'private'
      and p.proname = 'set_updated_at'
  ) then
    drop trigger if exists trg_rag_documents_updated_at on public.rag_documents;
    create trigger trg_rag_documents_updated_at
      before update on public.rag_documents
      for each row
      execute function private.set_updated_at();
  end if;
end $$;

-- 4. ROW LEVEL SECURITY (HANYA BACA PUBLIK; MUTASI EKSKLUSIF SERVICE_ROLE)
alter table public.rag_documents enable row level security;

drop policy if exists "rag_documents_select_public" on public.rag_documents;
create policy "rag_documents_select_public"
  on public.rag_documents
  for select
  to anon, authenticated
  using (true);

-- 5. FUNGSI RPC SIMILARITY SEARCH TERPARAMETERISASI
create or replace function public.match_rag_documents(
  query_embedding vector(768),
  match_threshold double precision default 0.72,
  match_count integer default 5,
  filter_source_type text default null
)
returns table (
  id uuid,
  source_type text,
  source_id text,
  chunk_index integer,
  title text,
  content text,
  metadata jsonb,
  similarity double precision
)
language sql
stable
security invoker
set search_path = public, extensions
as $$
  select
    rd.id,
    rd.source_type,
    rd.source_id,
    rd.chunk_index,
    rd.title,
    rd.content,
    rd.metadata,
    1 - (rd.embedding <=> query_embedding) as similarity
  from public.rag_documents as rd
  where
    (filter_source_type is null or rd.source_type = filter_source_type)
    and (1 - (rd.embedding <=> query_embedding)) >= coalesce(match_threshold, 0.72)
  order by rd.embedding <=> query_embedding asc
  limit greatest(1, least(coalesce(match_count, 5), 20));
$$;

grant execute on function public.match_rag_documents(vector(768), double precision, integer, text)
  to anon, authenticated, service_role;
