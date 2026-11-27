"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, LogIn, ShieldAlert } from "lucide-react";
import { AdminAuthLayout } from "@/components/auth/AdminAuthLayout";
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

function AdminLoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const rawNext = searchParams.get("next");
  const nextPath =
    rawNext &&
    rawNext.startsWith("/admin") &&
    !rawNext.startsWith("/admin/login") &&
    !rawNext.startsWith("//")
      ? rawNext
      : "/admin";

  const errorParam = searchParams.get("error");
  const detailParam = searchParams.get("detail");
  const initialBanner = getOAuthErrorBanner(errorParam, detailParam, "admin");

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(initialBanner);
  const [isNotAdminHint, setIsNotAdminHint] = React.useState(
    errorParam === "bukan_admin"
  );
  const [formSuccess, setFormSuccess] = React.useState<string | null>(null);
  const [sendingReset, setSendingReset] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [googleLoading, setGoogleLoading] = React.useState(false);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    setIsNotAdminHint(false);

    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "Data masuk tidak valid.");
      return;
    }

    if (!isSupabaseConfigured()) {
      showToast({
        title: "Supabase belum dikonfigurasi",
        description:
          "Isi NEXT_PUBLIC_SUPABASE_URL dan NEXT_PUBLIC_SUPABASE_ANON_KEY pada file .env terlebih dahulu.",
        variant: "info",
      });
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (error || !data.user) {
        const parsedErr = parseSupabaseAuthError(error);
        setFormError(parsedErr.message);
        showToast({
          title: "Gagal masuk Admin",
          description: parsedErr.message,
          variant: "error",
        });
        return;
      }

      let profile: { role?: string; is_active?: boolean } | null = null;

      try {
        const profRes = await fetch("/api/profile");
        if (profRes.ok) {
          const profJson = await profRes.json();
          if (profJson?.success && profJson.data) {
            profile = profJson.data;
          }
        }
      } catch {
        // fallback ke browser client di bawah
      }

      if (!profile) {
        const { data: fallbackProfile } = await supabase
          .from("users")
          .select("role, is_active")
          .eq("id", data.user.id)
          .maybeSingle();
        profile = fallbackProfile;
      }

      if (!profile || profile.is_active === false) {
        await supabase.auth.signOut();
        setFormError(
          profile?.is_active === false
            ? "Akun Admin Anda sedang dinonaktifkan."
            : "Profil akun tidak ditemukan."
        );
        return;
      }

      if (profile.role !== "ADMIN") {
        await supabase.auth.signOut();
        const denyMsg =
          "Akun ini terdaftar sebagai Pemilik Usaha / Warga, bukan Admin PCNU. Silakan masuk melalui Portal Pemilik Usaha.";
        setIsNotAdminHint(true);
        setFormError(denyMsg);
        showToast({
          title: "Bukan Akun Admin PCNU",
          description: denyMsg,
          variant: "error",
        });
        return;
      }

      showToast({
        title: "Berhasil masuk Portal Admin PCNU",
        description: "Selamat bertugas di Peta Perekonomian NU Sidoarjo.",
        variant: "success",
      });

      router.replace(nextPath);
      router.refresh();
    } catch {
      setFormError("Terjadi gangguan saat menghubungi layanan autentikasi.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotPassword = async () => {
    setFormError(null);
    setFormSuccess(null);
    setIsNotAdminHint(false);

    const targetEmail = email.trim();
    if (!targetEmail || !targetEmail.includes("@")) {
      setFormError(
        "Isi Email Pengurus terlebih dahulu sebelum menekan Lupa sandi."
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
        `Tautan atur ulang kata sandi telah dikirim ke ${targetEmail}. Silakan cek kotak masuk/spam Anda.`
      );
    } catch {
      setFormError("Gagal mengirim tautan atur ulang kata sandi.");
    } finally {
      setSendingReset(false);
    }
  };

  const handleGoogleAdminLogin = async () => {
    setFormError(null);
    setFormSuccess(null);
    setIsNotAdminHint(false);

    if (!isSupabaseConfigured()) {
      showToast({
        title: "Supabase belum dikonfigurasi",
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
    <AdminAuthLayout
      title="Masuk Pengurus PCNU / LPNU"
      subtitle="Gunakan akun pengurus yang telah ditetapkan berstatus Admin oleh PCNU & LPNU Kabupaten Sidoarjo."
    >
      <div className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-xs font-medium text-rose-700"
          >
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <div className="space-y-1.5">
              <p>{formError}</p>
              {isNotAdminHint && (
                <Link
                  href="/login"
                  className="inline-flex items-center font-bold text-[var(--color-primary)] underline-offset-2 hover:underline"
                >
                  Masuk ke Portal Pemilik Usaha &rarr;
                </Link>
              )}
            </div>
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

        <form onSubmit={handleAdminLogin} className="space-y-3.5">
          <FormField
            label="Email Pengurus PCNU / LPNU"
            htmlFor="admin-email"
            required
          >
            <Input
              id="admin-email"
              type="email"
              autoComplete="email"
              placeholder="pengurus@pcnusidoarjo.or.id"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </FormField>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="admin-password"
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
              id="admin-password"
              autoComplete="current-password"
              placeholder="Masukkan kata sandi Admin"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <Button type="submit" className="w-full" isLoading={submitting}>
            <LogIn className="h-4 w-4" aria-hidden="true" />
            Masuk ke Portal Admin
          </Button>
        </form>

        <div className="flex items-center gap-3 py-0.5 text-xs text-[var(--color-ink-muted)]">
          <span className="h-px flex-1 bg-slate-300/60" aria-hidden="true" />
          <span>atau SSO khusus pengurus</span>
          <span className="h-px flex-1 bg-slate-300/60" aria-hidden="true" />
        </div>

        <div className="space-y-1.5">
          <Button
            type="button"
            variant="outline"
            className="w-full"
            isLoading={googleLoading}
            onClick={handleGoogleAdminLogin}
          >
            {!googleLoading && <GoogleIcon />}
            SSO Google Pengurus PCNU
          </Button>
          <p className="text-center text-[11px] text-[var(--color-ink-muted)]">
            Hanya untuk alamat email Google yang sudah ditetapkan berstatus Admin
            PCNU/LPNU.
          </p>
        </div>
      </div>
    </AdminAuthLayout>
  );
}

export default function AdminLoginPage() {
  return (
    <React.Suspense fallback={<div className="min-h-dvh" />}>
      <AdminLoginFormContent />
    </React.Suspense>
  );
}
