import { AlertTriangle } from "lucide-react";

export function SimulationDataBanner({
  compact = false,
  simulationCount,
}: {
  compact?: boolean;
  simulationCount?: number;
}) {
  return (
    <div
      role="status"
      className="rounded-2xl border border-amber-300/80 bg-amber-50/90 px-4 py-3 text-amber-950 shadow-2xs"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle
          className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
          aria-hidden="true"
        />
        <div className="space-y-1 text-xs leading-relaxed sm:text-[13px]">
          <p className="font-extrabold tracking-tight text-amber-900">
            PERHATIAN — DATA SIMULASI / UJI COBA
            {typeof simulationCount === "number" && simulationCount > 0
              ? ` (${simulationCount} entri uji coba)`
              : ""}
          </p>
          {!compact && (
            <p className="text-amber-900/90">
              Sebagian atau seluruh informasi usaha uji coba yang ditampilkan saat
              ini merupakan data contoh untuk pengujian sistem. Data simulasi
              dipisahkan dan tidak dicampur ke dalam statistik resmi perekonomian
              warga NU Kabupaten Sidoarjo.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
