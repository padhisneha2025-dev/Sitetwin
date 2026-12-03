import { useEffect, useState } from "react";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { workspaceApi, type ProjectOut, type ProjectSummaryOut } from "../api/client";
import GlassPanel from "../components/GlassPanel";
import KpiCard from "../components/KpiCard";
import { ProvenanceBadge } from "../components/ProvenanceBadge";
import type { NavKey } from "../components/AppShell";

const PROV_COLORS: Record<string, string> = {
  OBSERVED: "#10b981",
  CALCULATED: "#f59e0b",
  EXTERNAL: "#c9a66b",
  AI_PREDICTED: "#d97706",
  UNCERTAIN: "#8c857b",
};

export function DashboardPage({
  project,
  onNavigate,
  onCreateProjectPrompt,
}: {
  project: ProjectOut | null;
  onNavigate: (nav: NavKey) => void;
  onCreateProjectPrompt: (name: string, location: string) => Promise<void>;
}) {
  const [summary, setSummary] = useState<ProjectSummaryOut | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"overview" | "activity" | "analytics">("overview");
  const [firstProjName, setFirstProjName] = useState("");
  const [firstProjLoc, setFirstProjLoc] = useState("");

  useEffect(() => {
    if (!project) {
      setSummary(null);
      return;
    }
    let active = true;
    setLoading(true);
    setError(null);
    workspaceApi
      .summary(project.id)
      .then((res) => active && setSummary(res))
      .catch((err) => active && setError(err instanceof Error ? err.message : "Failed to load summary"))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [project]);

  if (!project) {
    return (
      <GlassPanel title="Welcome to SiteTwin Control Room" subtitle="Start by creating your first isolated project">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!firstProjName.trim() || !firstProjLoc.trim()) return;
            await onCreateProjectPrompt(firstProjName.trim(), firstProjLoc.trim());
          }}
          className="mt-2 flex flex-wrap gap-3 items-end"
        >
          <input
            value={firstProjName}
            onChange={(e) => setFirstProjName(e.target.value)}
            placeholder="Project Name"
            className="rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-sm"
            style={{ backgroundColor: "var(--st-bg-elevated)" }}
          />
          <input
            value={firstProjLoc}
            onChange={(e) => setFirstProjLoc(e.target.value)}
            placeholder="City (e.g. Pune)"
            className="rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-sm"
            style={{ backgroundColor: "var(--st-bg-elevated)" }}
          />
          <button
            type="submit"
            className="rounded-lg px-4 py-2 text-sm font-semibold"
            style={{ backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }}
          >
            Create First Project
          </button>
        </form>
      </GlassPanel>
    );
  }

  const provCounts = ["CALCULATED", "OBSERVED", "EXTERNAL", "AI_PREDICTED", "UNCERTAIN"].map((prov) => ({
    name: prov,
    count: summary?.recent_findings.filter((f) => f.provenance === prov).length ?? 0,
  }));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{project.name}</h1>
          <p className="text-xs" style={{ color: "var(--st-text-muted)" }}>
            {project.location} · Stage: {project.stage} · Real stored metrics only
          </p>
        </div>
        <div className="flex gap-1.5 rounded-lg border border-[var(--st-glass-border)] p-1" style={{ backgroundColor: "var(--st-bg-elevated)" }}>
          {(["overview", "activity", "analytics"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className="rounded-md px-3 py-1 text-xs font-medium capitalize"
              style={tab === t ? { backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" } : { color: "var(--st-text-muted)" }}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p role="alert" className="st-glass p-3 text-xs" style={{ color: "var(--st-danger)" }}>
          {error}
        </p>
      )}

      {loading && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="st-glass h-24 animate-pulse" />
          ))}
        </div>
      )}

      {!loading && summary && tab === "overview" && (
        <>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <KpiCard
              label="Evidence Findings"
              value={summary.findings_count > 0 ? summary.findings_count : null}
              emptyHint="No findings yet. Run Planner, Weather, or Safety."
              status={summary.findings_count > 0 ? "ok" : "neutral"}
            />
            <KpiCard
              label="Schedule Progress"
              value={summary.avg_task_progress}
              unit="%"
              emptyHint="No tasks yet. Add tasks in Gantt Schedule."
              status={summary.avg_task_progress !== null ? "ok" : "neutral"}
            />
            <KpiCard
              label="Schedule Conflicts"
              value={summary.task_count > 0 ? summary.conflict_count : null}
              emptyHint="No schedule tasks checked yet."
              status={summary.conflict_count > 0 ? "danger" : "ok"}
            />
            <KpiCard
              label="Flagged Uncertain"
              value={summary.findings_count > 0 ? summary.uncertain_count : null}
              emptyHint="No findings evaluated yet."
              status={summary.uncertain_count > 0 ? "warn" : "neutral"}
            />
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <GlassPanel title="Latest Plan & Weather" subtitle="Pulled from stored project Findings">
              <div className="space-y-3 text-xs">
                <div className="rounded-lg border border-[var(--st-glass-border)] p-3">
                  <span className="font-semibold" style={{ color: "var(--st-accent)" }}>Construction Plan:</span>{" "}
                  {summary.latest_plan_claim ?? (
                    <button type="button" onClick={() => onNavigate("planner")} className="underline" style={{ color: "var(--st-brass)" }}>
                      No plan yet — open Planner
                    </button>
                  )}
                </div>
                <div className="rounded-lg border border-[var(--st-glass-border)] p-3">
                  <span className="font-semibold" style={{ color: "var(--st-brass)" }}>Weather Gate:</span>{" "}
                  {summary.latest_weather_claim ?? (
                    <button type="button" onClick={() => onNavigate("weather")} className="underline" style={{ color: "var(--st-brass)" }}>
                      No weather check yet — open Weather
                    </button>
                  )}
                </div>
              </div>
            </GlassPanel>

            <GlassPanel title="Provenance Distribution" subtitle="Stored findings by epistemic tag">
              {summary.findings_count === 0 ? (
                <p className="text-xs italic" style={{ color: "var(--st-text-muted)" }}>
                  Run any module on this project to populate provenance counts.
                </p>
              ) : (
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={provCounts}>
                      <XAxis dataKey="name" tick={{ fontSize: 10, fill: "#b0a89c" }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: "#b0a89c" }} />
                      <Tooltip />
                      <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                        {provCounts.map((entry) => (
                          <Cell key={entry.name} fill={PROV_COLORS[entry.name]} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </GlassPanel>
          </div>
        </>
      )}

      {!loading && summary && tab === "activity" && (
        <GlassPanel title="Recent Project Findings" subtitle="Ordered newest first">
          {summary.recent_findings.length === 0 ? (
            <p className="text-xs italic" style={{ color: "var(--st-text-muted)" }}>
              No activity recorded for this project yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {summary.recent_findings.map((f) => (
                <li key={f.id} className="rounded-lg border border-[var(--st-glass-border)] p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <span className="uppercase font-semibold mr-2" style={{ color: "var(--st-brass)" }}>
                      {f.module}
                    </span>
                    <span>{f.claim}</span>
                  </div>
                  <ProvenanceBadge provenance={f.provenance} />
                </li>
              ))}
            </ul>
          )}
        </GlassPanel>
      )}

      {!loading && summary && tab === "analytics" && (
        <GlassPanel title="Project Audit Analytics" subtitle="Deterministic breakdown from Evidence Ledger">
          <p className="text-xs" style={{ color: "var(--st-text-muted)" }}>
            Total stored findings: <strong className="tabular-nums">{summary.findings_count}</strong> · Uncertain findings:{" "}
            <strong className="tabular-nums">{summary.uncertain_count}</strong> · Scheduled tasks:{" "}
            <strong className="tabular-nums">{summary.task_count}</strong>
          </p>
        </GlassPanel>
      )}
    </div>
  );
}
