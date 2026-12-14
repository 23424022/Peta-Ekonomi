import * as React from "react";
import {
  BUSINESS_SCALE_LABELS,
  INSTITUTIONAL_AFFILIATION_LABELS,
} from "@/lib/data/lpnu-taxonomy";
import {
  BUSINESS_STATUS_LABELS,
  NU_AFFILIATION_LABELS,
  cn,
} from "@/lib/utils";
import type {
  BusinessScale,
  BusinessStatus,
  InstitutionalAffiliation,
  NuAffiliation,
} from "@/types/database";

type BadgeTone =
  | "neutral"
  | "emerald"
  | "pending"
  | "approved"
  | "revision"
  | "rejected"
  | "inactive";

const toneClasses: Record<BadgeTone, string> = {
  neutral: "bg-white/58 text-slate-700 border-white/80",
  emerald:
    "bg-[var(--color-soft-tint)]/72 text-[var(--color-primary)] border-white/85",
  pending:
    "bg-[var(--status-pending-bg)] text-[var(--status-pending-fg)] border-[var(--status-pending-border)]",
  approved:
    "bg-[var(--status-approved-bg)] text-[var(--status-approved-fg)] border-[var(--status-approved-border)]",
  revision:
    "bg-[var(--status-revision-bg)] text-[var(--status-revision-fg)] border-[var(--status-revision-border)]",
  rejected:
    "bg-[var(--status-rejected-bg)] text-[var(--status-rejected-fg)] border-[var(--status-rejected-border)]",
  inactive:
    "bg-[var(--status-inactive-bg)] text-[var(--status-inactive-fg)] border-[var(--status-inactive-border)]",
};

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
}

export function Badge({
  tone = "neutral",
  className,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold leading-none backdrop-blur-md shadow-[inset_0_1px_0_rgba(255,255,255,0.85)] sm:gap-1.5 sm:px-2.5 sm:py-1 sm:text-xs",
        toneClasses[tone],
        className
      )}
      {...props}
    />
  );
}

const statusToneMap: Record<BusinessStatus, BadgeTone> = {
  DRAFT: "neutral",
  PENDING: "pending",
  APPROVED: "approved",
  REVISION: "revision",
  REJECTED: "rejected",
  INACTIVE: "inactive",
};

export function BusinessStatusBadge({
  status,
  className,
}: {
  status: BusinessStatus;
  className?: string;
}) {
  return (
    <Badge tone={statusToneMap[status]} className={className}>
      {BUSINESS_STATUS_LABELS[status]}
    </Badge>
  );
}

export function NuAffiliationBadge({
  affiliation,
  className,
}: {
  affiliation: NuAffiliation;
  className?: string;
}) {
  const tone: BadgeTone =
    affiliation === "WARGA_NU"
      ? "emerald"
      : affiliation === "SIMPATISAN_NU"
      ? "approved"
      : "neutral";

  return (
    <Badge tone={tone} className={className}>
      {NU_AFFILIATION_LABELS[affiliation]}
    </Badge>
  );
}

export function BusinessScaleBadge({
  scale,
  className,
}: {
  scale: BusinessScale;
  className?: string;
}) {
  return (
    <Badge tone="neutral" className={className}>
      {BUSINESS_SCALE_LABELS[scale] ?? scale}
    </Badge>
  );
}

export function InstitutionalAffiliationBadge({
  affiliation,
  className,
}: {
  affiliation: InstitutionalAffiliation;
  className?: string;
}) {
  const tone: BadgeTone =
    affiliation === "MITRA_NON_NU" ? "neutral" : "emerald";
  return (
    <Badge tone={tone} className={className}>
      {INSTITUTIONAL_AFFILIATION_LABELS[affiliation] ?? affiliation}
    </Badge>
  );
}
