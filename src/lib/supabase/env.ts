const PLACEHOLDER_MARKERS = [
  "kode-proyek-anda",
  "isi-supabase-anon-key-anda",
  "isi-supabase-service-role-key-anda",
];

function isRealValue(value: string | undefined): value is string {
  if (!value) return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  return !PLACEHOLDER_MARKERS.some((marker) => trimmed.includes(marker));
}

export function isSupabaseConfigured(): boolean {
  return (
    isRealValue(process.env.NEXT_PUBLIC_SUPABASE_URL) &&
    isRealValue(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)
  );
}

export function isSupabaseServiceRoleConfigured(): boolean {
  return isRealValue(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

export function getSupabasePublicEnv(): { url: string; anonKey: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

  if (!isRealValue(url) || !isRealValue(anonKey)) {
    throw new Error(
      "Konfigurasi NEXT_PUBLIC_SUPABASE_URL atau NEXT_PUBLIC_SUPABASE_ANON_KEY belum diisi pada .env.local."
    );
  }

  return { url, anonKey };
}

export function getSupabaseServiceRoleKey(): string {
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!isRealValue(serviceKey)) {
    throw new Error(
      "Konfigurasi SUPABASE_SERVICE_ROLE_KEY belum diisi pada environment server."
    );
  }
  return serviceKey;
}
