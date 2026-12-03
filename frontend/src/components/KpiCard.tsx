import GlassPanel from "./GlassPanel";

export type KpiStatus = "ok" | "warn" | "danger" | "neutral";

export interface KpiCardProps {
  label: string;
  value: string | number | null;
  emptyHint: string;
  status?: KpiStatus;
  unit?: string;
}

const STATUS_COLOR: Record<KpiStatus, string> = {
  ok: "var(--st-ok)",
  warn: "var(--st-warn)",
  danger: "var(--st-danger)",
  neutral: "var(--st-text)",
};

export function KpiCard({ label, value, emptyHint, status = "neutral", unit }: KpiCardProps) {
  const accentColor = STATUS_COLOR[status];

  return (
    <GlassPanel interactive>
      <div className="flex flex-col justify-between gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium uppercase tracking-wider" style={{ color: "var(--st-text-muted)" }}>
            {label}
          </span>
          {value !== null && status !== "neutral" && (
            <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: accentColor }} />
          )}
        </div>

        {value === null ? (
          <p className="mt-1 text-sm italic" style={{ color: "var(--st-text-muted)" }}>
            {emptyHint}
          </p>
        ) : (
          <div className="mt-1 flex items-baseline gap-1.5">
            <span className="text-2xl font-semibold tracking-tight tabular-nums" style={{ color: accentColor }}>
              {value}
            </span>
            {unit && (
              <span className="text-xs font-medium" style={{ color: "var(--st-text-muted)" }}>
                {unit}
              </span>
            )}
          </div>
        )}
      </div>
    </GlassPanel>
  );
}

export default KpiCard;
