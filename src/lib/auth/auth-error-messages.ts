export interface ParsedAuthError {
  message: string;
  isEmailUnconfirmed: boolean;
}

export type AuthErrorContext = "login" | "register" | "otp" | "reset";

export interface SupabaseLikeError {
  message?: string;
  code?: string;
  status?: number;
  name?: string;
}

const CONTEXT_FALLBACK_PREFIX: Record<AuthErrorContext, string> = {
  login: "Gagal masuk",
  register: "Pendaftaran gagal",
  otp: "Verifikasi OTP gagal",
  reset: "Reset sandi gagal",
};

const CONTEXT_DEFAULT_MESSAGE: Record<AuthErrorContext, string> = {
  login: "Email atau kata sandi tidak valid. Silakan periksa kembali.",
  register:
    "Pendaftaran akun belum berhasil. Periksa kembali isian Anda atau coba beberapa saat lagi.",
  otp: "Kode OTP belum berhasil diverifikasi. Periksa 6 angka dari email Anda.",
  reset: "Gagal memperbarui kata sandi. Silakan coba lagi.",
};

export function parseSupabaseAuthError(
  error: SupabaseLikeError | null | undefined,
  context: AuthErrorContext = "login"
): ParsedAuthError {
  const code = (error?.code ?? "").toLowerCase();
  const status = typeof error?.status === "number" ? error.status : undefined;
  const errorName = (error?.name ?? "").toLowerCase();
  const raw = (error?.message ?? "").trim();
  const lower = raw.toLowerCase();

  const isEmptyJson = /^(\{\}|\[\]|\[object object\]|null|undefined)$/i.test(raw);

  if (
    errorName === "authretryablefetcherror" ||
    status === 0 ||
    (status !== undefined && status >= 500) ||
    isEmptyJson ||
    lower.includes("failed to fetch") ||
    lower.includes("networkerror") ||
    lower.includes("network request failed") ||
    lower.includes("error sending confirmation") ||
    lower.includes("unexpected_failure") ||
    lower.includes("smtp")
  ) {
    if (context === "register") {
      return {
        isEmailUnconfirmed: false,
        message:
          "Server pendaftaran atau layanan email OTP sedang sibuk/gangguan sementara (timeout). Silakan tunggu beberapa detik lalu coba buat akun lagi, atau gunakan 'Daftar dengan Google'.",
      };
    }
    if (context === "otp") {
      return {
        isEmailUnconfirmed: true,
        message:
          "Layanan verifikasi atau pengiriman ulang OTP sedang sibuk sementara. Silakan tunggu beberapa detik lalu coba lagi.",
      };
    }
    if (context === "reset") {
      return {
        isEmailUnconfirmed: false,
        message:
          "Layanan penyimpanan kata sandi baru sedang mengalami gangguan server/koneksi sementara. Silakan coba beberapa detik lagi.",
      };
    }
    return {
      isEmailUnconfirmed: false,
      message:
        "Layanan autentikasi sedang sibuk atau koneksi terputus sementara. Silakan tunggu beberapa detik lalu coba masuk kembali.",
    };
  }

  if (
    code === "weak_password" ||
    lower.includes("password should be at least") ||
    lower.includes("weak password")
  ) {
    return {
      isEmailUnconfirmed: false,
      message:
        "Kata sandi terlalu lemah atau kurang panjang. Gunakan minimal 8 karakter dengan kombinasi huruf dan angka.",
    };
  }

  if (
    code === "invalid_email" ||
    code === "validation_failed" ||
    lower.includes("unable to validate email") ||
    lower.includes("invalid format")
  ) {
    return {
      isEmailUnconfirmed: false,
      message:
        "Format alamat email tidak valid. Pastikan email ditulis lengkap (contoh: nama@gmail.com).",
    };
  }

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
    const suffix = raw ? ` (Detail: ${raw.slice(0, 120)})` : "";
    return {
      isEmailUnconfirmed: false,
      message: `Sesi Google OAuth terputus karena alamat asal dan URL redirect tidak cocok. Pastikan URL aplikasi ini sudah ditambahkan di Redirect URLs Supabase, lalu coba lagi.${suffix}`,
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

  if (
    lower.includes("user already registered") ||
    lower.includes("already been registered") ||
    code === "user_already_exists"
  ) {
    return {
      isEmailUnconfirmed: false,
      message:
        "Alamat email ini sudah terdaftar. Silakan masuk atau gunakan menu Lupa sandi.",
    };
  }

  return {
    isEmailUnconfirmed: false,
    message:
      raw && !isEmptyJson
        ? `${CONTEXT_FALLBACK_PREFIX[context]}: ${raw}`
        : CONTEXT_DEFAULT_MESSAGE[context],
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
