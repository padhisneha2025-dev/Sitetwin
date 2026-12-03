import type { Finding } from "../api/client";
import { ProvenanceBadge } from "./ProvenanceBadge";

export function FindingPanel({ finding }: { finding: Finding }) {
  return (
    <div className="mt-4 rounded-xl border border-[var(--st-glass-border)] p-4 space-y-2 text-xs" style={{ backgroundColor: "var(--st-bg-elevated)" }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ProvenanceBadge provenance={finding.provenance} />
        <span className="tabular-nums" style={{ color: "var(--st-text-muted)" }}>
          ID: {finding.id.slice(0, 8)}
        </span>
      </div>
      <p style={{ color: "var(--st-text)" }}>{finding.claim}</p>
      {finding.warnings.map((w, idx) => (
        <p key={`${w.code}-${idx}`} className="rounded border px-2.5 py-1.5" style={{ borderColor: "var(--st-warn)", color: "var(--st-warn)" }}>
          [{w.code}] {w.message}
        </p>
      ))}
      <details>
        <summary className="cursor-pointer font-medium" style={{ color: "var(--st-brass)" }}>
          Evidence ({finding.evidence.length}) &amp; Assumptions ({finding.assumptions_used.length})
        </summary>
        <pre className="mt-2 overflow-x-auto rounded p-2 text-[11px] tabular-nums" style={{ backgroundColor: "var(--st-bg)", color: "var(--st-text-muted)" }}>
          {JSON.stringify({ evidence: finding.evidence, assumptions: finding.assumptions_used }, null, 2)}
        </pre>
      </details>
    </div>
  );
}
