-- MIGRASI 004: Izinkan promosi role ADMIN melalui Supabase Dashboard (SQL Editor / Table Editor)
--
-- Masalah: trigger private.protect_user_role_and_status() sebelumnya hanya mengizinkan
-- auth.role() = 'service_role' atau private.is_admin(). Ketika dijalankan di SQL Editor
-- atau Table Editor Supabase, koneksi memakai role database postgres/supabase_admin dengan
-- auth.role() bernilai NULL sehingga terkena error 42501:
--   Perubahan peran akun tidak diizinkan secara langsung.
--
-- Solusi: tetap blokir semua JWT publik (anon & authenticated non-admin), tetapi izinkan
-- operasi administratif internal dari SQL Editor / Table Editor (postgres / supabase_admin).

create or replace function private.protect_user_role_and_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.role() = 'service_role'
     or private.is_admin()
     or (auth.role() is null and session_user in ('postgres', 'supabase_admin')) then
    return new;
  end if;

  if new.role is distinct from old.role then
    if current_setting('app.allow_role_upgrade', true) = 'true'
       and old.role = 'USER'
       and new.role = 'PEMILIK_USAHA' then
      return new;
    end if;
    raise exception 'Perubahan peran akun tidak diizinkan secara langsung.' using errcode = '42501';
  end if;

  if new.is_active is distinct from old.is_active then
    raise exception 'Status aktif akun hanya dapat diubah oleh Admin.' using errcode = '42501';
  end if;

  return new;
end;
$$;
