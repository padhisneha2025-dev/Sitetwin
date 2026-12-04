import { useEffect, useState } from "react";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { workspaceApi, type ProjectOut, type ProjectSummaryOut } from "../api/client";
import GlassPanel from "../components/GlassPanel";
import KpiCard from "../components/KpiCard";
import { ProvenanceBadge } from "../components/ProvenanceBadge";
import type { NavKey } from "../components/nav";
import { formatFindingClaim } from "../utils/format";
import { validateSafeLabel } from "../utils/validation";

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
  const [summaryState, setSummaryState] = useState<{ pid: string; data: ProjectSummaryOut } | null>(() => {
    if (!project) return null;
    const cached = workspaceApi.getCachedSummary?.(project.id);
    return cached ? { pid: project.id, data: cached } : null;
  });
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<"overview" | "activity" | "analytics">("overview");
  const [firstProjName, setFirstProjName] = useState("");
  const [firstProjLoc, setFirstProjLoc] = useState("");
  const [createErr, setCreateErr] = useState<string | null>(null);

  useEffect(() => {
    if (!project) return;
    let active = true;
    workspaceApi
      .summary(project.id)
      .then((res) => {
        if (!active) return;
        setError(null);
        setSummaryState({ pid: project.id, data: res });
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load summary");
      });
    return () => {
      active = false;
    };
  }, [project]);

  const summary = project && summaryState?.pid === project.id ? summaryState.data : null;
  const loading = Boolean(project && summary === null && !error);

  if (!project) {
    return (
      <GlassPanel title="Welcome to SiteTwin Control Room" subtitle="Start by creating your first project workspace">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const nErr = validateSafeLabel(firstProjName, "Project name");
            if (nErr) {
              setCreateErr(nErr);
              return;
            }
            const lErr = validateSafeLabel(firstProjLoc, "Site location");
            if (lErr) {
              setCreateErr(lErr);
              return;
            }
            setCreateErr(null);
            await onCreateProjectPrompt(firstProjName.trim(), firstProjLoc.trim());
          }}
          className="mt-2 space-y-2"
        >
          <div className="flex flex-wrap gap-3 items-end">
            <input
              value={firstProjName}
              onChange={(e) => {
                setFirstProjName(e.target.value);
                setCreateErr(null);
              }}
              placeholder="Project Name"
              spellCheck={false}
              className="rounded-lg border border-[var(--st-glass-border)] px-3 py-2 min-h-[44px] text-sm"
              style={{ backgroundColor: "var(--st-bg-elevated)" }}
            />
            <input
              value={firstProjLoc}
              onChange={(e) => {
                setFirstProjLoc(e.target.value);
                setCreateErr(null);
              }}
              placeholder="City (e.g. Pune)"
              spellCheck={false}
              autoCorrect="off"
              className="rounded-lg border border-[var(--st-glass-border)] px-3 py-2 min-h-[44px] text-sm"
              style={{ backgroundColor: "var(--st-bg-elevated)" }}
            />
            <button
              type="submit"
              className="rounded-lg px-4 py-2 min-h-[44px] text-sm font-semibold"
              style={{ backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }}
            >
              Create First Project
            </button>
          </div>
          {createErr && (
            <p role="alert" className="text-xs" style={{ color: "var(--st-danger)" }}>
              {createErr}
            </p>
          )}
        </form>
      </GlassPanel>
    );
  }

  const provCounts = ["CALCULATED", "OBSERVED", "EXTERNAL", "AI_PREDICTED", "UNCERTAIN"].map((prov) => ({
    name: prov,
    count: summary?.recent_findings.filter((f) => f.provenance === prov).length ?? 0,
  }));

  const riskItems = summary?.recent_findings.filter((f) => f.provenance === "UNCERTAIN" || f.warnings.length > 0).slice(0, 4) ?? [];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{project.name}</h1>
          <p className="text-xs" style={{ color: "var(--st-text-muted)" }}>
            {project.location} · Stage: {project.stage} · Live project metrics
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
              emptyHint="Run Planner, Weather, or Safety Check to populate."
              status={summary.findings_count > 0 ? "ok" : "neutral"}
            />
            <KpiCard
              label="Schedule Progress"
              value={summary.avg_task_progress}
              unit="%"
              emptyHint="Add tasks in Schedule (Gantt) to track progress."
              status={summary.avg_task_progress !== null ? "ok" : "neutral"}
            />
            <KpiCard
              label="Schedule Conflicts"
              value={summary.task_count > 0 ? summary.conflict_count : null}
              emptyHint="No schedule tasks added yet."
              status={summary.conflict_count > 0 ? "danger" : "ok"}
            />
            <KpiCard
              label="Flagged Uncertain"
              value={summary.findings_count > 0 ? summary.uncertain_count : null}
              emptyHint="No checks completed yet."
              status={summary.uncertain_count > 0 ? "warn" : "neutral"}
            />
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <GlassPanel title="Latest Estimates & Weather Advisory" subtitle="Most recent recorded planner & site weather outcomes">
              <div className="space-y-3 text-xs">
                <div className="rounded-lg border border-[var(--st-glass-border)] p-3">
                  <span className="font-semibold" style={{ color: "var(--st-accent)" }}>Construction Planner:</span>{" "}
                  {summary.latest_plan_claim ? formatFindingClaim(summary.latest_plan_claim) : (
                    <button type="button" onClick={() => onNavigate("planner")} className="underline" style={{ color: "var(--st-brass)" }}>
                      No plan yet — open Construction Planner
                    </button>
                  )}
                </div>
                <div className="rounded-lg border border-[var(--st-glass-border)] p-3">
                  <span className="font-semibold" style={{ color: "var(--st-brass)" }}>Weather Advisory:</span>{" "}
                  {summary.latest_weather_claim ? formatFindingClaim(summary.latest_weather_claim) : (
                    <button type="button" onClick={() => onNavigate("weather")} className="underline" style={{ color: "var(--st-brass)" }}>
                      No weather check yet — open Weather Advisory
                    </button>
                  )}
                </div>
              </div>
            </GlassPanel>

            <GlassPanel title="Risk Summary" subtitle="Items requiring review from Risk Register">
              {riskItems.length === 0 ? (
                <p className="text-xs italic" style={{ color: "var(--st-text-muted)" }}>
                  {summary.findings_count === 0
                    ? "Run project checks to surface risks and unverified items here."
                    : "No flagged risks or uncertain items in recent checks."}
                </p>
              ) : (
                <div className="space-y-2">
                  <ul className="space-y-2 text-xs">
                    {riskItems.map((r) => (
                      <li key={r.id} className="rounded-lg border border-[var(--st-glass-border)] p-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="uppercase font-semibold mr-2" style={{ color: "var(--st-brass)" }}>
                            {r.module}
                          </span>
                          <span className="truncate">{formatFindingClaim(r.claim)}</span>
                        </div>
                        <ProvenanceBadge provenance={r.provenance} />
                      </li>
                    ))}
                  </ul>
                  <button type="button" onClick={() => onNavigate("risk")} className="text-xs underline" style={{ color: "var(--st-accent)" }}>
                    View full Risk Register
                  </button>
                </div>
              )}
            </GlassPanel>
          </div>

          <div className="grid lg:grid-cols-2 gap-4">
            <GlassPanel title="Recent Activity" subtitle="Latest site checks and updates">
              {summary.recent_findings.length === 0 ? (
                <p className="text-xs italic" style={{ color: "var(--st-text-muted)" }}>
                  No recent project activity yet.
                </p>
              ) : (
                <ul className="space-y-2 text-xs max-h-52 overflow-y-auto">
                  {summary.recent_findings.slice(0, 5).map((f) => (
                    <li key={f.id} className="rounded-lg border border-[var(--st-glass-border)] p-2.5 flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <span className="uppercase font-semibold mr-2" style={{ color: "var(--st-brass)" }}>
                          {f.module}
                        </span>
                        <span className="break-words">{formatFindingClaim(f.claim)}</span>
                      </div>
                      <ProvenanceBadge provenance={f.provenance} />
                    </li>
                  ))}
                </ul>
              )}
            </GlassPanel>

            <GlassPanel title="Evidence Breakdown" subtitle="Record count by verification category">
              {summary.findings_count === 0 ? (
                <p className="text-xs italic" style={{ color: "var(--st-text-muted)" }}>
                  Run any project tool to populate this breakdown.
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
        <GlassPanel title="Recent Project Activity" subtitle="Ordered newest first">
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
                    <span>{formatFindingClaim(f.claim)}</span>
                  </div>
                  <ProvenanceBadge provenance={f.provenance} />
                </li>
              ))}
            </ul>
          )}
        </GlassPanel>
      )}

      {!loading && summary && tab === "analytics" && (
        <GlassPanel title="Project Audit Analytics" subtitle="Live breakdown across checks and schedule">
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
