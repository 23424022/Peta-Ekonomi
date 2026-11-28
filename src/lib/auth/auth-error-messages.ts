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
        "Email akun ini belum dikonfirmasi dengan kode OTP 6 digit. Periksa kotak masuk/spam email Anda atau klik Kirim Ulang Kode OTP di bawah.",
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
    lower.includes("unsupported provider") ||
    lower.includes("provider is not enabled")
  ) {
    return {
      isEmailUnconfirmed: false,
      message:
        "Login dengan Google belum diaktifkan di Supabase Dashboard (Authentication -> Providers -> Google).",
    };
  }

  if (lower.includes("redirect_uri_mismatch")) {
    return {
      isEmailUnconfirmed: false,
      message:
        "Alamat callback Google OAuth belum cocok. Pastikan https://<project-ref>.supabase.co/auth/v1/callback sudah terdaftar di Google Cloud Console.",
    };
  }

  if (
    lower.includes("pkce") ||
    lower.includes("code verifier") ||
    lower.includes("flow state") ||
    lower.includes("bad_oauth_state")
  ) {
    return {
      isEmailUnconfirmed: false,
      message:
        "Sesi Google OAuth terputus karena alamat asal dan URL redirect tidak cocok. Pastikan URL aplikasi ini sudah ditambahkan di Redirect URLs Supabase, lalu coba lagi.",
    };
  }

  if (lower.includes("access_denied")) {
    return {
      isEmailUnconfirmed: false,
      message: "Proses masuk dengan Google dibatalkan.",
    };
  }

  if (lower.includes("database error saving new user")) {
    return {
      isEmailUnconfirmed: false,
      message:
        "Gagal membuat profil pengguna baru di database Supabase. Pastikan migrasi tabel public.users sudah dijalankan.",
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

  if (lower.includes("unable to exchange external code")) {
    return {
      isEmailUnconfirmed: false,
      message:
        "Autentikasi Google gagal menukar kode sesi. Pastikan Client Secret di Supabase sama dengan Google Cloud Console dan status Audience Google Auth sudah dipublikasikan (In production).",
    };
  }

  if (
    code === "otp_expired" ||
    lower.includes("token has expired") ||
    lower.includes("otp_expired") ||
    lower.includes("invalid otp") ||
    lower.includes("token is invalid")
  ) {
    return {
      isEmailUnconfirmed: true,
      message:
        "Kode OTP tidak valid atau sudah kedaluwarsa. Periksa kembali 6 angka di email Anda atau klik Kirim Ulang Kode.",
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

export function getOAuthErrorBanner(
  errorParam: string | null,
  detailParam: string | null,
  portal: "owner" | "admin"
): string | null {
  if (!errorParam) return null;

  if (errorParam === "gunakan_portal_admin" && portal === "owner") {
    return "Akun ini terdaftar sebagai Pengurus PCNU / LPNU. Silakan masuk melalui Portal Khusus Admin PCNU.";
  }

  if (errorParam === "bukan_admin" && portal === "admin") {
    return "Akses ditolak. Akun ini bukan akun Pengurus PCNU / LPNU. Silakan masuk melalui halaman Pemilik Usaha.";
  }

  if (errorParam === "akun_nonaktif") {
    return "Akun Anda sedang dinonaktifkan oleh Admin PCNU / LPNU.";
  }

  if (errorParam === "konfigurasi") {
    return "Layanan autentikasi Supabase belum dikonfigurasi pada environment server.";
  }

  if (errorParam === "tautan_tidak_valid") {
    return "Tautan masuk dari WhatsApp tidak valid. Kirim kata 'masuk' ke chatbot WhatsApp NU Sidoarjo untuk mendapatkan tautan baru.";
  }

  if (errorParam === "tautan_kadaluarsa") {
    return "Tautan masuk dari WhatsApp sudah kedaluwarsa atau pernah digunakan. Kirim kata 'masuk' ke chatbot WhatsApp NU Sidoarjo untuk meminta tautan baru.";
  }

  if (errorParam === "kode_oauth_kosong") {
    if (detailParam && detailParam.trim()) {
      return parseSupabaseAuthError({ message: detailParam.trim() }).message;
    }
    return "Google OAuth tidak mengembalikan kode sesi. Pastikan Google Provider aktif dan URL callback situs ini sudah didaftarkan di Supabase Redirect URLs.";
  }

  if (errorParam === "oauth_gagal") {
    if (detailParam && detailParam.trim()) {
      return parseSupabaseAuthError({ message: detailParam.trim() }).message;
    }
    return "Proses masuk dengan Google gagal. Pastikan Google Provider aktif dan Redirect URLs Supabase sudah sesuai.";
  }

  return null;
}
