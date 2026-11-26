"use client";

import * as React from "react";
import { Pencil, PlusCircle, Trash2 } from "lucide-react";
import {
  CATEGORY_ICON_OPTIONS,
  CategoryIcon,
} from "@/components/ui/category-icon";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ConfirmDialog, ErrorState } from "@/components/ui/states";
import { useToast } from "@/components/ui/toast";

interface CategoryRow {
  id: string;
  name: string;
  slug: string;
  icon_name: string;
  marker_color: string;
  sort_order: number;
  is_active: boolean;
  business_count: number;
}

function slugifyName(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export default function AdminCategoriesPage() {
  const { showToast } = useToast();
  const [items, setItems] = React.useState<CategoryRow[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [errorMessage, setErrorMessage] = React.useState<string | null>(null);

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [name, setName] = React.useState("");
  const [slug, setSlug] = React.useState("");
  const [iconName, setIconName] = React.useState("store");
  const [markerColor, setMarkerColor] = React.useState("#1F6E55");
  const [sortOrder, setSortOrder] = React.useState(10);
  const [isActive, setIsActive] = React.useState(true);
  const [saving, setSaving] = React.useState(false);

  const [deleteTarget, setDeleteTarget] = React.useState<CategoryRow | null>(
    null
  );
  const [deleting, setDeleting] = React.useState(false);

  const loadCategories = React.useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/admin/categories");
      const json = await res.json();
      if (!res.ok || !json.success) {
        setErrorMessage(
          json?.error?.message ?? "Gagal memuat daftar kategori usaha."
        );
        return;
      }
      setItems(json.data ?? []);
    } catch {
      setErrorMessage("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadCategories();
  }, [loadCategories]);

  function openCreateModal() {
    setEditingId(null);
    setName("");
    setSlug("");
    setIconName("store");
    setMarkerColor("#1F6E55");
    setSortOrder(items.length + 1);
    setIsActive(true);
    setModalOpen(true);
  }

  function openEditModal(cat: CategoryRow) {
    setEditingId(cat.id);
    setName(cat.name);
    setSlug(cat.slug);
    setIconName(cat.icon_name);
    setMarkerColor(cat.marker_color);
    setSortOrder(cat.sort_order);
    setIsActive(cat.is_active);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const endpoint = editingId
        ? `/api/admin/categories/${editingId}`
        : "/api/admin/categories";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          slug: slug.trim() || slugifyName(name),
          icon_name: iconName,
          marker_color: markerColor,
          sort_order: Number(sortOrder),
          is_active: isActive,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast({
          title: "Gagal menyimpan kategori",
          description: json?.error?.message ?? "Periksa kembali isian.",
          variant: "error",
        });
        return;
      }

      showToast({
        title: editingId
          ? "Kategori berhasil diperbarui"
          : "Kategori baru berhasil ditambahkan",
        variant: "success",
      });
      setModalOpen(false);
      await loadCategories();
    } catch {
      showToast({ title: "Gangguan jaringan", variant: "error" });
    } finally {
      setSaving(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/categories/${deleteTarget.id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        showToast({
          title: "Kategori tidak dapat dihapus",
          description: json?.error?.message ?? "Silakan coba lagi.",
          variant: "error",
        });
        setDeleteTarget(null);
        return;
      }
      showToast({
        title: "Kategori dihapus",
        variant: "success",
      });
      setDeleteTarget(null);
      await loadCategories();
    } catch {
      showToast({ title: "Gangguan jaringan", variant: "error" });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <>
      <div className="space-y-4">
        <div className="glass-surface flex flex-wrap items-center justify-between gap-2 rounded-2xl p-3.5 sm:p-4">
          <p className="text-xs text-[var(--color-ink-muted)] sm:text-sm">
            Atur kategori, ikon peta, dan warna penanda untuk Direktori Usaha NU Sidoarjo.
          </p>
          <Button size="sm" onClick={openCreateModal}>
            <PlusCircle className="h-4 w-4" />
            Tambah Kategori
          </Button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-2xl" />
            ))}
          </div>
        ) : errorMessage ? (
          <ErrorState description={errorMessage} onRetry={loadCategories} />
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((cat) => (
              <Card key={cat.id} className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-xs"
                      style={{ backgroundColor: cat.marker_color }}
                    >
                      <CategoryIcon name={cat.icon_name} className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold tracking-tight text-[var(--color-ink)] sm:text-base">
                        {cat.name}
                      </h3>
                      <p className="text-[11px] text-[var(--color-ink-muted)] sm:text-xs">
                        /{cat.slug} · Urutan #{cat.sort_order}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                      cat.is_active
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-200 text-slate-600"
                    }`}
                  >
                    {cat.is_active ? "Aktif" : "Nonaktif"}
                  </span>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-slate-200/70 pt-3">
                  <span className="text-xs font-medium text-[var(--color-ink-muted)]">
                    {cat.business_count} usaha terdaftar
                  </span>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditModal(cat)}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Ubah
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setDeleteTarget(cat)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
        >
          <form
            onSubmit={handleSave}
            className="glass-panel w-full max-w-md space-y-3.5 rounded-2xl p-5 shadow-2xl"
          >
            <h3 className="text-base font-bold tracking-tight text-[var(--color-ink)] sm:text-lg">
              {editingId ? "Ubah Kategori Usaha" : "Tambah Kategori Baru"}
            </h3>

            <Input
              label="Nama Kategori *"
              value={name}
              onChange={(e) => {
                const next = e.target.value;
                setName(next);
                if (!editingId) setSlug(slugifyName(next));
              }}
              required
            />

            <Input
              label="Slug URL *"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              required
            />

            <div className="space-y-3">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-[var(--color-ink)] sm:text-sm">
                  Pilih Ikon Lucide (Otomatis Tampil di Peta &amp; Direktori)
                </label>
                <div className="grid max-h-40 grid-cols-3 gap-1.5 overflow-y-auto rounded-xl border border-slate-200/80 bg-white/60 p-2 sm:grid-cols-4">
                  {CATEGORY_ICON_OPTIONS.map((opt) => {
                    const selected = iconName === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setIconName(opt.value)}
                        className={`flex cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border px-1.5 py-2 text-center transition ${
                          selected
                            ? "border-[var(--color-primary)] bg-[var(--color-soft-tint)] text-[var(--color-primary)] shadow-xs"
                            : "border-transparent bg-white/75 text-[var(--color-ink-muted)] hover:border-slate-200 hover:bg-white"
                        }`}
                      >
                        <span
                          className="flex h-7 w-7 items-center justify-center rounded-lg text-white shadow-xs"
                          style={{
                            backgroundColor: selected ? markerColor : "#64748B",
                          }}
                        >
                          <CategoryIcon name={opt.value} className="h-4 w-4" />
                        </span>
                        <span className="line-clamp-1 text-[11px] font-semibold">
                          {opt.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/70 bg-white/70 px-3 py-2">
                <div>
                  <p className="text-xs font-semibold text-[var(--color-ink)]">
                    Warna Marker Peta
                  </p>
                  <p className="text-[11px] text-[var(--color-ink-muted)]">
                    Warna latar pin peta untuk kategori ini
                  </p>
                </div>
                <input
                  type="color"
                  value={markerColor}
                  onChange={(e) => setMarkerColor(e.target.value)}
                  className="h-9 w-16 cursor-pointer rounded-lg border border-slate-200 bg-white p-0.5"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Urutan Tampil"
                type="number"
                min={0}
                max={999}
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
              />
              <label className="flex cursor-pointer items-center gap-2 pt-6 text-xs font-semibold text-[var(--color-ink)] sm:text-sm">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-primary)]"
                />
                Tampilkan di Peta Publik
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setModalOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" size="sm" isLoading={saving}>
                Simpan Kategori
              </Button>
            </div>
          </form>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Hapus Kategori Usaha?"
        description={`Kategori "${deleteTarget?.name}" akan dihapus. Jika masih digunakan oleh data usaha, nonaktifkan kategori saja.`}
        confirmLabel="Ya, Hapus"
        isLoading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}
