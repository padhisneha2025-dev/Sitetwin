import { Calculator, Cpu, Eye, Globe, HelpCircle } from "lucide-react";

export type ProvenanceType = "OBSERVED" | "AI_PREDICTED" | "CALCULATED" | "EXTERNAL" | "UNCERTAIN";

const BADGE_META: Record<ProvenanceType, { icon: typeof Eye; colorVar: string; label: string }> = {
  OBSERVED: { icon: Eye, colorVar: "var(--st-ok)", label: "OBSERVED" },
  CALCULATED: { icon: Calculator, colorVar: "var(--st-accent)", label: "CALCULATED" },
  EXTERNAL: { icon: Globe, colorVar: "var(--st-brass)", label: "EXTERNAL" },
  AI_PREDICTED: { icon: Cpu, colorVar: "var(--st-warn)", label: "AI_PREDICTED" },
  UNCERTAIN: { icon: HelpCircle, colorVar: "var(--st-uncertain)", label: "UNCERTAIN" },
};

export function ProvenanceBadge({ provenance }: { provenance: string }) {
  const key = (provenance in BADGE_META ? provenance : "UNCERTAIN") as ProvenanceType;
  const { icon: Icon, colorVar, label } = BADGE_META[key];

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium tracking-wide border"
      style={{
        color: colorVar,
        borderColor: colorVar,
        backgroundColor: "var(--st-bg-elevated)",
      }}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
