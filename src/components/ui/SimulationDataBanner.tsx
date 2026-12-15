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
      className="rounded-2xl border border-amber-300/70 bg-amber-50 px-4 py-3 text-amber-950 shadow-[0_1px_2px_rgba(120,53,15,0.06)]"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle
          className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
          aria-hidden="true"
        />
        <div className="space-y-1 text-xs leading-relaxed sm:text-sm">
          <p className="font-extrabold tracking-tight text-amber-900">
            PERHATIAN: DATA SIMULASI / UJI COBA
            {typeof simulationCount === "number" && simulationCount > 0
              ? ` (${simulationCount} entri uji coba)`
              : ""}
          </p>
          {!compact && (
            <p className="text-amber-900/90">
              Informasi usaha yang ditampilkan merupakan data contoh untuk
              pengujian sistem dan bukan statistik resmi perekonomian NU
              Sidoarjo.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
