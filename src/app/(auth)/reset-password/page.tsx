"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle2, KeyRound } from "lucide-react";
import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";
import { Button } from "@/components/ui/button";
import { FormField, PasswordInput } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { parseSupabaseAuthError } from "@/lib/auth/auth-error-messages";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function ResetPasswordPage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);
  const [done, setDone] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (password.length < 8) {
      setFormError("Kata sandi baru minimal terdiri dari 8 karakter.");
      return;
    }

    if (password !== confirmPassword) {
      setFormError("Konfirmasi kata sandi tidak cocok.");
      return;
    }

    if (!isSupabaseConfigured()) {
      setFormError("Layanan autentikasi Supabase belum dikonfigurasi.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createSupabaseBrowserClient();
      const { error } = await supabase.auth.updateUser({ password });

      if (error) {
        setFormError(parseSupabaseAuthError(error, "reset").message);
        return;
      }

      setDone(true);
      showToast({
        title: "Kata sandi berhasil diperbarui",
        description: "Silakan masuk menggunakan kata sandi baru Anda.",
        variant: "success",
      });

      window.setTimeout(() => {
        router.replace("/login");
        router.refresh();
      }, 1500);
    } catch {
      setFormError("Terjadi gangguan saat menyimpan kata sandi baru.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout
      mode="reset"
      title="Atur Kata Sandi Baru"
      subtitle="Masukkan kata sandi baru minimal 8 karakter untuk mengamankan akun Anda."
    >
      {done ? (
        <div className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/90 p-4 text-xs text-emerald-900 sm:text-sm">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <p className="font-bold">Kata sandi berhasil diperbarui</p>
              <p className="mt-1 text-emerald-800">
                Mengalihkan ke halaman masuk...
              </p>
            </div>
          </div>
          <Link href="/login" className="block">
            <Button className="w-full" size="sm">
              Lanjut ke Halaman Masuk
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {formError}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            <FormField
              label="Kata Sandi Baru"
              htmlFor="reset-new-password"
              required
              hint="Minimal 8 karakter (kombinasikan huruf dan angka)."
            >
              <PasswordInput
                id="reset-new-password"
                autoComplete="new-password"
                placeholder="Minimal 8 karakter"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </FormField>

            <FormField
              label="Konfirmasi Kata Sandi Baru"
              htmlFor="reset-confirm-password"
              required
            >
              <PasswordInput
                id="reset-confirm-password"
                autoComplete="new-password"
                placeholder="Ulangi kata sandi baru"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </FormField>

            <Button type="submit" className="w-full" isLoading={submitting}>
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              Simpan Kata Sandi Baru
            </Button>
          </form>

          <p className="text-center text-xs text-[var(--color-ink-muted)]">
            Kembali ke{" "}
            <Link
              href="/login"
              className="font-semibold text-[var(--color-primary)] hover:underline"
            >
              Halaman Masuk
            </Link>
          </p>
        </div>
      )}
    </AuthSplitLayout>
  );
}
