-- MIGRASI 002: Sesi percakapan chatbot WhatsApp pendaftaran usaha
create table if not exists public.wa_sessions (
  phone text primary key,
  step text not null default 'start',
  draft jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- RLS aktif tanpa policy: hanya service_role (server) yang bisa akses
alter table public.wa_sessions enable row level security;
revoke all on public.wa_sessions from anon, authenticated;
