import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Masuk sekali klik dari tautan WhatsApp (magic link berbasis token_hash). */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const tokenHash = url.searchParams.get("token_hash");
  if (!tokenHash) {
    return NextResponse.redirect(new URL("/login?error=tautan_tidak_valid", url.origin));
  }

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.verifyOtp({ type: "magiclink", token_hash: tokenHash });
  if (error) {
    return NextResponse.redirect(new URL("/login?error=tautan_kadaluarsa", url.origin));
  }

  return NextResponse.redirect(new URL("/dashboard", url.origin));
}
