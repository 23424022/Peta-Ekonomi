"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, CheckCircle2, Phone } from "lucide-react";
import { BrandLogo } from "@/components/ui/brand-logo";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { FormField, Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";
import { whatsappSchema } from "@/lib/validations/auth";

function OnboardingWhatsappForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();

  const rawNext = searchParams.get("next");
  const nextPath =
    rawNext && rawNext.startsWith("/") && !rawNext.startsWith("//")
      ? rawNext
      : "/dashboard/usaha/baru";

  const [whatsappNumber, setWhatsappNumber] = React.useState("");
  const [error, setError] = React.useState<string | undefined>();
  const [submitting, setSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = whatsappSchema.safeParse(whatsappNumber);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message);
      return;
    }

    setError(undefined);
    setSubmitting(true);

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ whatsapp_number: parsed.data }),
      });

      const body = await res.json();
      if (!res.ok || !body.success) {
        const msg =
          body?.error?.message ?? "Gagal menyimpan nomor WhatsApp Anda.";
        setError(msg);
        showToast({
          title: "Penyimpanan gagal",
          description: msg,
          variant: "error",
        });
        return;
      }

      showToast({
        title: "Nomor WhatsApp tersimpan",
        description: "Anda sekarang dapat melanjutkan pendaftaran usaha.",
        variant: "success",
      });
      router.replace(nextPath);
      router.refresh();
    } catch {
      showToast({
        title: "Gangguan koneksi",
        description: "Silakan periksa koneksi internet Anda dan coba lagi.",
        variant: "error",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center px-3.5 py-6 pt-safe pb-safe">
      <div className="w-full max-w-md space-y-2.5 sm:space-y-3">
        <Link
          href="/dashboard"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl px-2 text-xs font-semibold text-[var(--color-ink-muted)] hover:text-[var(--color-primary)] sm:min-h-11 sm:text-sm"
        >
          <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
          Ke Dashboard
        </Link>

        <Card className="w-full rounded-2xl">
          <CardHeader className="items-center px-4 pt-5 pb-2 text-center sm:px-6 sm:pt-6">
            <BrandLogo href="/" />
            <div className="mt-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--color-soft-tint)] text-[var(--color-primary)]">
              <Phone className="h-5 w-5" aria-hidden="true" />
            </div>
            <CardTitle className="pt-2 text-lg font-extrabold tracking-tight sm:text-xl">
              Lengkapi Nomor WhatsApp
            </CardTitle>
            <CardDescription className="text-xs leading-relaxed sm:text-sm">
              Sebelum mendaftarkan usaha, akun yang masuk melalui Google atau
              Email wajib melengkapi nomor WhatsApp aktif agar Admin LPNU dan
              warga dapat memverifikasi kontak usaha Anda.
            </CardDescription>
          </CardHeader>

          <CardContent className="px-4 pb-5 sm:px-6 sm:pb-6">
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <FormField
                label="Nomor WhatsApp Aktif"
                htmlFor="onboarding-wa"
                required
                hint="Masukkan nomor telepon/WhatsApp aktif (8–16 digit)."
                error={error}
              >
                <Input
                  id="onboarding-wa"
                  type="tel"
                  inputMode="tel"
                  placeholder="Masukkan nomor WhatsApp aktif"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                  hasError={Boolean(error)}
                  required
                />
              </FormField>

              <Button type="submit" className="w-full" isLoading={submitting}>
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                Simpan &amp; Lanjutkan
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function OnboardingWhatsappPage() {
  return (
    <React.Suspense fallback={<div className="min-h-dvh" />}>
      <OnboardingWhatsappForm />
    </React.Suspense>
  );
}
