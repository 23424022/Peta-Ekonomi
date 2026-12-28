"use client";

import * as React from "react";
import { Search, ShieldCheck, UserCheck, UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { EmptyState, ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";
import { formatIndonesianDate } from "@/lib/utils";
import type { UserRole } from "@/types/database";

interface AdminUserRow {
  id: string;
  email: string;
  username?: string | null;
  full_name: string;
  whatsapp_number: string | null;
  role: UserRole;
  is_active: boolean;
  business_count: number;
  created_at: string;
}

export default function AdminUsersPage() {
  const { showToast } = useToast();
  const [users, setUsers] = React.useState<AdminUserRow[]>([]);
  const [roleFilter, setRoleFilter] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [loading, setLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);
  const [updatingId, setUpdatingId] = React.useState<string | null>(null);

  const loadUsers = React.useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const params = new URLSearchParams({ limit: "50" });
      if (roleFilter) params.set("role", roleFilter);
      if (query.trim()) params.set("q", query.trim());

      const res = await fetch(`/api/admin/users?${params.toString()}`);
      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMessage(
          json?.error?.message ?? "Gagal memuat daftar pengguna."
        );
        return;
      }
      setUsers(json.data ?? []);
    } catch {
      setErrorMessage("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }, [roleFilter, query]);

  React.useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  async function handleUpdateUser(
    userId: string,
    payload: { role?: UserRole; is_active?: boolean }
  ) {
    setUpdatingId(userId);
    try {
      const res = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast({
          title: "Pembaruan pengguna gagal",
          description: json?.error?.message ?? "Silakan coba lagi.",
          variant: "error",
        });
        return;
      }

      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, ...json.data } : u))
      );
      showToast({
        title: "Status pengguna diperbarui",
        variant: "success",
      });
    } catch {
      showToast({ title: "Gangguan jaringan", variant: "error" });
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-4">
        <Card className="p-3.5 sm:p-4">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <Input
                placeholder="Cari nama, email, atau nomor WhatsApp..."
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                rightIcon={<Search className="h-4 w-4 text-slate-400" />}
              />
            </div>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="glass-input h-11 rounded-xl px-3 text-xs text-[var(--color-ink)] outline-none sm:text-sm"
            >
              <option value="">Semua Peran</option>
              <option value="ADMIN">Admin LPNU</option>
              <option value="PEMILIK_USAHA">Pemilik Usaha</option>
              <option value="USER">Pengguna Umum</option>
            </select>
          </div>
        </Card>

        {loading ? (
          <div className="space-y-2.5">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-20 rounded-2xl" />
            ))}
          </div>
        ) : errorMessage ? (
          <ErrorState description={errorMessage} onRetry={loadUsers} />
        ) : users.length === 0 ? (
          <EmptyState
            title="Tidak ada pengguna yang cocok"
            description="Coba ubah filter peran atau kata kunci pencarian."
          />
        ) : (
          <div className="space-y-2.5">
            {users.map((u) => (
              <Card key={u.id} className="p-3.5 sm:p-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-sm font-bold tracking-tight text-[var(--color-ink)] sm:text-base">
                        {u.full_name}
                      </h3>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                          u.is_active
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-rose-100 text-rose-800"
                        }`}
                      >
                        {u.is_active ? "Aktif" : "Dinonaktifkan"}
                      </span>
                      {u.role === "ADMIN" && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-soft-tint)] px-2 py-0.5 text-xs font-bold text-[var(--color-primary)]">
                          <ShieldCheck className="h-3 w-3" />
                          ADMIN
                        </span>
                      )}
                      {u.username && (
                        <span className="rounded-full border border-slate-200 bg-white px-2 py-0.5 font-mono text-xs font-semibold text-[var(--color-ink-muted)]">
                          @{u.username}
                        </span>
                      )}
                    </div>
                    <p className="truncate text-xs text-[var(--color-ink-muted)]">
                      {u.email} · WA: {u.whatsapp_number || "-"} ·{" "}
                      {u.business_count} usaha · Gabung{" "}
                      {formatIndonesianDate(u.created_at)}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label={`Ubah peran ${u.full_name}`}
                      value={u.role}
                      disabled={updatingId === u.id}
                      onChange={(e) =>
                        handleUpdateUser(u.id, {
                          role: e.target.value as UserRole,
                        })
                      }
                      className="glass-input h-9 rounded-xl px-2.5 text-xs font-semibold text-[var(--color-ink)] outline-none"
                    >
                      <option value="USER">Pengguna</option>
                      <option value="PEMILIK_USAHA">Pemilik Usaha</option>
                      <option value="ADMIN">Admin LPNU</option>
                    </select>

                    <Button
                      variant={u.is_active ? "outline" : "primary"}
                      size="sm"
                      isLoading={updatingId === u.id}
                      onClick={() =>
                        handleUpdateUser(u.id, { is_active: !u.is_active })
                      }
                    >
                      {u.is_active ? (
                        <>
                          <UserX className="h-3.5 w-3.5" />
                          Nonaktifkan
                        </>
                      ) : (
                        <>
                          <UserCheck className="h-3.5 w-3.5" />
                          Aktifkan
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
  );
}
