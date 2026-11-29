"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  MailCheck,
  RefreshCw,
  ShieldCheck,
  UserPlus,
} from "lucide-react";
import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";
import { Button } from "@/components/ui/button";
import { GoogleIcon } from "@/components/ui/google-icon";
import { FormField, Input, PasswordInput } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { parseSupabaseAuthError } from "@/lib/auth/auth-error-messages";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { registerSchema } from "@/lib/validations/auth";

const DUPLICATE_EMAIL_MESSAGE =
  "Email ini sudah terdaftar. Silakan masuk dengan akun yang sudah ada atau gunakan email lain.";

function RegisterFormContent() {
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const rawNext = searchParams.get("next");
  const nextPath =
    rawNext &&
    rawNext.startsWith("/") &&
    !rawNext.startsWith("//") &&
    !rawNext.startsWith("/admin")
      ? rawNext
      : "/dashboard";

  const rawVerifyEmail = searchParams.get("verify_email")?.trim().toLowerCase() ?? "";
  const hasInitialVerifyEmail = rawVerifyEmail.includes("@");

  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState(hasInitialVerifyEmail ? rawVerifyEmail : "");
  const [whatsappNumber, setWhatsappNumber] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);
  const [formSuccess, setFormSuccess] = React.useState<string | null>(null);
  const [isDuplicateEmail, setIsDuplicateEmail] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [googleLoading, setGoogleLoading] = React.useState(false);

  // State verifikasi OTP 6 digit
  const [otpStep, setOtpStep] = React.useState(hasInitialVerifyEmail);
  const [pendingEmail, setPendingEmail] = React.useState(
    hasInitialVerifyEmail ? rawVerifyEmail : ""
  );
  const [pendingWhatsapp, setPendingWhatsapp] = React.useState("");
  const [otpCode, setOtpCode] = React.useState("");
  const [verifyingOtp, setVerifyingOtp] = React.useState(false);
  const [resendingOtp, setResendingOtp] = React.useState(false);
  const [resendCooldown, setResendCooldown] = React.useState(0);
  const otpInputRefs = React.useRef<Array<HTMLInputElement | null>>([]);

  React.useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setTimeout(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [resendCooldown]);

  React.useEffect(() => {
    if (otpStep) {
      otpInputRefs.current[0]?.focus();
    }
  }, [otpStep]);

  function redirectAfterAuth(whatsappValue: string) {
    if (nextPath.startsWith("/dashboard/usaha/baru") && !whatsappValue) {
      window.location.assign(
        `/onboarding/whatsapp?next=${encodeURIComponent(nextPath)}`
      );
      return;
    }
    window.location.assign(nextPath);
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    setIsDuplicateEmail(false);

    const parsed = registerSchema.safeParse({
      full_name: fullName,
      email,
      whatsapp_number: whatsappNumber,
      password,
    });

    if (!parsed.success) {
      setFormError(
        parsed.error.issues[0]?.message ?? "Periksa kembali isian formulir."
      );
      return;
    }

    if (!isSupabaseConfigured()) {
      showToast({
        title: "Supabase belum dikonfigurasi",
        description:
          "Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY pada .env terlebih dahulu.",
        variant: "info",
      });
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: currentSession } = await supabase.auth.getSession();
      if (currentSession.session) {
        await supabase.auth.signOut();
      }

      const regRes = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: parsed.data.full_name,
          email: parsed.data.email,
          whatsapp_number: parsed.data.whatsapp_number ?? "",
          password: parsed.data.password,
        }),
      });

      const regPayload = (await regRes.json().catch(() => null)) as {
        success?: boolean;
        data?: { mode?: string; email?: string };
        error?: { code?: string; message?: string };
      } | null;

      if (regRes.status === 409) {
        setIsDuplicateEmail(true);
        const dupMsg = regPayload?.error?.message ?? DUPLICATE_EMAIL_MESSAGE;
        setFormError(dupMsg);
        showToast({
          title: "Email sudah terdaftar",
          description: dupMsg,
          variant: "error",
        });
        return;
      }

      if (
        regRes.ok &&
        regPayload?.success &&
        regPayload.data?.mode === "instant_login"
      ) {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: parsed.data.email,
          password: parsed.data.password,
        });

        if (signInErr) {
          setIsDuplicateEmail(true);
          const msg =
            "Akun berhasil dibuat, namun gagal masuk otomatis. Silakan masuk lewat halaman Masuk.";
          setFormError(msg);
          showToast({
            title: "Akun dibuat",
            description: msg,
            variant: "info",
          });
          return;
        }

        showToast({
          title: "Akun berhasil dibuat",
          description: "Selamat bergabung di Peta Perekonomian NU Sidoarjo.",
          variant: "success",
        });
        redirectAfterAuth(parsed.data.whatsapp_number ?? "");
        return;
      }

      if (regRes.status !== 503) {
        const errMsg =
          regPayload?.error?.message ??
          "Pendaftaran gagal. Silakan periksa kembali data Anda atau coba lagi.";
        setFormError(errMsg);
        showToast({
          title: "Pendaftaran gagal",
          description: errMsg,
          variant: "error",
        });
        return;
      }

      // Fallback ke signUp standar hanya jika server belum dikonfigurasi service role (503)
      const { data, error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
            nextPath
          )}`,
          data: {
            full_name: parsed.data.full_name,
            whatsapp_number: parsed.data.whatsapp_number || null,
          },
        },
      });

      if (error) {
        const parsedErr = parseSupabaseAuthError(error, "register");
        const lowerMsg = `${error.message ?? ""}`.toLowerCase();
        if (
          lowerMsg.includes("user already registered") ||
          lowerMsg.includes("already been registered") ||
          lowerMsg.includes("already exists")
        ) {
          setIsDuplicateEmail(true);
        }
        setFormError(parsedErr.message);
        showToast({
          title: "Pendaftaran gagal",
          description: parsedErr.message,
          variant: "error",
        });
        return;
      }

      // Supabase mengembalikan identities: [] tanpa error jika email sudah terkonfirmasi
      // saat opsi Email Confirmation diaktifkan, agar tidak membocorkan status akun.
      if (
        data.user &&
        Array.isArray(data.user.identities) &&
        data.user.identities.length === 0
      ) {
        setIsDuplicateEmail(true);
        setFormError(DUPLICATE_EMAIL_MESSAGE);
        showToast({
          title: "Email sudah terdaftar",
          description: DUPLICATE_EMAIL_MESSAGE,
          variant: "error",
        });
        return;
      }

      if (data.session) {
        showToast({
          title: "Akun berhasil dibuat",
          description: "Selamat bergabung di Peta Perekonomian NU Sidoarjo.",
          variant: "success",
        });
        redirectAfterAuth(parsed.data.whatsapp_number ?? "");
      } else {
        setPendingEmail(parsed.data.email);
        setPendingWhatsapp(parsed.data.whatsapp_number ?? "");
        setOtpCode("");
        setOtpStep(true);
        setResendCooldown(60);
        setFormSuccess(
          `Kode verifikasi 6 digit telah dikirim ke ${parsed.data.email}.`
        );
        showToast({
          title: "Kode OTP terkirim",
          description: `Masukkan 6 digit kode verifikasi yang dikirim ke ${parsed.data.email}.`,
          variant: "success",
        });
      }
    } catch {
      setFormError("Terjadi gangguan saat mendaftarkan akun.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleOtpDigitChange = (index: number, rawValue: string) => {
    const cleaned = rawValue.replace(/\D/g, "");
    if (!cleaned) {
      const chars = Array.from({ length: 6 }, (_, i) => otpCode[i] ?? "");
      chars[index] = "";
      setOtpCode(chars.join("").trimEnd());
      return;
    }

    if (cleaned.length > 1) {
      const nextCode = cleaned.slice(0, 6);
      setOtpCode(nextCode);
      const focusIdx = Math.min(nextCode.length, 5);
      otpInputRefs.current[focusIdx]?.focus();
      return;
    }

    const chars = Array.from({ length: 6 }, (_, i) => otpCode[i] ?? "");
    chars[index] = cleaned;
    setOtpCode(chars.join(""));
    if (index < 5) {
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === "Backspace") {
      const currentChar = otpCode[index] ?? "";
      if (!currentChar && index > 0) {
        e.preventDefault();
        const chars = Array.from({ length: 6 }, (_, i) => otpCode[i] ?? "");
        chars[index - 1] = "";
        setOtpCode(chars.join("").trimEnd());
        otpInputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      e.preventDefault();
      otpInputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      e.preventDefault();
      otpInputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    setOtpCode(pasted);
    const focusIdx = Math.min(pasted.length, 5);
    otpInputRefs.current[focusIdx]?.focus();
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const token = otpCode.replace(/\D/g, "").slice(0, 6);
    if (token.length !== 6) {
      setFormError("Masukkan 6 digit kode OTP yang dikirim ke email Anda.");
      return;
    }

    setVerifyingOtp(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.verifyOtp({
        email: pendingEmail,
        token,
        type: "signup",
      });

      if (error) {
        const msg = parseSupabaseAuthError(error, "otp").message;
        setFormError(msg);
        showToast({
          title: "Verifikasi OTP gagal",
          description: msg,
          variant: "error",
        });
        return;
      }

      showToast({
        title: "Akun berhasil diverifikasi",
        description: "Selamat bergabung di Peta Perekonomian NU Sidoarjo.",
        variant: "success",
      });
      redirectAfterAuth(pendingWhatsapp);
    } catch {
      setFormError("Terjadi gangguan saat memverifikasi kode OTP.");
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleResendOtp = async () => {
    if (!pendingEmail || resendCooldown > 0) return;
    setFormError(null);
    setFormSuccess(null);
    setResendingOtp(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: pendingEmail,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
            nextPath
          )}`,
        },
      });

      if (error) {
        const msg = parseSupabaseAuthError(error, "otp").message;
        setFormError(msg);
        return;
      }

      setResendCooldown(60);
      setOtpCode("");
      setFormSuccess(
        `Kode OTP baru 6 digit telah dikirim ulang ke ${pendingEmail}. Periksa kotak masuk atau folder spam.`
      );
      showToast({
        title: "Kode OTP baru terkirim",
        description: `Periksa email ${pendingEmail}.`,
        variant: "success",
      });
    } catch {
      setFormError("Gagal mengirim ulang kode OTP. Silakan coba beberapa saat lagi.");
    } finally {
      setResendingOtp(false);
    }
  };

  const handleGoogleSignup = async () => {
    setFormError(null);

    if (!isSupabaseConfigured()) {
      showToast({
        title: "Supabase belum dikonfigurasi",
        description:
          "Isi kredensial Supabase pada .env untuk mengaktifkan Google OAuth.",
        variant: "info",
      });
      return;
    }

    setGoogleLoading(true);
    try {
      document.cookie = `nu_auth_next=${encodeURIComponent(
        nextPath
      )}; path=/; max-age=600; SameSite=Lax`;

      const supabase = createSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/auth/callback`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo,
          queryParams: { prompt: "select_account" },
        },
      });

      if (error) {
        const msg = parseSupabaseAuthError(error, "register").message;
        setFormError(msg);
        showToast({
          title: "Gagal membuka Google OAuth",
          description: msg,
          variant: "error",
        });
        setGoogleLoading(false);
      }
    } catch {
      const msg =
        "Gagal membuka halaman pendaftaran Google. Silakan coba beberapa saat lagi.";
      setFormError(msg);
      setGoogleLoading(false);
      showToast({
        title: "Gagal membuka Google OAuth",
        description: msg,
        variant: "error",
      });
    }
  };

  return (
    <AuthSplitLayout
      mode="register"
      title={otpStep ? "Verifikasi Kode OTP" : "Buat Akun Baru"}
      subtitle={
        otpStep
          ? "Masukkan 6 digit kode verifikasi yang telah dikirim ke alamat email Anda."
          : "Semua pendaftar otomatis mendapat akses chat dan dapat langsung mendaftarkan usaha."
      }
    >
      <div className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-xs font-medium text-rose-700"
          >
            <p>{formError}</p>
            {isDuplicateEmail && (
              <Link
                href={
                  nextPath !== "/dashboard"
                    ? `/login?next=${encodeURIComponent(nextPath)}`
                    : "/login"
                }
                className="mt-1.5 inline-block font-semibold text-[#1f6e55] underline underline-offset-2 hover:text-[#16513e]"
              >
                Masuk ke Akun Anda &rarr;
              </Link>
            )}
          </div>
        )}

        {formSuccess && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>{formSuccess}</span>
          </div>
        )}

        {otpStep ? (
          <div className="space-y-4">
            <div className="flex items-start gap-3 rounded-2xl border border-emerald-200/80 bg-[#edf5f1]/85 p-3.5 text-xs text-[#134435]">
              <MailCheck
                className="mt-0.5 h-4 w-4 shrink-0 text-[#1f6e55]"
                aria-hidden="true"
              />
              <div className="space-y-0.5">
                <p className="font-semibold">
                  Kode verifikasi dikirim ke{" "}
                  <span className="font-bold text-[#0e2d23]">{pendingEmail}</span>
                </p>
                <p className="text-[11px] text-slate-600">
                  Periksa kotak masuk atau folder spam, lalu ketik 6 angka kode OTP di
                  bawah ini.
                </p>
              </div>
            </div>

            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="space-y-2">
                <label
                  htmlFor="otp-digit-0"
                  className="block text-xs font-semibold text-[var(--color-ink)] sm:text-sm"
                >
                  Kode OTP 6 Digit
                </label>
                <div className="grid grid-cols-6 gap-2 sm:gap-2.5">
                  {Array.from({ length: 6 }).map((_, idx) => (
                    <input
                      key={idx}
                      id={`otp-digit-${idx}`}
                      ref={(el) => {
                        otpInputRefs.current[idx] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete={idx === 0 ? "one-time-code" : "off"}
                      maxLength={6}
                      aria-label={`Digit OTP ke-${idx + 1}`}
                      value={otpCode[idx] ?? ""}
                      onChange={(e) => handleOtpDigitChange(idx, e.target.value)}
                      onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                      onPaste={handleOtpPaste}
                      className="h-12 w-full rounded-xl border border-slate-300/90 bg-white text-center font-mono text-lg font-extrabold text-[var(--color-ink)] shadow-2xs transition focus:border-[#1f6e55] focus:ring-2 focus:ring-[#1f6e55]/25 focus:outline-none sm:h-13 sm:text-xl"
                    />
                  ))}
                </div>
              </div>

              <Button
                type="submit"
                className="w-full"
                isLoading={verifyingOtp}
                disabled={otpCode.replace(/\D/g, "").length !== 6}
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Verifikasi &amp; Aktifkan Akun
              </Button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
              <button
                type="button"
                disabled={resendingOtp || resendCooldown > 0}
                onClick={handleResendOtp}
                className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-[#1f6e55] hover:underline disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${resendingOtp ? "animate-spin" : ""}`}
                  aria-hidden="true"
                />
                {resendCooldown > 0
                  ? `Kirim ulang dalam ${resendCooldown}d`
                  : "Kirim Ulang Kode OTP"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setOtpStep(false);
                  setOtpCode("");
                  setFormError(null);
                  setFormSuccess(null);
                }}
                className="inline-flex cursor-pointer items-center gap-1 font-medium text-slate-600 hover:text-[var(--color-ink)] hover:underline"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Ganti email
              </button>
            </div>
          </div>
        ) : (
          <>
            <form onSubmit={handleRegister} className="space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <FormField label="Nama Lengkap" htmlFor="reg-name" required>
                  <Input
                    id="reg-name"
                    autoComplete="name"
                    placeholder="Contoh: Ahmad Fauzi"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    required
                  />
                </FormField>
                <FormField
                  label="Nomor WhatsApp (Opsional)"
                  htmlFor="reg-wa"
                  hint="Boleh dikosongkan."
                >
                  <Input
                    id="reg-wa"
                    type="tel"
                    inputMode="tel"
                    placeholder="Opsional"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                  />
                </FormField>
              </div>

              <FormField label="Alamat Email" htmlFor="reg-email" required>
                <Input
                  id="reg-email"
                  type="email"
                  autoComplete="email"
                  placeholder="nama@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </FormField>

              <FormField label="Kata Sandi" htmlFor="reg-password" required>
                <PasswordInput
                  id="reg-password"
                  autoComplete="new-password"
                  placeholder="Minimal 8 karakter"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </FormField>

              <Button type="submit" className="w-full" isLoading={submitting}>
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                Buat Akun
              </Button>
            </form>

            <div className="flex items-center gap-3 py-0.5 text-xs text-[var(--color-ink-muted)]">
              <span className="h-px flex-1 bg-slate-300/60" aria-hidden="true" />
              <span>atau daftar cepat dengan</span>
              <span className="h-px flex-1 bg-slate-300/60" aria-hidden="true" />
            </div>

            <Button
              type="button"
              variant="outline"
              className="w-full"
              isLoading={googleLoading}
              onClick={handleGoogleSignup}
            >
              {!googleLoading && <GoogleIcon />}
              Daftar dengan Google
            </Button>

            <p className="pt-1 text-center text-xs text-[var(--color-ink-muted)] sm:text-sm">
              Sudah punya akun?{" "}
              <Link
                href={`/login?next=${encodeURIComponent(nextPath)}`}
                className="font-semibold text-[var(--color-primary)] hover:underline"
              >
                Masuk di sini
              </Link>
            </p>
          </>
        )}
      </div>
    </AuthSplitLayout>
  );
}

export default function RegisterPage() {
  return (
    <React.Suspense fallback={<div className="min-h-dvh" />}>
      <RegisterFormContent />
    </React.Suspense>
  );
}
