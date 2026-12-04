import type { Finding } from "../api/client";
import { formatFindingClaim, formatNumber } from "../utils/format";
import { ProvenanceBadge } from "./ProvenanceBadge";

function formatEvidenceDetail(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) {
    return trimmed;
  }
  try {
    const parsed = JSON.parse(trimmed) as Record<string, unknown>;
    if (Array.isArray(parsed.ready_tasks) && Array.isArray(parsed.blocked_tasks)) {
      return `Ready: ${parsed.ready_tasks.length} task(s) · Blocked: ${parsed.blocked_tasks.length} task(s)`;
    }
    return Object.entries(parsed)
      .map(([k, v]) => `${k}: ${Array.isArray(v) ? v.length + " item(s)" : String(v)}`)
      .join(" · ");
  } catch {
    return trimmed;
  }
}

export function FindingPanel({ finding }: { finding: Finding }) {
  return (
    <div
      className="mt-4 rounded-xl border border-[var(--st-glass-border)] p-4 space-y-2.5 text-xs"
      style={{ backgroundColor: "var(--st-bg-elevated)" }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ProvenanceBadge provenance={finding.provenance} />
        <span className="tabular-nums" style={{ color: "var(--st-text-muted)" }}>
          ID: {finding.id.slice(0, 8)}
        </span>
      </div>
      <p style={{ color: "var(--st-text)" }}>{formatFindingClaim(finding.claim)}</p>
      {finding.warnings.map((w, idx) => (
        <p
          key={`${w.code}-${idx}`}
          className="rounded border px-2.5 py-1.5"
          style={{ borderColor: "var(--st-warn)", color: "var(--st-warn)" }}
        >
          [{w.code}] {w.message}
        </p>
      ))}
      <details>
        <summary className="cursor-pointer font-medium" style={{ color: "var(--st-brass)" }}>
          Evidence ({finding.evidence.length}) &amp; Assumptions ({finding.assumptions_used.length})
        </summary>
        <div className="mt-2.5 space-y-2.5">
          {finding.evidence.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--st-text-muted)" }}>
                Evidence
              </p>
              <ul className="space-y-1.5">
                {finding.evidence.map((ev, idx) => (
                  <li
                    key={`${ev.source_type}-${idx}`}
                    className="rounded-lg border border-[var(--st-glass-border)] p-2.5 flex flex-wrap items-start justify-between gap-2"
                    style={{ backgroundColor: "var(--st-bg)" }}
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className="rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase"
                          style={{ backgroundColor: "var(--st-bg-elevated)", color: "var(--st-accent)" }}
                        >
                          {ev.source_type}
                        </span>
                        <span className="font-medium" style={{ color: "var(--st-text)" }}>
                          {ev.reference}
                        </span>
                      </div>
                      {ev.detail && (
                        <p style={{ color: "var(--st-text-muted)" }}>{formatEvidenceDetail(ev.detail)}</p>
                      )}
                    </div>
                    {ev.timestamp && (
                      <span className="text-[10px] tabular-nums" style={{ color: "var(--st-text-muted)" }}>
                        {ev.timestamp.slice(0, 19).replace("T", " ")}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {finding.assumptions_used.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--st-text-muted)" }}>
                Assumptions
              </p>
              <ul className="grid sm:grid-cols-2 gap-1.5">
                {finding.assumptions_used.map((asmp, idx) => (
                  <li
                    key={`${asmp.id}-${idx}`}
                    className="rounded-lg border border-[var(--st-glass-border)] p-2.5 space-y-0.5"
                    style={{ backgroundColor: "var(--st-bg)" }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium" style={{ color: "var(--st-text)" }}>
                        {asmp.id}
                      </span>
                      <span className="tabular-nums font-semibold" style={{ color: "var(--st-brass)" }}>
                        {typeof asmp.value === "number" ? formatNumber(asmp.value) : asmp.value} {asmp.unit}
                      </span>
                    </div>
                    {asmp.description && (
                      <p className="text-[11px]" style={{ color: "var(--st-text)" }}>
                        {asmp.description}
                      </p>
                    )}
                    <p className="text-[11px]" style={{ color: "var(--st-text-muted)" }}>
                      {asmp.source} · v{asmp.version}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {finding.evidence.length === 0 && finding.assumptions_used.length === 0 && (
            <p className="text-[11px] italic" style={{ color: "var(--st-text-muted)" }}>
              No structured evidence or assumptions attached to this record.
            </p>
          )}
        </div>
      </details>
    </div>
  );
}
