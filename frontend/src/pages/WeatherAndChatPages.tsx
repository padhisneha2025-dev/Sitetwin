import type React from "react";
import { useEffect, useState } from "react";
import {
  toolsApi,
  workspaceApi,
  type ChatResult,
  type DailyResult,
  type MetaOptions,
  type WeatherResult,
} from "../api/client";
import { FindingPanel } from "../components/FindingPanel";
import GlassPanel from "../components/GlassPanel";
import KpiCard from "../components/KpiCard";
import { LocationSearchInput } from "../components/LocationSearchInput";
import { formatNumber } from "../utils/format";
import { validateDailyTaskGraph, validateSafeLabel } from "../utils/validation";

export function WeatherPage({ meta, projectId, defaultLocation }: { meta: MetaOptions; projectId?: string; defaultLocation: string }) {
  const [location, setLocation] = useState(defaultLocation || meta.valuation_locations[0] || "");
  const [activity, setActivity] = useState(meta.weather_activities[0] || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<WeatherResult | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      setResult(await toolsApi.weather({ location, activity }, projectId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Weather request failed");
    } finally {
      setLoading(false);
    }
  };

  const decisionColor = result?.decision === "GO" ? "var(--st-ok)" : result?.decision === "CAUTION" ? "var(--st-warn)" : "var(--st-danger)";

  return (
    <div className="space-y-4">
      <GlassPanel title="Weather Advisory" subtitle="Live site weather check and activity workability rules">
        <form onSubmit={submit} className="grid sm:grid-cols-3 gap-3 items-end">
          <LocationSearchInput value={location} onChange={setLocation} label="Site City" />
          <label className="text-xs space-y-1">
            <span style={{ color: "var(--st-text-muted)" }}>Construction Activity</span>
            <select value={activity} onChange={(e) => setActivity(e.target.value)} className="w-full rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-sm min-h-[44px]" style={{ backgroundColor: "var(--st-bg-elevated)" }}>
              {meta.weather_activities.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
          <button type="submit" disabled={loading || !location.trim()} className="rounded-lg py-2 px-4 min-h-[44px] text-sm font-semibold" style={{ backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }}>
            {loading ? "Checking Weather..." : "Evaluate Site Weather"}
          </button>
        </form>
        {error && <p role="alert" className="mt-3 text-xs" style={{ color: "var(--st-danger)" }}>{error}</p>}
      </GlassPanel>

      {result && (
        <GlassPanel title={`Decision: ${result.decision}`} subtitle={`${result.observation.resolved_location} · Observed ${result.observation.observed_at} UTC`}>
          <div className="rounded-lg border px-4 py-3 mb-3 text-sm font-semibold" style={{ borderColor: decisionColor, color: decisionColor }}>
            {result.activity}: {result.decision}
          </div>
          <div className="grid sm:grid-cols-4 gap-3">
            <KpiCard label="Temp" value={formatNumber(result.observation.temperature_c)} unit="C" emptyHint="" />
            <KpiCard label="Wind" value={formatNumber(result.observation.wind_kmh)} unit="km/h" emptyHint="" />
            <KpiCard label="Rain" value={formatNumber(result.observation.rain_mm)} unit="mm" emptyHint="" />
            <KpiCard label="Obs Age" value={formatNumber(result.observation.age_minutes)} unit="min" emptyHint="" />
          </div>
          <ul className="mt-3 list-disc pl-5 text-xs space-y-1">
            {result.reasons.map((r, i) => <li key={i}>{r}</li>)}
          </ul>
          <FindingPanel finding={result.rule_finding} />
        </GlassPanel>
      )}
    </div>
  );
}

interface DailyTaskItem {
  id: string;
  name: string;
  depends_on: string[];
  start_day: number;
  duration_days: number;
  required_resources: Record<string, number>;
}

type TaskSourceKind = "none" | "gantt" | "manual" | "mixed";

interface DailyTaskState {
  pid: string;
  tasks: DailyTaskItem[];
  source: TaskSourceKind;
}

export function DailyPage({ projectId }: { projectId?: string }) {
  const [taskState, setTaskState] = useState<DailyTaskState>(() => {
    const cached = projectId ? workspaceApi.getCachedTasks?.(projectId) : null;
    if (cached && cached.length > 0 && projectId) {
      return {
        pid: projectId,
        tasks: cached.map((r) => ({
          id: r.id,
          name: r.name,
          depends_on: r.depends_on,
          start_day: r.start_day ?? 0,
          duration_days: r.duration_days ?? 1,
          required_resources: r.required_resources,
        })),
        source: "gantt",
      };
    }
    return { pid: projectId ?? "", tasks: [], source: "none" };
  });

  const [resourcePool, setResourcePool] = useState<Record<string, number>>({ workers: 4, mixer: 1 });
  const [newResName, setNewResName] = useState("");
  const [newResQty, setNewResQty] = useState("1");

  const [newTaskId, setNewTaskId] = useState("");
  const [newTaskName, setNewTaskName] = useState("");
  const [newStartDay, setNewStartDay] = useState(0);
  const [newDuration, setNewDuration] = useState(1);
  const [newDeps, setNewDeps] = useState<string[]>([]);
  const [newTaskRes, setNewTaskRes] = useState<Record<string, number>>({});

  const [completedIds, setCompletedIds] = useState("");
  const [includeAi, setIncludeAi] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DailyResult | null>(null);

  useEffect(() => {
    if (!projectId) return;
    let active = true;
    workspaceApi
      .listTasks(projectId)
      .then((rows) => {
        if (!active) return;
        const mapped = rows.map((r) => ({
          id: r.id,
          name: r.name,
          depends_on: r.depends_on,
          start_day: r.start_day ?? 0,
          duration_days: r.duration_days ?? 1,
          required_resources: r.required_resources,
        }));
        setTaskState((prev) => {
          if (prev.pid === projectId && prev.source === "manual" && prev.tasks.length > 0) {
            return prev;
          }
          return { pid: projectId, tasks: mapped, source: mapped.length > 0 ? "gantt" : "none" };
        });
      })
      .catch(() => {
        if (!active) return;
        setTaskState((prev) => (prev.pid === projectId && prev.tasks.length > 0 ? prev : { pid: projectId, tasks: [], source: "none" }));
      });
    return () => {
      active = false;
    };
  }, [projectId]);

  const activeTaskState: DailyTaskState =
    projectId && taskState.pid === projectId
      ? taskState
      : projectId
        ? { pid: projectId, tasks: [], source: "none" }
        : taskState.pid === ""
          ? taskState
          : { pid: "", tasks: [], source: "none" };

  const reloadFromGantt = async () => {
    if (!projectId) return;
    setError(null);
    setResult(null);
    try {
      const rows = await workspaceApi.listTasks(projectId);
      const mapped = rows.map((r) => ({
        id: r.id,
        name: r.name,
        depends_on: r.depends_on,
        start_day: r.start_day ?? 0,
        duration_days: r.duration_days ?? 1,
        required_resources: r.required_resources,
      }));
      setTaskState({ pid: projectId, tasks: mapped, source: mapped.length > 0 ? "gantt" : "none" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load schedule tasks");
    }
  };

  const addResourceType = () => {
    const key = newResName.trim().toLowerCase().replace(/\s+/g, "_");
    const qty = Number(newResQty);
    if (!key || !Number.isFinite(qty) || qty < 0) {
      setError("Enter a valid resource name and non-negative quantity.");
      return;
    }
    setResourcePool((prev) => ({ ...prev, [key]: Math.floor(qty) }));
    setNewResName("");
    setNewResQty("1");
    setError(null);
  };

  const addTask = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmedName = newTaskName.trim();
    const nameErr = validateSafeLabel(trimmedName, "Task name");
    if (nameErr) {
      setError(nameErr);
      return;
    }
    const targetPid = projectId ?? "";
    const base = activeTaskState.pid === targetPid ? activeTaskState : { pid: targetPid, tasks: [], source: "none" as TaskSourceKind };
    const candidateId = (newTaskId.trim() || `T${base.tasks.length + 1}`).trim();
    const reqRes: Record<string, number> = {};
    for (const rKey of Object.keys(resourcePool)) {
      const q = newTaskRes[rKey];
      if (q && q > 0) reqRes[rKey] = q;
    }
    if (Object.keys(reqRes).length === 0 && Object.keys(resourcePool).length > 0) {
      const firstKey = Object.keys(resourcePool)[0];
      reqRes[firstKey] = newTaskRes[firstKey] ?? resourcePool[firstKey] ?? 1;
    }

    const nextTasks: DailyTaskItem[] = [
      ...base.tasks,
      {
        id: candidateId,
        name: trimmedName,
        depends_on: newDeps,
        start_day: Math.max(0, newStartDay),
        duration_days: Math.max(1, newDuration),
        required_resources: reqRes,
      },
    ];
    const graphErr = validateDailyTaskGraph(nextTasks);
    if (graphErr) {
      setError(graphErr);
      return;
    }

    const nextSource: TaskSourceKind = base.source === "gantt" || base.source === "mixed" ? "mixed" : "manual";
    setTaskState({ pid: targetPid, tasks: nextTasks, source: nextSource });
    setNewTaskId("");
    setNewTaskName("");
    setNewDeps([]);
    setNewTaskRes({});
    setError(null);
    setResult(null);
  };

  const removeTask = (taskId: string) => {
    const targetPid = projectId ?? "";
    setTaskState((prev) => {
      const base = prev.pid === targetPid ? prev : { pid: targetPid, tasks: [], source: "none" as TaskSourceKind };
      const nextTasks = base.tasks
        .filter((t) => t.id !== taskId)
        .map((t) => ({ ...t, depends_on: t.depends_on.filter((d) => d !== taskId) }));
      const nextSource: TaskSourceKind = nextTasks.length === 0 ? "none" : base.source;
      return { pid: targetPid, tasks: nextTasks, source: nextSource };
    });
    setError(null);
    setResult(null);
  };

  const runAnalysis = async () => {
    if (activeTaskState.tasks.length === 0) {
      setError("Add at least one task or create tasks in Schedule (Gantt) first.");
      return;
    }
    const graphErr = validateDailyTaskGraph(activeTaskState.tasks);
    if (graphErr) {
      setError(graphErr);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const done = completedIds.split(",").map((s) => s.trim()).filter(Boolean);
      setResult(
        await toolsApi.daily(
          { tasks: activeTaskState.tasks, completed_ids: done, available_resources: resourcePool, include_ai_summary: includeAi },
          projectId,
        ),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Daily analysis failed");
    } finally {
      setLoading(false);
    }
  };

  const sourceLabel =
    activeTaskState.source === "gantt"
      ? `Task source: Project Schedule (Gantt) (${activeTaskState.tasks.length})`
      : activeTaskState.source === "mixed"
        ? `Task source: Project Schedule + Daily Site Assistant (${activeTaskState.tasks.length})`
        : activeTaskState.source === "manual"
          ? `Task source: Added on Daily Site Assistant (${activeTaskState.tasks.length})`
          : "Task source: No tasks loaded yet";

  const resourceKeys = Object.keys(resourcePool);

  return (
    <div className="space-y-4">
      <GlassPanel title="Daily Site Assistant" subtitle="Task readiness, dependencies & configurable site resource checks">
        <div className="rounded-lg border border-[var(--st-glass-border)] p-3 mb-3 space-y-2" style={{ backgroundColor: "var(--st-bg-elevated)" }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold" style={{ color: "var(--st-brass)" }}>
              Project Resource Pool
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <input
                value={newResName}
                onChange={(e) => setNewResName(e.target.value)}
                placeholder="Resource (e.g. crane, masons)"
                spellCheck={false}
                className="rounded border border-[var(--st-glass-border)] px-2.5 py-1.5 min-h-[36px] text-xs w-40"
                style={{ backgroundColor: "var(--st-bg)" }}
              />
              <input
                type="number"
                inputMode="numeric"
                min={0}
                value={newResQty}
                onChange={(e) => setNewResQty(e.target.value)}
                aria-label="Resource quantity"
                className="rounded border border-[var(--st-glass-border)] px-2 py-1.5 min-h-[36px] text-xs w-16 tabular-nums"
                style={{ backgroundColor: "var(--st-bg)" }}
              />
              <button
                type="button"
                onClick={addResourceType}
                className="rounded border border-[var(--st-glass-border)] px-2.5 py-1.5 min-h-[36px] text-xs hover:border-[var(--st-accent)]"
              >
                + Resource
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {resourceKeys.map((rKey) => (
              <div key={rKey} className="flex items-center gap-1.5 rounded-lg border border-[var(--st-glass-border)] px-2.5 py-1 text-xs" style={{ backgroundColor: "var(--st-bg)" }}>
                <span className="capitalize">{rKey}:</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  aria-label={`Available ${rKey}`}
                  value={resourcePool[rKey]}
                  onChange={(e) => setResourcePool((prev) => ({ ...prev, [rKey]: Math.max(0, Number(e.target.value)) }))}
                  className="w-14 bg-transparent text-xs tabular-nums border-b border-[var(--st-glass-border)] text-center"
                />
                {resourceKeys.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Remove resource ${rKey}`}
                    onClick={() =>
                      setResourcePool((prev) => {
                        const copy = { ...prev };
                        delete copy[rKey];
                        return copy;
                      })
                    }
                    className="text-[11px]"
                    style={{ color: "var(--st-text-muted)" }}
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={addTask} className="rounded-lg border border-[var(--st-glass-border)] p-3 mb-3 space-y-2.5" style={{ backgroundColor: "var(--st-bg-elevated)" }}>
          <div className="grid sm:grid-cols-6 gap-2 items-end">
            <label className="text-[11px] space-y-1">
              <span style={{ color: "var(--st-text-muted)" }}>Task ID</span>
              <input value={newTaskId} onChange={(e) => setNewTaskId(e.target.value)} placeholder={`T${activeTaskState.tasks.length + 1}`} spellCheck={false} className="w-full rounded-lg border border-[var(--st-glass-border)] px-2.5 py-2 min-h-[44px] text-xs" style={{ backgroundColor: "var(--st-bg)" }} />
            </label>
            <label className="text-[11px] space-y-1 sm:col-span-2">
              <span style={{ color: "var(--st-text-muted)" }}>Task Name</span>
              <input value={newTaskName} onChange={(e) => setNewTaskName(e.target.value)} placeholder="Add task to check (e.g. Slab Pour)" spellCheck={false} className="w-full rounded-lg border border-[var(--st-glass-border)] px-3 py-2 min-h-[44px] text-xs" style={{ backgroundColor: "var(--st-bg)" }} />
            </label>
            <label className="text-[11px] space-y-1">
              <span style={{ color: "var(--st-text-muted)" }}>Start Day</span>
              <input type="number" inputMode="numeric" min={0} value={newStartDay} onChange={(e) => setNewStartDay(Number(e.target.value))} className="w-full rounded-lg border border-[var(--st-glass-border)] px-2.5 py-2 min-h-[44px] text-xs tabular-nums" style={{ backgroundColor: "var(--st-bg)" }} />
            </label>
            <label className="text-[11px] space-y-1">
              <span style={{ color: "var(--st-text-muted)" }}>Duration (d)</span>
              <input type="number" inputMode="numeric" min={1} value={newDuration} onChange={(e) => setNewDuration(Number(e.target.value))} className="w-full rounded-lg border border-[var(--st-glass-border)] px-2.5 py-2 min-h-[44px] text-xs tabular-nums" style={{ backgroundColor: "var(--st-bg)" }} />
            </label>
            <div className="flex gap-1.5">
              <button type="submit" className="flex-1 rounded-lg border border-[var(--st-glass-border)] px-3 py-2 min-h-[44px] text-xs hover:border-[var(--st-accent)]">
                Add Task
              </button>
              {projectId && (
                <button type="button" onClick={reloadFromGantt} className="rounded-lg border border-[var(--st-glass-border)] px-2.5 py-2 min-h-[44px] text-xs hover:border-[var(--st-accent)]" title="Sync tasks from Schedule (Gantt)">
                  Sync Gantt Tasks
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-[11px]">
            {resourceKeys.map((rKey) => (
              <label key={rKey} className="flex items-center gap-1">
                <span style={{ color: "var(--st-text-muted)" }}>Need {rKey}:</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  value={newTaskRes[rKey] ?? 0}
                  onChange={(e) => setNewTaskRes((prev) => ({ ...prev, [rKey]: Math.max(0, Number(e.target.value)) }))}
                  className="w-14 rounded border border-[var(--st-glass-border)] px-1.5 py-1 text-xs tabular-nums"
                  style={{ backgroundColor: "var(--st-bg)" }}
                />
              </label>
            ))}
            {activeTaskState.tasks.length > 0 && (
              <label className="flex items-center gap-1.5">
                <span style={{ color: "var(--st-text-muted)" }}>Depends on:</span>
                <select
                  value=""
                  onChange={(e) => {
                    const id = e.target.value;
                    if (id && !newDeps.includes(id)) setNewDeps((prev) => [...prev, id]);
                  }}
                  className="rounded border border-[var(--st-glass-border)] px-2 py-1 text-xs"
                  style={{ backgroundColor: "var(--st-bg)" }}
                >
                  <option value="">+ Select prerequisite</option>
                  {activeTaskState.tasks.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.id.length > 8 ? `${t.id.slice(0, 8)}...` : t.id})
                    </option>
                  ))}
                </select>
                {newDeps.map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setNewDeps((prev) => prev.filter((x) => x !== d))}
                    className="rounded border border-[var(--st-glass-border)] px-1.5 py-0.5 text-[10px]"
                    style={{ color: "var(--st-brass)" }}
                  >
                    {d.length > 8 ? `${d.slice(0, 8)}...` : d} ×
                  </button>
                ))}
              </label>
            )}
          </div>
        </form>

        <p className="text-xs mb-2" style={{ color: "var(--st-brass)" }}>{sourceLabel}</p>
        {activeTaskState.tasks.length === 0 ? (
          <p className="text-xs italic mb-3" style={{ color: "var(--st-text-muted)" }}>
            No project tasks loaded yet. Add tasks above or in Schedule (Gantt).
          </p>
        ) : (
          <ul className="grid sm:grid-cols-2 gap-2.5 mb-3">
            {activeTaskState.tasks.map((task) => {
              const shortId = task.id.length > 10 ? `${task.id.slice(0, 8)}...` : task.id;
              const resources = Object.entries(task.required_resources);
              return (
                <li
                  key={task.id}
                  className="rounded-lg border border-[var(--st-glass-border)] p-3 flex items-start justify-between gap-2 text-xs"
                  style={{ backgroundColor: "var(--st-bg-elevated)" }}
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        title={task.id}
                        className="rounded px-2 py-0.5 text-[11px] font-semibold tabular-nums"
                        style={{ backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }}
                      >
                        {shortId}
                      </span>
                      <span className="font-semibold truncate" style={{ color: "var(--st-text)" }}>
                        {task.name}
                      </span>
                      <span className="text-[11px] tabular-nums" style={{ color: "var(--st-text-muted)" }}>
                        D{task.start_day} · {task.duration_days}d
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {resources.map(([resName, qty]) => (
                        <span
                          key={resName}
                          className="rounded border border-[var(--st-glass-border)] px-2 py-0.5 text-[11px] tabular-nums"
                          style={{ color: "var(--st-text-muted)" }}
                        >
                          {resName}: {qty}
                        </span>
                      ))}
                      {task.depends_on.map((dep) => (
                        <span
                          key={dep}
                          className="rounded border border-[var(--st-glass-border)] px-2 py-0.5 text-[11px]"
                          style={{ color: "var(--st-brass)" }}
                        >
                          After: {dep.length > 10 ? `${dep.slice(0, 8)}...` : dep}
                        </span>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${task.name}`}
                    onClick={() => removeTask(task.id)}
                    className="rounded px-2.5 py-1 min-h-[36px] text-xs font-semibold border border-[var(--st-glass-border)] hover:border-[var(--st-danger)]"
                    style={{ color: "var(--st-text-muted)" }}
                  >
                    ×
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        <div className="flex flex-wrap gap-3 items-end">
          <label className="text-xs space-y-1 flex-1 min-w-44">
            <span style={{ color: "var(--st-text-muted)" }}>Completed Task IDs</span>
            <input value={completedIds} onChange={(e) => setCompletedIds(e.target.value)} placeholder="comma-separated (e.g. T1)" spellCheck={false} className="w-full rounded-lg border border-[var(--st-glass-border)] px-3 py-2 min-h-[44px] text-xs" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
          </label>
          <label className="text-xs flex items-center gap-1.5 min-h-[44px]">
            <input type="checkbox" checked={includeAi} onChange={(e) => setIncludeAi(e.target.checked)} /> AI Briefing
          </label>
          <button type="button" onClick={runAnalysis} disabled={loading} className="rounded-lg px-4 py-2 min-h-[44px] text-xs font-semibold" style={{ backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }}>
            {loading ? "Checking..." : "Run Check"}
          </button>
        </div>
        {error && <p role="alert" className="mt-3 text-xs" style={{ color: "var(--st-danger)" }}>{error}</p>}
      </GlassPanel>

      {result && (
        <GlassPanel title="Readiness & Resource Gaps" subtitle={result.ai_summary || "Task-by-task dependency and resource check"}>
          <ul className="space-y-2 text-xs">
            {result.task_details.map((t) => (
              <li key={t.id} className="rounded-lg border border-[var(--st-glass-border)] p-3 flex flex-wrap justify-between gap-2">
                <span><strong>{t.name}</strong> ({t.id})</span>
                <span style={{ color: t.status === "ready" ? "var(--st-ok)" : "var(--st-danger)" }}>
                  {t.status.toUpperCase()}
                  {t.missing_deps.length > 0 && ` · Missing deps: ${t.missing_deps.join(", ")}`}
                  {Object.keys(t.shortages).length > 0 &&
                    ` · Shortages: ${Object.entries(t.shortages)
                      .map(([res, gap]) => `${res} (-${gap})`)
                      .join(", ")}`}
                </span>
              </li>
            ))}
          </ul>
          <FindingPanel finding={result.rule_finding} />
        </GlassPanel>
      )}
    </div>
  );
}

interface ChatMessageItem {
  role: "user" | "assistant";
  content: string;
  provenance?: string;
  usedFallback?: boolean;
  usedProjectData?: boolean;
}

export function ChatbotPage({ projectId }: { projectId?: string }) {
  const [history, setHistory] = useState<ChatMessageItem[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    const text = message.trim();
    const apiHistory = history.map((h) => ({ role: h.role, content: h.content }));
    setMessage("");
    setLoading(true);
    setError(null);
    try {
      const res: ChatResult = await toolsApi.chat({ message: text, history: apiHistory }, projectId);
      const isFallback = res.finding.provenance === "UNCERTAIN";
      const usedProject = res.finding.evidence.some((ev) => ev.source_type === "project_data");
      setHistory((prev) => [
        ...prev,
        { role: "user", content: text },
        {
          role: "assistant",
          content: res.reply,
          provenance: res.finding.provenance,
          usedFallback: isFallback,
          usedProjectData: usedProject,
        },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chat failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <GlassPanel title="Construction Chatbot" subtitle="General construction information, not verified project data.">
      <div className="space-y-2 max-h-80 overflow-y-auto mb-3 pr-1">
        {history.length === 0 && (
          <p className="text-xs italic" style={{ color: "var(--st-text-muted)" }}>
            Ask a general construction question (concrete curing, formwork safety, IS codes overview).
          </p>
        )}
        {history.map((m, idx) => (
          <div key={idx} className="rounded-lg border border-[var(--st-glass-border)] p-3 text-xs space-y-1.5" style={{ backgroundColor: m.role === "user" ? "var(--st-bg-elevated)" : "transparent" }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <strong className="uppercase" style={{ color: m.role === "user" ? "var(--st-accent)" : "var(--st-brass)" }}>
                {m.role === "user" ? "You" : "Assistant"}
              </strong>
              {m.role === "assistant" && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span
                    title="AI-generated, may be wrong"
                    className="rounded border border-[var(--st-glass-border)] px-1.5 py-0.5 text-[10px] font-medium"
                    style={{ color: "var(--st-text-muted)" }}
                  >
                    AI
                  </span>
                  {m.usedFallback && (
                    <span
                      className="rounded border px-2 py-0.5 text-[10px] font-semibold"
                      style={{ borderColor: "var(--st-warn)", color: "var(--st-warn)" }}
                    >
                      Provider fallback used
                    </span>
                  )}
                  {m.usedProjectData && (
                    <span
                      className="rounded border px-2 py-0.5 text-[10px] font-semibold"
                      style={{ borderColor: "var(--st-ok)", color: "var(--st-ok)" }}
                    >
                      Used project data
                    </span>
                  )}
                </div>
              )}
            </div>
            <p className="whitespace-pre-wrap">{m.content}</p>
          </div>
        ))}
      </div>
      <form onSubmit={send} className="flex gap-2">
        <input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Ask a construction question..." className="flex-1 rounded-lg border border-[var(--st-glass-border)] px-3 py-2 min-h-[44px] text-sm" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
        <button type="submit" disabled={loading || !message.trim()} className="rounded-lg px-4 py-2 min-h-[44px] text-sm font-semibold" style={{ backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }}>
          {loading ? "Sending..." : "Send"}
        </button>
      </form>
      {error && <p role="alert" className="mt-2 text-xs" style={{ color: "var(--st-danger)" }}>{error}</p>}
    </GlassPanel>
  );
}
