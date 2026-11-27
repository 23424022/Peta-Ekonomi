"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { UserPlus } from "lucide-react";
import { AuthSplitLayout } from "@/components/auth/AuthSplitLayout";
import { Button } from "@/components/ui/button";
import { GoogleIcon } from "@/components/ui/google-icon";
import { FormField, Input, PasswordInput } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { parseSupabaseAuthError } from "@/lib/auth/auth-error-messages";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { registerSchema } from "@/lib/validations/auth";

function RegisterFormContent() {
  const router = useRouter();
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

  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [whatsappNumber, setWhatsappNumber] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [formError, setFormError] = React.useState<string | null>(null);
  const [isDuplicateEmail, setIsDuplicateEmail] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [googleLoading, setGoogleLoading] = React.useState(false);

  const DUPLICATE_EMAIL_MESSAGE =
    "Email ini sudah terdaftar. Silakan masuk dengan akun yang sudah ada atau gunakan email lain.";

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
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
      const checkRes = await fetch("/api/auth/check-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: parsed.data.email }),
      });

      if (checkRes.ok) {
        const checkPayload = (await checkRes.json()) as {
          success?: boolean;
          data?: { exists?: boolean };
        };
        if (checkPayload.success && checkPayload.data?.exists) {
          setIsDuplicateEmail(true);
          setFormError(DUPLICATE_EMAIL_MESSAGE);
          showToast({
            title: "Email sudah terdaftar",
            description: DUPLICATE_EMAIL_MESSAGE,
            variant: "error",
          });
          return;
        }
      }

      const supabase = createSupabaseBrowserClient();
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
        const parsedErr = parseSupabaseAuthError(error);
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
        if (
          nextPath.startsWith("/dashboard/usaha/baru") &&
          !parsed.data.whatsapp_number
        ) {
          router.replace(
            `/onboarding/whatsapp?next=${encodeURIComponent(nextPath)}`
          );
        } else {
          router.replace(nextPath);
        }
        router.refresh();
      } else {
        showToast({
          title: "Periksa email Anda",
          description:
            "Tautan verifikasi akun telah dikirim ke alamat email Anda.",
          variant: "success",
        });
        router.push("/login");
      }
    } catch {
      setFormError("Terjadi gangguan saat mendaftarkan akun.");
    } finally {
      setSubmitting(false);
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
      title="Buat Akun Baru"
      subtitle="Semua pendaftar otomatis mendapat akses chat dan dapat langsung mendaftarkan usaha."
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
