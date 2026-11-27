"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { MapSearchAutocomplete } from "@/components/map/MapSearchAutocomplete";
import type { District, PublicBusinessMapItem } from "@/types/database";

interface HomeHeroSearchProps {
  businesses: PublicBusinessMapItem[];
  districts: District[];
}

export function HomeHeroSearch({
  businesses,
  districts,
}: HomeHeroSearchProps) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");

  return (
    <div className="relative z-20 max-w-xl pt-1">
      <MapSearchAutocomplete
        variant="hero"
        value={query}
        onChange={setQuery}
        businesses={businesses}
        districts={districts}
        placeholder="Cari cepat: RSI Siti Hajar, UNUSIDA, BMT, Waru..."
        ariaLabel="Cari usaha atau lembaga NU Sidoarjo"
        onSelectBusiness={(biz) => {
          router.push(`/peta?fokus=${encodeURIComponent(biz.id)}`);
        }}
        onSelectDistrict={(dist) => {
          router.push(`/peta?kecamatan=${encodeURIComponent(dist.name)}`);
        }}
        onSubmitSearch={(q) => {
          if (q.trim()) {
            router.push(`/peta?q=${encodeURIComponent(q.trim())}`);
          } else {
            router.push("/peta");
          }
        }}
      />
    </div>
  );
}
