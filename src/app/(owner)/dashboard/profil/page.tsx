"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Bell,
  BellOff,
  CheckCheck,
  CheckCircle2,
  LogOut,
  Save,
  UserCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { formatIndonesianDate } from "@/lib/utils";
import type { AppNotification, UserProfile } from "@/types/database";

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding)
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export default function OwnerProfilePage() {
  const router = useRouter();
  const { showToast } = useToast();

  const [profile, setProfile] = React.useState<UserProfile | null>(null);
  const [fullName, setFullName] = React.useState("");
  const [whatsappNumber, setWhatsappNumber] = React.useState("");
  const [notifications, setNotifications] = React.useState<AppNotification[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [pushSubscribed, setPushSubscribed] = React.useState(false);
  const [pushLoading, setPushLoading] = React.useState(false);

  const loadProfileAndNotifications = React.useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const [profRes, notifRes] = await Promise.all([
        fetch("/api/profile"),
        fetch("/api/notifications?limit=15"),
      ]);
      const profJson = await profRes.json();
      if (!profRes.ok || !profJson.success) {
        setErrorMessage(
          profJson?.error?.message ?? "Gagal memuat profil akun."
        );
        return;
      }

      const data: UserProfile = profJson.data;
      setProfile(data);
      setFullName(data.full_name ?? "");
      setWhatsappNumber(data.whatsapp_number ?? "");

      if (notifRes.ok) {
        const notifJson = await notifRes.json();
        if (notifJson.success) {
          setNotifications(notifJson.data?.items ?? []);
        }
      }
    } catch {
      setErrorMessage("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadProfileAndNotifications();
  }, [loadProfileAndNotifications]);

  React.useEffect(() => {
    async function checkPushState() {
      if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
        return;
      }
      try {
        const reg = await navigator.serviceWorker.ready;
        const sub = await reg.pushManager.getSubscription();
        setPushSubscribed(Boolean(sub));
      } catch {
        // Abaikan jika browser tidak mendukung Push API
      }
    }
    void checkPushState();
  }, []);

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSaveError(null);
    setSaveSuccess(null);
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          whatsapp_number: whatsappNumber.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        const msg = json?.error?.message ?? "Periksa kembali data Anda.";
        setSaveError(msg);
        showToast({
          title: "Gagal memperbarui profil",
          description: msg,
          variant: "error",
        });
        return;
      }
      setProfile(json.data);
      setFullName(json.data.full_name ?? "");
      setWhatsappNumber(json.data.whatsapp_number ?? "");
      setSaveSuccess("Profil akun berhasil diperbarui.");
      showToast({
        title: "Profil berhasil diperbarui",
        variant: "success",
      });
      router.refresh();
    } catch {
      const msg = "Terjadi gangguan jaringan saat menyimpan profil.";
      setSaveError(msg);
      showToast({
        title: "Terjadi gangguan jaringan",
        description: msg,
        variant: "error",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleWebPush() {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      !("PushManager" in window)
    ) {
      showToast({
        title: "Peramban belum mendukung Web Push",
        description: "Gunakan Chrome/Edge terbaru atau instal sebagai aplikasi PWA.",
        variant: "info",
      });
      return;
    }

    setPushLoading(true);
    try {
      const reg = await navigator.serviceWorker.ready;
      const existing = await reg.pushManager.getSubscription();

      if (existing) {
        await fetch("/api/push/subscribe", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ endpoint: existing.endpoint }),
        });
        await existing.unsubscribe();
        setPushSubscribed(false);
        showToast({
          title: "Notifikasi perangkat dinonaktifkan",
          variant: "info",
        });
        return;
      }

      const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim();
      if (!vapidPublicKey) {
        showToast({
          title: "Kunci VAPID Web Push belum dikonfigurasi",
          description: "Isi NEXT_PUBLIC_VAPID_PUBLIC_KEY di environment server.",
          variant: "info",
        });
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        showToast({
          title: "Izin notifikasi ditolak peramban",
          variant: "error",
        });
        return;
      }

      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });

      const subJson = sub.toJSON();
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endpoint: sub.endpoint,
          keys: {
            p256dh: subJson.keys?.p256dh ?? "",
            auth: subJson.keys?.auth ?? "",
          },
        }),
      });

      if (!res.ok) {
        showToast({
          title: "Gagal mengaktifkan notifikasi perangkat",
          variant: "error",
        });
        return;
      }

      setPushSubscribed(true);
      showToast({
        title: "Notifikasi perangkat berhasil diaktifkan",
        variant: "success",
      });
    } catch {
      showToast({
        title: "Gagal mengatur notifikasi perangkat",
        variant: "error",
      });
    } finally {
      setPushLoading(false);
    }
  }

  async function handleMarkAllRead() {
    const res = await fetch("/api/notifications/read", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ all: true }),
    });
    if (res.ok) {
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
      showToast({
        title: "Semua notifikasi ditandai sudah dibaca",
        variant: "success",
      });
    }
  }

  async function handleSignOut() {
    await fetch("/api/auth/signout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <>
      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-44 rounded-2xl" />
          <Skeleton className="h-44 rounded-2xl" />
        </div>
      ) : errorMessage || !profile ? (
        <ErrorState
          description={errorMessage ?? "Gagal memuat profil."}
          onRetry={loadProfileAndNotifications}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            <Card className="p-4 sm:p-6">
              <div className="mb-4 flex items-center justify-between border-b border-slate-200/70 pb-3">
                <div className="flex items-center gap-2">
                  <UserCheck className="h-5 w-5 text-[var(--color-primary)]" />
                  <h2 className="text-base font-bold tracking-tight text-[var(--color-ink)] sm:text-lg">
                    Informasi Akun
                  </h2>
                </div>
                <span className="rounded-full bg-[var(--color-soft-tint)] px-2.5 py-1 text-[11px] font-semibold text-[var(--color-primary)]">
                  Peran: {profile.role}
                </span>
              </div>

              <form onSubmit={handleSaveProfile} className="space-y-4">
                {saveError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/90 px-3.5 py-2.5 text-xs font-medium text-rose-700"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{saveError}</span>
                  </div>
                )}

                {saveSuccess && (
                  <div
                    role="status"
                    className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50/90 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
                    <span>{saveSuccess}</span>
                  </div>
                )}

                <Input label="Alamat Email" value={profile.email} disabled />
                <Input
                  label="Nama Lengkap *"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
                <Input
                  label="Nomor WhatsApp (Opsional)"
                  placeholder="Contoh: 081234567890"
                  hint="Contoh: 081234567890 (opsional, wajib diisi sebelum mendaftarkan usaha)"
                  value={whatsappNumber}
                  onChange={(e) => setWhatsappNumber(e.target.value)}
                />
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={handleSignOut}
                  >
                    <LogOut className="h-4 w-4" />
                    Keluar Akun
                  </Button>
                  <Button type="submit" isLoading={saving} size="sm">
                    <Save className="h-4 w-4" />
                    Simpan Profil
                  </Button>
                </div>
              </form>
            </Card>

            <Card className="p-4 sm:p-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-sm font-bold text-[var(--color-ink)] sm:text-base">
                    Notifikasi Push Perangkat (PWA)
                  </h3>
                  <p className="mt-0.5 text-xs text-[var(--color-ink-muted)]">
                    Terima pemberitahuan langsung saat status verifikasi berubah atau ada pesan masuk.
                  </p>
                </div>
                <Button
                  type="button"
                  variant={pushSubscribed ? "outline" : "primary"}
                  size="sm"
                  isLoading={pushLoading}
                  onClick={handleToggleWebPush}
                >
                  {pushSubscribed ? (
                    <>
                      <BellOff className="h-4 w-4" />
                      Matikan Notifikasi
                    </>
                  ) : (
                    <>
                      <Bell className="h-4 w-4" />
                      Aktifkan Notifikasi
                    </>
                  )}
                </Button>
              </div>
            </Card>
          </div>

          <Card className="p-4 sm:p-5">
            <div className="mb-3 flex items-center justify-between border-b border-slate-200/70 pb-2.5">
              <h3 className="text-sm font-bold tracking-tight text-[var(--color-ink)] sm:text-base">
                Notifikasi Terbaru
              </h3>
              {notifications.some((n) => !n.is_read) && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-[var(--color-primary)] hover:underline"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Tandai Dibaca
                </button>
              )}
            </div>

            {notifications.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--color-ink-muted)]">
                Belum ada riwayat notifikasi.
              </p>
            ) : (
              <div className="space-y-2.5">
                {notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`rounded-xl border p-2.5 text-xs ${
                      n.is_read
                        ? "border-slate-200/70 bg-white/50 text-[var(--color-ink-muted)]"
                        : "border-emerald-300/80 bg-emerald-50/70 text-[var(--color-ink)]"
                    }`}
                  >
                    <p className="font-semibold">{n.title}</p>
                    <p className="mt-0.5 text-xs opacity-90">{n.body}</p>
                    <p className="mt-1 text-[11px] opacity-70">
                      {formatIndonesianDate(n.created_at)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}
    </>
  );
}
