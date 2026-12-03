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
      <GlassPanel title="3. Weather Advisory" subtitle="Live Open-Meteo API + deterministic YAML thresholds">
        <form onSubmit={submit} className="grid sm:grid-cols-3 gap-3 items-end">
          <label className="text-xs space-y-1">
            <span style={{ color: "var(--st-text-muted)" }}>Site City</span>
            <input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Enter city" className="w-full rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-sm" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
          </label>
          <label className="text-xs space-y-1">
            <span style={{ color: "var(--st-text-muted)" }}>Construction Activity</span>
            <select value={activity} onChange={(e) => setActivity(e.target.value)} className="w-full rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-sm" style={{ backgroundColor: "var(--st-bg-elevated)" }}>
              {meta.weather_activities.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
          <button type="submit" disabled={loading || !location.trim()} className="rounded-lg py-2 px-4 text-sm font-semibold" style={{ backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }}>
            {loading ? "Checking Open-Meteo..." : "Evaluate Site Weather"}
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
            <KpiCard label="Temp" value={result.observation.temperature_c} unit="C" emptyHint="" />
            <KpiCard label="Wind" value={result.observation.wind_kmh} unit="km/h" emptyHint="" />
            <KpiCard label="Rain" value={result.observation.rain_mm} unit="mm" emptyHint="" />
            <KpiCard label="Obs Age" value={result.observation.age_minutes} unit="min" emptyHint="" />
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

export function DailyPage({ projectId }: { projectId?: string }) {
  const [tasks, setTasks] = useState<{ id: string; name: string; depends_on: string[]; required_resources: Record<string, number> }[]>([]);
  const [completedIds, setCompletedIds] = useState("");
  const [workers, setWorkers] = useState(4);
  const [mixers, setMixers] = useState(1);
  const [includeAi, setIncludeAi] = useState(true);
  const [newTaskName, setNewTaskName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<DailyResult | null>(null);

  useEffect(() => {
    if (!projectId) return;
    workspaceApi
      .listTasks(projectId)
      .then((rows) =>
        setTasks(rows.map((r) => ({ id: r.id, name: r.name, depends_on: r.depends_on, required_resources: r.required_resources }))),
      )
      .catch(() => setTasks([]));
  }, [projectId]);

  const addQuickTask = () => {
    if (!newTaskName.trim()) return;
    setTasks((prev) => [...prev, { id: `T${prev.length + 1}`, name: newTaskName.trim(), depends_on: [], required_resources: { workers: 4, mixer: 1 } }]);
    setNewTaskName("");
  };

  const runAnalysis = async () => {
    if (tasks.length === 0) {
      setError("Add at least one task or create tasks in Gantt Schedule first.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const done = completedIds.split(",").map((s) => s.trim()).filter(Boolean);
      setResult(
        await toolsApi.daily({ tasks, completed_ids: done, available_resources: { workers, mixer: mixers }, include_ai_summary: includeAi }, projectId),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Daily analysis failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      <GlassPanel title="6. Daily Site Assistant" subtitle="Deterministic dependency & resource-gap engine + grounded AI briefing">
        <div className="flex flex-wrap gap-2 mb-3">
          <input value={newTaskName} onChange={(e) => setNewTaskName(e.target.value)} placeholder="Add task to check (e.g. Slab Pour)" className="flex-1 min-w-44 rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-xs" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
          <button type="button" onClick={addQuickTask} className="rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-xs hover:border-[var(--st-accent)]">
            Add Task
          </button>
        </div>
        {tasks.length === 0 ? (
          <p className="text-xs italic mb-3" style={{ color: "var(--st-text-muted)" }}>
            No project tasks loaded yet. Add tasks above or in Gantt Schedule.
          </p>
        ) : (
          <pre className="rounded-lg p-2.5 text-[11px] mb-3 overflow-x-auto tabular-nums" style={{ backgroundColor: "var(--st-bg-elevated)" }}>
            {JSON.stringify(tasks, null, 2)}
          </pre>
        )}
        <div className="grid sm:grid-cols-4 gap-3 items-end">
          <label className="text-xs space-y-1">
            <span style={{ color: "var(--st-text-muted)" }}>Completed Task IDs</span>
            <input value={completedIds} onChange={(e) => setCompletedIds(e.target.value)} placeholder="comma-separated" className="w-full rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-xs" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
          </label>
          <label className="text-xs space-y-1">
            <span style={{ color: "var(--st-text-muted)" }}>Available Workers</span>
            <input type="number" min={0} value={workers} onChange={(e) => setWorkers(Number(e.target.value))} className="w-full rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-xs tabular-nums" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
          </label>
          <label className="text-xs space-y-1">
            <span style={{ color: "var(--st-text-muted)" }}>Available Mixers</span>
            <input type="number" min={0} value={mixers} onChange={(e) => setMixers(Number(e.target.value))} className="w-full rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-xs tabular-nums" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
          </label>
          <div className="flex items-center gap-3">
            <label className="text-xs flex items-center gap-1.5">
              <input type="checkbox" checked={includeAi} onChange={(e) => setIncludeAi(e.target.checked)} /> AI Briefing
            </label>
            <button type="button" onClick={runAnalysis} disabled={loading} className="rounded-lg px-4 py-2 text-xs font-semibold" style={{ backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }}>
              {loading ? "Checking..." : "Run Check"}
            </button>
          </div>
        </div>
        {error && <p role="alert" className="mt-3 text-xs" style={{ color: "var(--st-danger)" }}>{error}</p>}
      </GlassPanel>

      {result && (
        <GlassPanel title="Readiness & Resource Gaps" subtitle={result.ai_summary || "Deterministic readiness breakdown"}>
          <ul className="space-y-2 text-xs">
            {result.task_details.map((t) => (
              <li key={t.id} className="rounded-lg border border-[var(--st-glass-border)] p-3 flex flex-wrap justify-between gap-2">
                <span><strong>{t.name}</strong> ({t.id})</span>
                <span style={{ color: t.status === "ready" ? "var(--st-ok)" : "var(--st-danger)" }}>
                  {t.status.toUpperCase()} {t.missing_deps.length > 0 && `· Missing deps: ${t.missing_deps.join(", ")}`} {Object.keys(t.shortages).length > 0 && `· Shortages: ${JSON.stringify(t.shortages)}`}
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

export function ChatbotPage({ projectId }: { projectId?: string }) {
  const [history, setHistory] = useState<{ role: "user" | "assistant"; content: string }[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [lastResult, setLastResult] = useState<ChatResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim()) return;
    const text = message.trim();
    setMessage("");
    setLoading(true);
    setError(null);
    try {
      const res = await toolsApi.chat({ message: text, history }, projectId);
      setHistory((prev) => [...prev, { role: "user", content: text }, { role: "assistant", content: res.reply }]);
      setLastResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Chat failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <GlassPanel title="7. Construction Chatbot" subtitle="General construction info only — no RAG document retrieval">
      <div className="space-y-2 max-h-80 overflow-y-auto mb-3 pr-1">
        {history.length === 0 && (
          <p className="text-xs italic" style={{ color: "var(--st-text-muted)" }}>
            Ask a general construction question (concrete curing, formwork safety, IS codes overview).
          </p>
        )}
        {history.map((m, idx) => (
          <div key={idx} className="rounded-lg border border-[var(--st-glass-border)] p-3 text-xs" style={{ backgroundColor: m.role === "user" ? "var(--st-bg-elevated)" : "transparent" }}>
            <strong className="uppercase mr-2" style={{ color: m.role === "user" ? "var(--st-accent)" : "var(--st-brass)" }}>{m.role}</strong>
            <span>{m.content}</span>
          </div>
        ))}
      </div>
      <form onSubmit={send} className="flex gap-2">
        <input value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Ask a construction question..." className="flex-1 rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-sm" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
        <button type="submit" disabled={loading || !message.trim()} className="rounded-lg px-4 py-2 text-sm font-semibold" style={{ backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }}>
          {loading ? "Sending..." : "Send"}
        </button>
      </form>
      {error && <p role="alert" className="mt-2 text-xs" style={{ color: "var(--st-danger)" }}>{error}</p>}
      {lastResult && <FindingPanel finding={lastResult.finding} />}
    </GlassPanel>
  );
}
