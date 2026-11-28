"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, LogIn } from "lucide-react";
import { AdminAuthLayout } from "@/components/auth/AdminAuthLayout";
import { Button } from "@/components/ui/button";
import { FormField, Input, PasswordInput } from "@/components/ui/input";
import {
  getOAuthErrorBanner,
  parseSupabaseAuthError,
} from "@/lib/auth/auth-error-messages";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { loginSchema } from "@/lib/validations/auth";

function AdminLoginFormContent() {
  const searchParams = useSearchParams();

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
  const initialBanner =
    errorParam === "bukan_admin"
      ? "Akun ini bukan akun Admin PCNU."
      : getOAuthErrorBanner(errorParam, detailParam, "admin");

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(initialBanner);
  const [isNotAdminHint, setIsNotAdminHint] = React.useState(
    errorParam === "bukan_admin"
  );
  const [formSuccess, setFormSuccess] = React.useState<string | null>(null);
  const [sendingReset, setSendingReset] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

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
      setFormError("Konfigurasi Supabase belum tersedia.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { data: currentSession } = await supabase.auth.getSession();
      if (currentSession.session) {
        await supabase.auth.signOut();
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (error || !data.user) {
        setFormError(parseSupabaseAuthError(error).message);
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
        setIsNotAdminHint(true);
        setFormError("Akun ini bukan akun Admin PCNU.");
        return;
      }

      window.location.assign(nextPath);
    } catch {
      setFormError("Terjadi gangguan saat menghubungi server.");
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
      setFormError("Isi email terlebih dahulu sebelum menekan Lupa sandi.");
      return;
    }

    if (!isSupabaseConfigured()) {
      setFormError("Konfigurasi Supabase belum tersedia.");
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

      setFormSuccess(`Tautan reset kata sandi telah dikirim ke ${targetEmail}.`);
    } catch {
      setFormError("Gagal mengirim tautan atur ulang kata sandi.");
    } finally {
      setSendingReset(false);
    }
  };

  return (
    <AdminAuthLayout title="Login Admin PCNU">
      <div className="space-y-4">
        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-xs font-medium text-rose-700"
          >
            <p>{formError}</p>
            {isNotAdminHint && (
              <Link
                href="/login"
                className="mt-1 inline-flex items-center font-bold text-[#1f6e55] underline-offset-2 hover:underline"
              >
                Buka Login Pemilik Usaha &rarr;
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

        <form onSubmit={handleAdminLogin} className="space-y-3.5">
          <FormField label="Email" htmlFor="admin-email" required>
            <Input
              id="admin-email"
              type="email"
              autoComplete="email"
              placeholder="email@pcnusidoarjo.or.id"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (formError) setFormError(null);
              }}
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
                {sendingReset ? "Mengirim..." : "Lupa sandi?"}
              </button>
            </div>
            <PasswordInput
              id="admin-password"
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (formError) setFormError(null);
              }}
              required
            />
          </div>

          <Button
            type="submit"
            className="h-11 w-full bg-[#143e31] text-white hover:bg-[#0e2e24]"
            isLoading={submitting}
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            Masuk
          </Button>
        </form>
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
