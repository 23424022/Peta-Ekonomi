"use client";

import * as React from "react";
import Link from "next/link";
import {
  Building2,
  Handshake,
  MessageSquare,
  Network,
  Search,
} from "lucide-react";
import {
  Badge,
} from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { BusinessCard } from "@/components/business/BusinessCard";
import { Input, Select } from "@/components/ui/input";
import { EmptyState } from "@/components/ui/states";
import { SimulationDataBanner } from "@/components/ui/SimulationDataBanner";
import {
  INSTITUTIONAL_AFFILIATION_OPTIONS,
  PARTNERSHIP_NEED_LABELS,
  PARTNERSHIP_NEED_OPTIONS,
} from "@/lib/data/lpnu-taxonomy";
import type {
  District,
  InstitutionalAffiliation,
  PartnershipNeed,
  PublicBusinessMapItem,
} from "@/types/database";

const INSTITUTIONAL_ENTITY_SET = new Set<InstitutionalAffiliation>([
  "PESANTREN",
  "LEMBAGA_NU",
  "KOPERASI_BMT",
  "BADAN_OTONOM",
  "PENGURUS_NU",
]);

export function NetworkDirectoryClient({
  initialBusinesses,
  districts,
  isPrototypeMode,
  hasSimulationData,
  simulationCount,
}: {
  initialBusinesses: PublicBusinessMapItem[];
  districts: District[];
  isPrototypeMode: boolean;
  hasSimulationData: boolean;
  simulationCount: number;
}) {
  const [activeTab, setActiveTab] = React.useState<"jaringan" | "kemitraan">(
    "jaringan"
  );
  const [searchQuery, setSearchQuery] = React.useState("");
  const [districtId, setDistrictId] = React.useState("");
  const [affiliationFilter, setAffiliationFilter] = React.useState("");
  const [needFilter, setNeedFilter] = React.useState("");
  const [onlyInstitutional, setOnlyInstitutional] = React.useState(false);

  const filteredBusinesses = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return initialBusinesses.filter((biz) => {
      const matchQuery =
        !q ||
        biz.name.toLowerCase().includes(q) ||
        biz.short_description.toLowerCase().includes(q) ||
        (biz.institution_name?.toLowerCase().includes(q) ?? false) ||
        (biz.partnership_note?.toLowerCase().includes(q) ?? false);

      const matchDistrict = !districtId || biz.district.id === districtId;
      const matchAff =
        !affiliationFilter ||
        biz.institutional_affiliation === affiliationFilter;

      const matchInstOnly =
        !onlyInstitutional ||
        (biz.institutional_affiliation
          ? INSTITUTIONAL_ENTITY_SET.has(biz.institutional_affiliation)
          : false) ||
        biz.category.slug === "lembaga-koperasi-nu" ||
        biz.category.slug === "pendidikan-pelatihan" ||
        biz.category.slug === "kesehatan-herbal";

      if (activeTab === "kemitraan") {
        const hasNeeds =
          Array.isArray(biz.partnership_needs) &&
          biz.partnership_needs.length > 0;
        const matchNeed =
          !needFilter ||
          (biz.partnership_needs?.includes(needFilter as PartnershipNeed) ??
            false);
        return matchQuery && matchDistrict && (hasNeeds || Boolean(biz.partnership_note)) && matchNeed;
      }

      return matchQuery && matchDistrict && matchAff && matchInstOnly;
    });
  }, [
    initialBusinesses,
    activeTab,
    searchQuery,
    districtId,
    affiliationFilter,
    needFilter,
    onlyInstitutional,
  ]);

  return (
    <div className="space-y-6">
      {(isPrototypeMode || hasSimulationData) && (
        <SimulationDataBanner
          simulationCount={simulationCount > 0 ? simulationCount : undefined}
        />
      )}

      <section className="glass-surface rounded-3xl p-5 sm:p-8">
        <div className="space-y-2.5">
          <Badge tone="emerald">
            <Network className="h-3.5 w-3.5" aria-hidden="true" />
            Ekosistem Ekonomi Nahdliyin Sidoarjo
          </Badge>
          <h1 className="font-display text-2xl font-bold tracking-[-0.02em] text-[var(--color-ink)] sm:text-3xl">
            Direktori Jaringan Ekonomi NU &amp; Peluang Kemitraan
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-[var(--color-ink-muted)]">
            Menghubungkan badan usaha pesantren, lembaga NU, koperasi/BMT, badan
            otonom, serta pelaku usaha warga NU terverifikasi agar dapat saling
            memasok bahan baku, distribusi, pembiayaan, dan kolaborasi usaha.
          </p>
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveTab("jaringan")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition sm:text-sm ${
              activeTab === "jaringan"
                ? "bg-[var(--color-primary)] text-white shadow-sm"
                : "border border-slate-200 bg-white/80 text-[var(--color-ink-muted)] hover:bg-white"
            }`}
          >
            <Building2 className="h-4 w-4" aria-hidden="true" />
            Jaringan Ekonomi Kelembagaan NU
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("kemitraan")}
            className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition sm:text-sm ${
              activeTab === "kemitraan"
                ? "bg-[var(--color-primary)] text-white shadow-sm"
                : "border border-slate-200 bg-white/80 text-[var(--color-ink-muted)] hover:bg-white"
            }`}
          >
            <Handshake className="h-4 w-4" aria-hidden="true" />
            Kebutuhan &amp; Peluang Kemitraan
          </button>
        </div>
      </section>

      <Card className="p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--color-ink-muted)]"
              aria-hidden="true"
            />
            <Input
              placeholder="Cari nama usaha, pesantren, koperasi, kebutuhan..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select
            aria-label="Filter kecamatan"
            value={districtId}
            onChange={(e) => setDistrictId(e.target.value)}
          >
            <option value="">Semua Kecamatan (18 Kecamatan)</option>
            {districts.map((d) => (
              <option key={d.id} value={d.id}>
                Kec. {d.name}
              </option>
            ))}
          </Select>

          {activeTab === "jaringan" ? (
            <Select
              aria-label="Filter jenis afiliasi kelembagaan"
              value={affiliationFilter}
              onChange={(e) => setAffiliationFilter(e.target.value)}
            >
              <option value="">Semua Jenis Entitas &amp; Warga NU</option>
              {INSTITUTIONAL_AFFILIATION_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          ) : (
            <Select
              aria-label="Filter jenis kebutuhan kemitraan"
              value={needFilter}
              onChange={(e) => setNeedFilter(e.target.value)}
            >
              <option value="">Semua Kebutuhan Kemitraan</option>
              {PARTNERSHIP_NEED_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </Select>
          )}
        </div>

        {activeTab === "jaringan" && (
          <label className="mt-3 inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[var(--color-ink)]">
            <input
              type="checkbox"
              checked={onlyInstitutional}
              onChange={(e) => setOnlyInstitutional(e.target.checked)}
              className="h-4 w-4 accent-[#1f6e55]"
            />
            Fokuskan pada Badan Usaha Pesantren, Lembaga NU, Banom, Pengurus &amp; Koperasi/BMT
          </label>
        )}
      </Card>

      {filteredBusinesses.length === 0 ? (
        <EmptyState
          title={
            activeTab === "kemitraan"
              ? "Belum ada entri kebutuhan kemitraan pada filter ini"
              : "Tidak ada entitas jaringan NU yang cocok"
          }
          description={
            activeTab === "kemitraan"
              ? "Pelaku usaha dapat mencentang kebutuhan bahan baku, pemasok, distributor, pelatihan, atau calon mitra melalui menu Edit Usaha di Dashboard Pemilik."
              : "Coba ubah kata kunci pencarian atau reset filter wilayah dan afiliasi."
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredBusinesses.map((biz) => {
            const isDbUuid =
              /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
                biz.id
              );

            return (
              <BusinessCard
                key={biz.id}
                business={biz}
                showPhoto={false}
                footerExtra={
                  (isDbUuid ||
                    (Array.isArray(biz.partnership_needs) &&
                      biz.partnership_needs.length > 0)) && (
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 flex-wrap gap-1">
                        {(biz.partnership_needs ?? []).slice(0, 2).map((need) => (
                          <Badge key={need} tone="emerald" className="rounded-lg">
                            {PARTNERSHIP_NEED_LABELS[need] ?? need}
                          </Badge>
                        ))}
                      </div>
                      {isDbUuid && (
                        <Link
                          href={`/dashboard/pesan?business=${encodeURIComponent(biz.id)}`}
                          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-emerald-700 px-3 text-xs font-semibold text-white hover:bg-emerald-800"
                        >
                          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                          Hubungi
                        </Link>
                      )}
                    </div>
                  )
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
}
