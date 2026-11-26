export interface ParsedAuthError {
  message: string;
  isEmailUnconfirmed: boolean;
}

export function parseSupabaseAuthError(
  error: { message?: string; code?: string } | null | undefined
): ParsedAuthError {
  const code = (error?.code ?? "").toLowerCase();
  const raw = (error?.message ?? "").trim();
  const lower = raw.toLowerCase();

  if (
    code === "email_not_confirmed" ||
    lower.includes("email not confirmed")
  ) {
    return {
      isEmailUnconfirmed: true,
      message:
        "Email akun ini belum dikonfirmasi. Cek kotak masuk/spam email Anda, atau klik tombol Kirim Ulang Verifikasi di bawah.",
    };
  }

  if (
    code === "invalid_credentials" ||
    lower.includes("invalid login credentials")
  ) {
    return {
      isEmailUnconfirmed: false,
      message:
        "Email atau kata sandi tidak cocok. Pastikan kata sandi benar, gunakan 'Masuk dengan Google' jika akun dibuat lewat Google, atau klik 'Lupa sandi?'.",
    };
  }

  if (
    code === "over_email_send_rate_limit" ||
    code === "over_request_rate_limit" ||
    lower.includes("rate limit") ||
    lower.includes("too many requests") ||
    lower.includes("security purposes")
  ) {
    return {
      isEmailUnconfirmed: false,
      message:
        "Terlalu banyak percobaan. Silakan tunggu sekitar 1 menit lalu coba kembali.",
    };
  }

  if (lower.includes("user already registered")) {
    return {
      isEmailUnconfirmed: false,
      message:
        "Alamat email ini sudah terdaftar. Silakan masuk atau gunakan menu Lupa sandi.",
    };
  }

  return {
    isEmailUnconfirmed: false,
    message: raw
      ? `Gagal masuk: ${raw}`
      : "Email atau kata sandi tidak valid. Silakan periksa kembali.",
  };
}
