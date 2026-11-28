"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, LogIn, LogOut, MailCheck, ShieldCheck } from "lucide-react";
import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";
import { Button } from "@/components/ui/button";
import { GoogleIcon } from "@/components/ui/google-icon";
import { FormField, Input, PasswordInput } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import {
  getOAuthErrorBanner,
  parseSupabaseAuthError,
} from "@/lib/auth/auth-error-messages";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { loginSchema } from "@/lib/validations/auth";

function LoginFormContent() {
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

  const errorParam = searchParams.get("error");
  const detailParam = searchParams.get("detail");
  const initialBanner = getOAuthErrorBanner(errorParam, detailParam, "owner");

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(initialBanner);
  const [isAdminRedirectHint, setIsAdminRedirectHint] = React.useState(
    errorParam === "gunakan_portal_admin"
  );
  const [formSuccess, setFormSuccess] = React.useState<string | null>(null);
  const [emailUnconfirmed, setEmailUnconfirmed] = React.useState(false);
  const [resendingVerification, setResendingVerification] = React.useState(false);
  const [sendingReset, setSendingReset] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [googleLoading, setGoogleLoading] = React.useState(false);
  const [activeAdminEmail, setActiveAdminEmail] = React.useState<string | null>(
    null
  );
  const [signingOutAdmin, setSigningOutAdmin] = React.useState(false);

  React.useEffect(() => {
    if (!isSupabaseConfigured()) return;
    let mounted = true;
    const supabase = createSupabaseBrowserClient();
    supabase.auth.getUser().then(async ({ data }) => {
      if (!mounted || !data.user) return;
      try {
        const profRes = await fetch("/api/profile");
        if (profRes.ok) {
          const profJson = await profRes.json();
          if (mounted && profJson?.success && profJson.data?.role === "ADMIN") {
            setActiveAdminEmail(data.user.email ?? profJson.data.email ?? "Admin PCNU");
          }
        }
      } catch {
        // abaikan jika gagal memeriksa sesi admin
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleSignOutAdmin = async () => {
    setSigningOutAdmin(true);
    try {
      const supabase = createSupabaseBrowserClient();
      await supabase.auth.signOut();
      setActiveAdminEmail(null);
      setFormSuccess("Sesi Admin telah keluar. Silakan masuk sebagai Pemilik Usaha.");
    } catch {
      setFormError("Gagal keluar dari sesi Admin.");
    } finally {
      setSigningOutAdmin(false);
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    setEmailUnconfirmed(false);
    setIsAdminRedirectHint(false);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Data masuk tidak valid.");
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
      if (activeAdminEmail) {
        await supabase.auth.signOut();
        setActiveAdminEmail(null);
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (error || !data.user) {
        const parsedErr = parseSupabaseAuthError(error);
        setEmailUnconfirmed(parsedErr.isEmailUnconfirmed);
        setFormError(parsedErr.message);
        showToast({
          title: "Gagal masuk",
          description: parsedErr.message,
          variant: "error",
        });
        return;
      }

      let profile: {
        role?: string;
        whatsapp_number?: string | null;
        is_active?: boolean;
      } | null = null;

      try {
        const profRes = await fetch("/api/profile");
        if (profRes.ok) {
          const profJson = await profRes.json();
          if (profJson.success && profJson.data) {
            profile = profJson.data;
          }
        }
      } catch {
        // fallback ke client browser di bawah
      }

      if (!profile) {
        const { data: fallbackProfile } = await supabase
          .from("users")
          .select("role, whatsapp_number, is_active")
          .eq("id", data.user.id)
          .maybeSingle();
        profile = fallbackProfile;
      }

      if (profile?.is_active === false) {
        await supabase.auth.signOut();
        setFormError("Akun Anda sedang dinonaktifkan oleh Admin LPNU.");
        return;
      }

      if (profile?.role === "ADMIN") {
        await supabase.auth.signOut();
        const adminErr =
          "Akun ini terdaftar sebagai Admin PCNU/LPNU dan tidak bisa masuk di halaman Pemilik Usaha. Silakan masuk melalui Portal Khusus Admin PCNU.";
        setIsAdminRedirectHint(true);
        setFormError(adminErr);
        showToast({
          title: "Gunakan Portal Admin PCNU",
          description: adminErr,
          variant: "error",
        });
        return;
      }

      showToast({
        title: "Berhasil masuk",
        description: "Selamat datang kembali di Peta Perekonomian NU Sidoarjo.",
        variant: "success",
      });

      if (
        nextPath.startsWith("/dashboard/usaha/baru") &&
        !profile?.whatsapp_number
      ) {
        window.location.assign(
          `/onboarding/whatsapp?next=${encodeURIComponent(nextPath)}`
        );
      } else {
        window.location.assign(nextPath);
      }
    } catch {
      setFormError("Terjadi gangguan saat menghubungi layanan autentikasi.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendVerification = async () => {
    const targetEmail = email.trim();
    if (!targetEmail) {
      setFormError("Masukkan alamat email Anda terlebih dahulu.");
      return;
    }

    setResendingVerification(true);
    setFormSuccess(null);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: targetEmail,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(
            nextPath
          )}`,
        },
      });

      if (error) {
        setFormError(parseSupabaseAuthError(error).message);
        return;
      }

      setFormError(null);
      setEmailUnconfirmed(false);
      setFormSuccess(
        `Kode OTP verifikasi baru telah dikirim ke ${targetEmail}. Silakan periksa kotak masuk atau folder spam.`
      );
    } catch {
      setFormError("Gagal mengirim ulang email verifikasi.");
    } finally {
      setResendingVerification(false);
    }
  };

  const handleForgotPassword = async () => {
    setFormError(null);
    setFormSuccess(null);

    const targetEmail = email.trim();
    if (!targetEmail || !targetEmail.includes("@")) {
      setFormError(
        "Isi Alamat Email Anda di kolom di atas terlebih dahulu sebelum menekan Lupa sandi."
      );
      return;
    }

    if (!isSupabaseConfigured()) {
      showToast({
        title: "Supabase belum dikonfigurasi",
        variant: "info",
      });
      return;
    }

    setSendingReset(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.resetPasswordForEmail(targetEmail, {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });

      if (error) {
        setFormError(parseSupabaseAuthError(error).message);
        return;
      }

      setFormSuccess(
        `Tautan atur ulang kata sandi telah dikirim ke ${targetEmail}. Silakan periksa kotak masuk atau folder spam Anda.`
      );
      showToast({
        title: "Tautan reset kata sandi terkirim",
        description: `Periksa email ${targetEmail} untuk membuat kata sandi baru.`,
        variant: "success",
      });
    } catch {
      setFormError("Gagal mengirim email atur ulang kata sandi.");
    } finally {
      setSendingReset(false);
    }
  };

  const handleGoogleLogin = async () => {
    setFormError(null);
    setFormSuccess(null);
    setIsAdminRedirectHint(false);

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
        const msg = parseSupabaseAuthError(error).message;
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
        "Gagal membuka halaman masuk Google. Silakan coba beberapa saat lagi.";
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
      mode="owner"
      title="Masuk Pemilik Usaha & Warga NU"
      subtitle="Kelola profil usaha atau hubungi pelaku usaha warga NU Sidoarjo."
    >
      <div className="space-y-4">
        {activeAdminEmail && (
          <div className="space-y-2 rounded-xl border border-emerald-200/90 bg-[#edf5f1] px-3.5 py-2.5 text-xs text-[#134435]">
            <div className="flex items-start gap-2">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1f6e55]" />
              <p>
                Saat ini Anda aktif masuk sebagai Admin PCNU (
                <strong className="font-semibold">{activeAdminEmail}</strong>). Mengirim
                formulir di bawah akan mengganti sesi ke akun Pemilik Usaha.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 pl-6">
              <Link
                href="/admin"
                className="font-semibold text-[#1f6e55] hover:underline"
              >
                Kembali ke Portal Admin &rarr;
              </Link>
              <button
                type="button"
                disabled={signingOutAdmin}
                onClick={handleSignOutAdmin}
                className="inline-flex cursor-pointer items-center gap-1 font-semibold text-rose-700 hover:underline disabled:opacity-50"
              >
                <LogOut className="h-3 w-3" aria-hidden="true" />
                {signingOutAdmin ? "Keluar..." : "Keluar dari Sesi Admin"}
              </button>
            </div>
          </div>
        )}

        {formError && (
          <div
            role="alert"
            className="space-y-2 rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-xs font-medium text-rose-700"
          >
            <p>{formError}</p>
            {isAdminRedirectHint && (
              <Link
                href="/admin/login"
                className="inline-flex items-center font-bold text-[var(--color-primary)] underline-offset-2 hover:underline"
              >
                Buka Portal Khusus Admin PCNU &rarr;
              </Link>
            )}
            {emailUnconfirmed && (
              <div className="space-y-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  isLoading={resendingVerification}
                  onClick={handleResendVerification}
                  className="w-full border-rose-200 bg-white text-rose-700 hover:bg-rose-50"
                >
                  <MailCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  Kirim Ulang Kode OTP
                </Button>
                {email.trim().includes("@") && (
                  <Link
                    href={`/register?verify_email=${encodeURIComponent(
                      email.trim().toLowerCase()
                    )}&next=${encodeURIComponent(nextPath)}`}
                    className="inline-flex items-center font-bold text-[var(--color-primary)] underline-offset-2 hover:underline"
                  >
                    Masukkan Kode OTP 6 Digit &rarr;
                  </Link>
                )}
              </div>
            )}
          </div>
        )}

        {formSuccess && (
          <div
            role="status"
            className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <div className="space-y-1">
              <p>{formSuccess}</p>
              {email.trim().includes("@") &&
                formSuccess.includes("Kode OTP verifikasi") && (
                  <Link
                    href={`/register?verify_email=${encodeURIComponent(
                      email.trim().toLowerCase()
                    )}&next=${encodeURIComponent(nextPath)}`}
                    className="inline-flex items-center font-bold text-[#1f6e55] underline-offset-2 hover:underline"
                  >
                    Masukkan Kode OTP 6 Digit &rarr;
                  </Link>
                )}
            </div>
          </div>
        )}

        <form onSubmit={handlePasswordLogin} className="space-y-3.5">
          <FormField label="Alamat Email" htmlFor="login-email" required>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </FormField>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="login-password"
                className="text-xs font-semibold text-[var(--color-ink)] sm:text-sm"
              >
                Kata Sandi
                <span className="ml-1 text-rose-600" aria-hidden="true">
                  *
                </span>
              </label>
              <button
                type="button"
                disabled={sendingReset}
                onClick={handleForgotPassword}
                suppressHydrationWarning
                className="cursor-pointer text-[11px] font-semibold text-[var(--color-primary)] hover:underline disabled:opacity-50 sm:text-xs"
              >
                {sendingReset ? "Mengirim tautan..." : "Lupa sandi?"}
              </button>
            </div>
            <PasswordInput
              id="login-password"
              autoComplete="current-password"
              placeholder="Minimal 6 karakter"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <Button type="submit" className="w-full" isLoading={submitting}>
            <LogIn className="h-4 w-4" aria-hidden="true" />
            Masuk
          </Button>
        </form>

        <div className="flex items-center gap-3 py-0.5 text-xs text-[var(--color-ink-muted)]">
          <span className="h-px flex-1 bg-slate-300/60" aria-hidden="true" />
          <span>atau lanjutkan dengan</span>
          <span className="h-px flex-1 bg-slate-300/60" aria-hidden="true" />
        </div>

        <Button
          type="button"
          variant="outline"
          className="w-full"
          isLoading={googleLoading}
          onClick={handleGoogleLogin}
        >
          {!googleLoading && <GoogleIcon />}
          Masuk dengan Google
        </Button>

        <p className="pt-1 text-center text-xs text-[var(--color-ink-muted)] sm:text-sm">
          Belum memiliki akun?{" "}
          <Link
            href={`/register?next=${encodeURIComponent(nextPath)}`}
            className="font-semibold text-[var(--color-primary)] hover:underline"
          >
            Daftar Sekarang
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
}

export default function LoginPage() {
  return (
    <React.Suspense fallback={<div className="min-h-dvh" />}>
      <LoginFormContent />
    </React.Suspense>
  );
}
