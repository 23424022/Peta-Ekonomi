import { jsonError, jsonSuccess } from "@/lib/auth/guards";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST() {
  if (!isSupabaseConfigured()) {
    return jsonError(
      "INTERNAL_ERROR",
      "Layanan autentikasi belum dikonfigurasi.",
      503
    );
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signOut();

  if (error) {
    return jsonError("INTERNAL_ERROR", "Gagal keluar dari sesi akun.", 500);
  }

  return jsonSuccess({ signed_out: true });
}
