"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle2, LogIn, ShieldAlert } from "lucide-react";
import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";
import { Button } from "@/components/ui/button";
import { GoogleIcon } from "@/components/ui/google-icon";
import { FormField, Input, PasswordInput } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { parseSupabaseAuthError } from "@/lib/auth/auth-error-messages";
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
  const initialBanner =
    errorParam === "bukan_admin"
      ? "Akses ditolak. Akun Anda bukan akun Admin PCNU/LPNU. Silakan masuk melalui tab Pemilik Usaha."
      : errorParam === "akun_nonaktif"
      ? "Akun Anda sedang dinonaktifkan oleh Admin PCNU/LPNU."
      : errorParam === "oauth_gagal"
      ? "Proses masuk dengan Google gagal. Silakan coba kembali."
      : null;

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(initialBanner);
  const [formSuccess, setFormSuccess] = React.useState<string | null>(null);
  const [sendingReset, setSendingReset] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [googleLoading, setGoogleLoading] = React.useState(false);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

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

      const profRes = await fetch("/api/profile");
      const profJson = profRes.ok ? await profRes.json() : null;
      const profile: { role?: string; is_active?: boolean } | null =
        profJson?.success ? profJson.data : null;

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
          "Akun ini terdaftar sebagai Pemilik Usaha / Warga, bukan Admin PCNU. Silakan pilih tab Pemilik Usaha di atas.";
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
    if (!isSupabaseConfigured()) {
      showToast({
        title: "Supabase belum dikonfigurasi",
        variant: "info",
      });
      return;
    }

    setGoogleLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(
        nextPath
      )}`;
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo },
      });

      if (error) {
        showToast({
          title: "Gagal membuka Google OAuth",
          description: error.message,
          variant: "error",
        });
        setGoogleLoading(false);
      }
    } catch {
      setGoogleLoading(false);
    }
  };

  return (
    <AuthSplitLayout
      mode="admin"
      title="Masuk Portal Admin PCNU"
      subtitle="Khusus pengurus PCNU & LPNU Kabupaten Sidoarjo untuk memverifikasi dan memantau data usaha."
    >
      <div className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-xs font-medium text-rose-700"
          >
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{formError}</span>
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
          <span>atau lanjutkan dengan</span>
          <span className="h-px flex-1 bg-slate-300/60" aria-hidden="true" />
        </div>

        <Button
          type="button"
          variant="outline"
          className="w-full"
          isLoading={googleLoading}
          onClick={handleGoogleAdminLogin}
        >
          {!googleLoading && <GoogleIcon />}
          Masuk Admin dengan Google
        </Button>
      </div>
    </AuthSplitLayout>
  );
}

export default function AdminLoginPage() {
  return (
    <React.Suspense fallback={<div className="min-h-dvh" />}>
      <AdminLoginFormContent />
    </React.Suspense>
  );
}
