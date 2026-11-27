-- MIGRASI 003: Perbaikan izin fungsi helper RLS untuk akses publik (anon)
--
-- Masalah: policy SELECT pada categories & businesses dipakai oleh role anon,
-- tetapi private.is_admin() hanya di-grant ke authenticated. Bila anon
-- mengakses tabel tersebut, Postgres menolak dengan:
--   permission denied for function is_admin
--
-- Fungsi ini SECURITY DEFINER dan hanya mengecek auth.uid(), jadi aman
-- untuk dijalankan oleh anon: untuk anon, auth.uid() adalah NULL.

grant usage on schema private to anon;

grant execute on function private.is_admin() to anon;
grant execute on function private.is_business_owner(uuid) to anon;
grant execute on function private.is_conversation_participant(uuid) to anon;
