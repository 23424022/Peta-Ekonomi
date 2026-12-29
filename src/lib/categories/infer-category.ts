/**
 * Utilitas murni (tanpa dependensi eksternal) untuk menebak kategori usaha
 * otomatis berdasarkan nama usaha across seluruh 16 kategori aktif.
 *
 * Dipakai bersama oleh:
 * - Sinkronisasi satu arah SITASNUDA (`src/lib/sync/sitasnuda.ts`)
 * - Form pendaftaran usaha baru (`src/components/owner/BusinessForm.tsx`)
 */

export interface CategoryLookupItem {
  id: string;
  name: string;
  slug: string;
}

const ORDERED_CATEGORY_RULES: ReadonlyArray<{
  slug: string;
  test: (normalized: string) => boolean;
}> = [
  {
    // Prioritas tertinggi agar "Koperasi Madrasah" tidak lari ke Pendidikan
    // dan "Toko Lazisnu" tetap bisa masuk ke Toko Kelontong.
    slug: "lembaga-koperasi-nu",
    test: (s) =>
      /\b(koperasi|kopontren|bmt\w*|kspps|dana bergulir|rombong umkm|bank sampah|lpnu)\b/.test(
        s
      ) || /^(?!.*\btoko\b).*\blazisnu\b/.test(s),
  },
  {
    slug: "katering-acara",
    test: (s) =>
      /\b(catering|katering|terop|tenda|dekorasi|sound system|wedding|prasmanan|gedung serba guna|gedung pertemuan|aula|kampung ramadhan|eo|sewa kursi|sewa panggung)\b/.test(
        s
      ),
  },
  {
    slug: "kuliner-minuman",
    test: (s) =>
      /\b(angkringan|nasi goreng|kantin|kopi|cafe|kafe|warkop|warung makan|warung kopi|warung|es coklat|es teh|minuman|mineral water|air mineral|air minum|depo air|galon|cookies|pentol|dapoer|dapur|bakery|roti|kue|snack|kuliner|bakso|mie|soto|sate|ayam geprek|ayam|bebek|pecel|rawon|martabak|geprek|seblak|jus|boba|fried chicken|resto|rumah makan|depot|kedai|camilan|jajanan|makanan|olahan pangan)\b/.test(
        s
      ),
  },
  {
    slug: "busana-konveksi",
    test: (s) =>
      /\b(sandang|busana|baju|pakaian|fashion|boutique|butik|hijab|jilbab|kerudung|gamis|sarung|peci|kopiah|songkok|koko|batik|konveksi|penjahit|tailor|bordir|tekstil|kain|garmen|distro)\b/.test(
        s
      ),
  },
  {
    slug: "percetakan-kreatif",
    test: (s) =>
      /\b(sablon|percetakan|cetak|printing|print|fotokopi|fotocopy|atk|desain|grafis|stiker|banner|spanduk|undangan|tropy|trophy|piala|plakat|souvenir|suvenir|ekonomi kreatif|kreatif|craft|kerajinan|handicraft|fotografi|foto studio|video|digital agency|advertising|reklame|merchandise)\b/.test(
        s
      ),
  },
  {
    slug: "kesehatan-herbal",
    test: (s) =>
      /\b(kesehatan|klinik|apotek|apotik|herbal|rumah sakit|rsu|rsi|jamu|madu|bekam|pijat|terapi|thibbun|farmasi|obat|dokter|bidan|khitan|sunat|optik|kacamata)\b/.test(
        s
      ),
  },
  {
    slug: "perikanan-kelautan",
    test: (s) =>
      /\b(tambak|bandeng|udang|kelautan|nelayan|ikan laut|seafood|cold storage|hasil laut|petis|kupang)\b/.test(
        s
      ),
  },
  {
    slug: "pertanian-perikanan",
    test: (s) =>
      /\b(pertanian|sawah|tani|petani|pupuk|bibit|benih|hidroponik|perkebunan|kebun|peternakan|ternak|lele|kambing|sapi|unggas|pakan|beras|gabah|agro|agribisnis|hasil bumi)\b/.test(
        s
      ),
  },
  {
    slug: "transportasi-logistik",
    test: (s) =>
      /\b(parkir\w*|penitipan (sepeda|motor|kendaraan)|ekspedisi|logistik|kurir|kargo|cargo|pengiriman|rental mobil|sewa mobil|sewa elf|sewa bus|travel|antar jemput|angkot|ojek|transport\w*)\b/.test(
        s
      ),
  },
  {
    slug: "bengkel-otomotif",
    test: (s) =>
      /\b(bengkel|otomotif|servis motor|servis mobil|cuci motor|cuci mobil|car wash|steam motor|tambal ban|oli|sparepart|onderdil|variasi motor|variasi mobil|knalpot|aki)\b/.test(
        s
      ),
  },
  {
    // Sengaja tidak memasukkan kata "perumahan" agar toko/klinik di dalam perumahan tidak salah klasifikasi.
    slug: "bangunan-properti",
    test: (s) =>
      /\b(kos-?kosan|kos kosan|kosan|kost|kos|kontrakan|properti|bangunan|material|semen|besi|mebel|furnitur|furniture|bengkel las|kanopi|renovasi|kontraktor|arsitek|kavling|ruko|sewa rumah|developer)\b/.test(
        s
      ),
  },
  {
    slug: "pariwisata-hospitality",
    test: (s) =>
      /\b(wisata|pariwisata|ziarah|umroh|umrah|haji|tour|hotel|penginapan|homestay|villa|guesthouse|guest house|resort)\b/.test(
        s
      ),
  },
  {
    slug: "pendidikan-pelatihan",
    test: (s) =>
      /\b(madrasah|madarasah|pesantren|ponpes|sekolah|universitas|kampus|stai|unusida|mts|smk|smp|sma|ma|mi|tk|paud|ra|tpq|tpa|kursus|bimbel|les|pelatihan|lpk|diklat|perpustakaan)\b/.test(
        s
      ),
  },
  {
    slug: "kelontong-sembako",
    test: (s) =>
      /\b(numart|mart|minimarket|supermarket|swalayan|swayalan|pasar|toko|store|shop|kelontong|sembako|grosir|parfum|parfume|elektronik|konter|counter|pulsa|depo)\b/.test(
        s
      ),
  },
  {
    slug: "jasa-profesional",
    test: (s) =>
      /\b(pangkas rambut|barbershop|barber|potong rambut|salon|laundry|londri|penatu|jahit|servis ac|service ac|servis elektronik|konsultan|akuntan|notaris|hukum|advokat|software|komputer|laptop|studio|jasa)\b/.test(
        s
      ),
  },
  {
    slug: "industri-manufaktur",
    test: (s) =>
      /\b(pabrik|manufaktur|industri|produksi|karya mandiri|pengolahan|batako|paving|kayu olahan|logam|plastik|kemasan|packaging)\b/.test(
        s
      ),
  },
];

/**
 * Mengembalikan `slug` kategori yang paling cocok dari nama usaha,
 * atau `null` bila nama belum cukup spesifik / terlalu pendek.
 */
export function inferCategorySlugFromName(businessName: string): string | null {
  const normalized = businessName.toLowerCase().trim();
  if (normalized.length < 2) return null;

  for (const rule of ORDERED_CATEGORY_RULES) {
    if (rule.test(normalized)) {
      return rule.slug;
    }
  }
  return null;
}

/**
 * Mencari kategori terbaik berdasarkan nama usaha terlebih dahulu,
 * lalu fallback ke teks kategori/`jenis` dari sumber eksternal (SITASNUDA),
 * dan terakhir fallback ke `lembaga-koperasi-nu` atau kategori pertama.
 */
export function findCategoryByNameAndFallback<T extends CategoryLookupItem>(
  businessName: string,
  rawCategoryOrJenis: string,
  categories: T[]
): T | null {
  if (categories.length === 0) return null;
  const bySlug = (slug: string) => categories.find((c) => c.slug === slug);

  const inferredSlug = inferCategorySlugFromName(businessName);
  if (inferredSlug) {
    const matched = bySlug(inferredSlug);
    if (matched) return matched;
  }

  const target = rawCategoryOrJenis.toLowerCase().trim();
  if (target) {
    if (target === "perdagangan") {
      const match = bySlug("kelontong-sembako");
      if (match) return match;
    }
    if (target === "jasa") {
      const match = bySlug("jasa-profesional");
      if (match) return match;
    }
    if (target === "manufaktur") {
      const match = bySlug("industri-manufaktur");
      if (match) return match;
    }

    const exact = categories.find(
      (c) => c.slug.toLowerCase() === target || c.name.toLowerCase() === target
    );
    if (exact) return exact;

    const words = target.split(/[^a-z0-9]+/).filter((w) => w.length >= 4);
    const partial = categories.find((c) => {
      const cn = `${c.name} ${c.slug}`.toLowerCase();
      return (
        cn.includes(target) ||
        target.includes(c.name.toLowerCase()) ||
        words.some((w) => cn.includes(w))
      );
    });
    if (partial) return partial;
  }

  return bySlug("lembaga-koperasi-nu") ?? categories[0];
}
