-- ============================================================================
-- MIGRASI 009: USERNAME LOGIN KHUSUS ADMIN PCNU / LPNU
-- Deskripsi : Additive & idempoten pada tabel public.users:
--             1. Menambah kolom username (nullable) dengan validasi format.
--             2. Menambah unique partial index pada lower(username).
--             3. Menetapkan username default 'adminpcnu' untuk akun ADMIN
--                pertama yang belum memiliki username.
-- ============================================================================

alter table public.users
  add column if not exists username text;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'users_username_format_check'
      and conrelid = 'public.users'::regclass
  ) then
    alter table public.users
      add constraint users_username_format_check
      check (username is null or username ~ '^[a-z0-9._-]{3,32}$');
  end if;
end $$;

create unique index if not exists idx_users_username_unique
  on public.users (lower(username))
  where username is not null;

-- Set username awal 'adminpcnu' untuk akun ADMIN aktif pertama bila belum diisi
update public.users
set username = 'adminpcnu'
where id = (
  select id
  from public.users
  where role = 'ADMIN'
    and username is null
  order by created_at asc
  limit 1
)
and not exists (
  select 1 from public.users where lower(username) = 'adminpcnu'
);
