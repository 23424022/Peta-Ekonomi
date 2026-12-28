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
} from "@/lib/auth/auth-error-messages";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { adminLoginSchema } from "@/lib/validations/auth";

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

  const [username, setUsername] = React.useState("");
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

    const parsed = adminLoginSchema.safeParse({ username, password });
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
      const res = await fetch("/api/auth/admin-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: parsed.data.username,
          password: parsed.data.password,
        }),
      });
      const json = await res.json();

      if (!res.ok || !json?.success) {
        const message =
          json?.error?.message ?? "Username atau kata sandi Admin tidak valid.";
        if (
          json?.error?.code === "FORBIDDEN" &&
          String(message).toLowerCase().includes("bukan akun admin")
        ) {
          setIsNotAdminHint(true);
        }
        setFormError(message);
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

    const targetUsername = username.trim();
    if (targetUsername.length < 3) {
      setFormError(
        "Isi username Admin terlebih dahulu sebelum menekan Lupa sandi."
      );
      return;
    }

    if (!isSupabaseConfigured()) {
      setFormError("Konfigurasi Supabase belum tersedia.");
      return;
    }

    setSendingReset(true);
    try {
      const res = await fetch("/api/auth/admin-reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: targetUsername }),
      });
      const json = await res.json();

      if (!res.ok || !json?.success) {
        setFormError(
          json?.error?.message ?? "Gagal mengirim tautan atur ulang kata sandi."
        );
        return;
      }

      setFormSuccess(
        json.data?.message ??
          "Jika username Admin terdaftar dan aktif, tautan atur ulang kata sandi telah dikirim."
      );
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
          <FormField label="Username Admin" htmlFor="admin-username" required>
            <Input
              id="admin-username"
              type="text"
              autoComplete="username"
              placeholder="adminpcnu"
              value={username}
              onChange={(e) => {
                setUsername(e.target.value);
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
                className="cursor-pointer text-xs font-semibold text-[var(--color-primary)] hover:underline disabled:opacity-50 sm:text-xs"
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
