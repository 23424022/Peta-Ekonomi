import Link from "next/link";
import { Layers } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

interface ModulePlaceholderProps {
  badge: string;
  title: string;
  description: string;
  targetStage: string;
  actionHref?: string;
  actionLabel?: string;
}

export function ModulePlaceholder({
  badge,
  title,
  description,
  targetStage,
  actionHref = "/peta",
  actionLabel = "Lihat Peta Publik",
}: ModulePlaceholderProps) {
  return (
    <Card className="rounded-xl sm:rounded-2xl">
      <CardContent className="space-y-3 p-3.5 sm:space-y-5 sm:p-7">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1.5 sm:space-y-2">
            <Badge tone="emerald">{badge}</Badge>
            <h2 className="text-sm font-bold tracking-tight text-[var(--color-ink)] sm:text-2xl">
              {title}
            </h2>
          </div>
          <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-soft-tint)] text-[var(--color-primary)] sm:inline-flex">
            <Layers className="h-5 w-5" aria-hidden="true" />
          </span>
        </div>

        <p className="text-xs leading-relaxed text-[var(--color-ink-muted)] sm:text-sm">
          {description}
        </p>

        <div className="rounded-xl border border-[var(--color-secondary)]/20 bg-[var(--color-soft-tint)]/75 p-3 text-[11px] leading-relaxed text-[var(--color-ink-muted)] sm:p-4 sm:text-sm">
          <strong className="text-[var(--color-primary)]">
            Siap untuk {targetStage}:
          </strong>{" "}
          Navigasi sidebar, dock mobile, dan komponen antarmuka sudah aktif.
          Integrasi data langsung dengan Supabase akan dihubungkan pada tahap
          tersebut.
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <Link
            href={actionHref}
            className="inline-flex h-9 items-center justify-center rounded-xl bg-[var(--color-primary)] px-4 text-xs font-semibold text-white transition-colors hover:bg-[var(--color-primary-hover)] sm:min-h-11 sm:px-5 sm:text-sm"
          >
            {actionLabel}
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
