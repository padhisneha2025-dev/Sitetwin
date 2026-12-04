import type React from "react";
import { useCallback, useEffect, useState } from "react";
import {
  adminApi,
  workspaceApi,
  type Finding,
  type MetaOptions,
  type ProjectTaskOut,
  type UserPublic,
} from "../api/client";
import GlassPanel from "../components/GlassPanel";
import { ProvenanceBadge } from "../components/ProvenanceBadge";
import { formatCurrency, formatFindingClaim } from "../utils/format";

export function GanttPage({ projectId, horizonDays }: { projectId: string; horizonDays: number }) {
  const [tasks, setTasks] = useState<ProjectTaskOut[]>(() => workspaceApi.getCachedTasks?.(projectId) ?? []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [startDay, setStartDay] = useState(0);
  const [duration, setDuration] = useState(3);
  const [depId, setDepId] = useState("");
  const [dragTask, setDragTask] = useState<{ id: string; startX: number; origDay: number } | null>(null);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setTasks(await workspaceApi.listTasks(projectId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load schedule");
    } finally {
      setLoading(false);
    }
  }, [projectId]);

  useEffect(() => {
    let active = true;
    workspaceApi
      .listTasks(projectId)
      .then((rows) => {
        if (!active) return;
        setError(null);
        setTasks(rows);
      })
      .catch((err) => active && setError(err instanceof Error ? err.message : "Failed to load schedule"));
    return () => {
      active = false;
    };
  }, [projectId]);

  const addTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setError(null);
    try {
      await workspaceApi.createTask(projectId, {
        name: name.trim(),
        start_day: startDay,
        duration_days: duration,
        depends_on: depId ? [depId] : [],
      });
      setName("");
      await loadTasks();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create task");
    }
  };

  const patchTask = async (taskId: string, body: { start_day?: number; duration_days?: number; percent_complete?: number }) => {
    const prev = tasks;
    setTasks((cur) => cur.map((t) => (t.id === taskId ? { ...t, ...body } : t)));
    try {
      await workspaceApi.updateTask(projectId, taskId, body);
      await loadTasks();
    } catch (err) {
      setTasks(prev);
      setError(err instanceof Error ? err.message : "Schedule update rolled back");
    }
  };

  const dayPct = (days: number) => `${Math.min(100, Math.max(0, (days / horizonDays) * 100))}%`;

  return (
    <div
      className="space-y-4"
      onPointerUp={async (e) => {
        if (!dragTask) return;
        const deltaDays = Math.round((e.clientX - dragTask.startX) / 22);
        const nextDay = Math.max(0, dragTask.origDay + deltaDays);
        const tid = dragTask.id;
        setDragTask(null);
        if (nextDay !== dragTask.origDay) await patchTask(tid, { start_day: nextDay });
      }}
    >
      <GlassPanel title="Schedule (Gantt)" subtitle="Drag timeline bars, adjust durations, and check schedule dependencies">
        <form onSubmit={addTask} className="grid sm:grid-cols-5 gap-2 items-end mb-4">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Task name" spellCheck={false} className="rounded-lg border border-[var(--st-glass-border)] px-3 py-2 min-h-[44px] text-xs sm:col-span-2" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
          <input type="number" inputMode="numeric" min={0} max={horizonDays} value={startDay} onChange={(e) => setStartDay(Number(e.target.value))} aria-label="Start day" className="rounded-lg border border-[var(--st-glass-border)] px-3 py-2 min-h-[44px] text-xs tabular-nums" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
          <select value={depId} onChange={(e) => setDepId(e.target.value)} aria-label="Depends on" className="rounded-lg border border-[var(--st-glass-border)] px-3 py-2 min-h-[44px] text-xs" style={{ backgroundColor: "var(--st-bg-elevated)" }}>
            <option value="">No prerequisite</option>
            {tasks.map((t) => <option key={t.id} value={t.id}>After: {t.name}</option>)}
          </select>
          <button type="submit" className="rounded-lg py-2 px-3 min-h-[44px] text-xs font-semibold" style={{ backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }}>
            Add Task ({duration}d)
          </button>
        </form>
        <div className="flex items-center gap-2 text-xs mb-3">
          <span style={{ color: "var(--st-text-muted)" }}>New task duration:</span>
          <input type="range" min={1} max={14} value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="min-h-[44px]" />
          <span className="tabular-nums">{duration} days</span>
        </div>
        {error && <p role="alert" className="mb-3 text-xs" style={{ color: "var(--st-danger)" }}>{error}</p>}

        {loading && tasks.length === 0 ? (
          <div className="h-24 animate-pulse rounded-lg" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
        ) : tasks.length === 0 ? (
          <p className="text-xs italic" style={{ color: "var(--st-text-muted)" }}>No schedule tasks yet. Add your first task above.</p>
        ) : (
          <div className="overflow-x-auto border-t border-[var(--st-glass-border)] pt-3">
            <div className="relative space-y-2 min-w-[520px]">
              <div className="text-[10px] uppercase tracking-wider mb-1" style={{ color: "var(--st-accent)" }}>
                | Today (Day 0) — {horizonDays}-day window
              </div>
              {tasks.map((t) => (
                <div key={t.id} className="rounded-lg border border-[var(--st-glass-border)] p-2.5 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium">
                      {t.name} <span className="tabular-nums" style={{ color: "var(--st-text-muted)" }}>(D{t.start_day}–D{t.start_day + t.duration_days}, {t.percent_complete}%)</span>
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button type="button" onClick={() => patchTask(t.id, { start_day: Math.max(0, t.start_day - 1) })} className="px-2.5 py-1 min-h-[36px] rounded border border-[var(--st-glass-border)] text-[11px]">-1d</button>
                      <button type="button" onClick={() => patchTask(t.id, { start_day: t.start_day + 1 })} className="px-2.5 py-1 min-h-[36px] rounded border border-[var(--st-glass-border)] text-[11px]">+1d</button>
                      <button type="button" onClick={() => patchTask(t.id, { duration_days: Math.max(1, t.duration_days - 1) })} className="px-2.5 py-1 min-h-[36px] rounded border border-[var(--st-glass-border)] text-[11px]">len-</button>
                      <button type="button" onClick={() => patchTask(t.id, { duration_days: t.duration_days + 1 })} className="px-2.5 py-1 min-h-[36px] rounded border border-[var(--st-glass-border)] text-[11px]">len+</button>
                      <button type="button" onClick={() => patchTask(t.id, { percent_complete: t.percent_complete >= 100 ? 0 : 100 })} className="px-2.5 py-1 min-h-[36px] rounded border border-[var(--st-glass-border)] text-[11px]">
                        {t.percent_complete >= 100 ? "Reopen" : "Complete"}
                      </button>
                    </div>
                  </div>
                  <div className="relative h-6 rounded bg-black/25 overflow-hidden">
                    <div
                      role="slider"
                      aria-label={`${t.name} timeline bar`}
                      aria-valuenow={t.start_day}
                      tabIndex={0}
                      onPointerDown={(e) => setDragTask({ id: t.id, startX: e.clientX, origDay: t.start_day })}
                      className="absolute top-0.5 bottom-0.5 rounded cursor-grab active:cursor-grabbing touch-none"
                      style={{
                        left: dayPct(t.start_day),
                        width: dayPct(t.duration_days),
                        backgroundColor: t.conflicts.length > 0 ? "var(--st-danger)" : "var(--st-accent)",
                      }}
                    />
                  </div>
                  {t.conflicts.map((c, idx) => (
                    <p key={idx} className="text-[11px]" style={{ color: "var(--st-danger)" }}>Conflict: {c}</p>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}
      </GlassPanel>
    </div>
  );
}

export function RiskLedgerPage({ projectId }: { projectId?: string }) {
  const [rows, setRows] = useState<Finding[]>(() => workspaceApi.getCachedLedger?.(projectId) ?? []);
  const [filter, setFilter] = useState("ALL");

  useEffect(() => {
    let active = true;
    workspaceApi
      .ledger(projectId)
      .then((data) => active && setRows(data))
      .catch(() => active && setRows([]));
    return () => {
      active = false;
    };
  }, [projectId]);

  const filtered = rows.filter((r) => (filter === "ALL" ? true : r.provenance === filter));

  return (
    <GlassPanel title="Risk Register" subtitle="Project risk & verification log · Print / Save as PDF supported">
      <div className="hidden print:flex items-center gap-2 pb-3 mb-3 border-b border-[var(--st-glass-border)]">
        <img src="/brand/sitetwin-mark.svg" alt="SiteTwin" className="h-6 w-6" />
        <span className="font-bold text-sm">SiteTwin — Project Risk Register Report</span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex flex-wrap gap-1.5">
          {["ALL", "OBSERVED", "CALCULATED", "EXTERNAL", "AI_PREDICTED", "UNCERTAIN"].map((p) => (
            <button key={p} type="button" onClick={() => setFilter(p)} className="rounded px-2.5 py-1.5 min-h-[36px] text-xs border border-[var(--st-glass-border)]" style={filter === p ? { backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" } : { color: "var(--st-text-muted)" }}>
              {p}
            </button>
          ))}
        </div>
        <button type="button" onClick={() => window.print()} className="rounded-lg border border-[var(--st-glass-border)] px-3 py-1.5 min-h-[44px] text-xs hover:border-[var(--st-accent)]">
          Print / Export PDF
        </button>
      </div>
      {filtered.length === 0 ? (
        <p className="text-xs italic" style={{ color: "var(--st-text-muted)" }}>No findings stored for this filter yet.</p>
      ) : (
        <ul className="space-y-2 text-xs">
          {filtered.map((f) => (
            <li key={f.id} className="rounded-lg border border-[var(--st-glass-border)] p-3 flex flex-wrap justify-between gap-2">
              <div><strong className="uppercase mr-2" style={{ color: "var(--st-brass)" }}>{f.module}</strong>{formatFindingClaim(f.claim)}</div>
              <ProvenanceBadge provenance={f.provenance} />
            </li>
          ))}
        </ul>
      )}
    </GlassPanel>
  );
}

export function SettingsAdminPage({ user, meta }: { user: UserPublic; meta: MetaOptions }) {
  const [curPw, setCurPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [rates, setRates] = useState<{ location: string; rate_per_sqft: number; currency: string; source: string; effective_date: string; is_demo: number }[]>([]);
  const [users, setUsers] = useState<UserPublic[]>([]);
  const [rateCity, setRateCity] = useState("");
  const [rateVal, setRateVal] = useState<string>("");
  const [rateSrc, setRateSrc] = useState("");
  const [rateDate, setRateDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [rateMsg, setRateMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user.role !== "admin") return;
    adminApi.listRates().then(setRates).catch(() => {});
    adminApi.listUsers().then(setUsers).catch(() => {});
  }, [user.role]);

  return (
    <div className="space-y-4">
      <GlassPanel title="Account & Security Settings" subtitle={`${user.full_name} · ${user.email} · Role: ${user.role}`}>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setMsg(null);
            try {
              await adminApi.changePassword(curPw, newPw);
              setMsg("Password updated and all other sessions revoked.");
              setCurPw("");
              setNewPw("");
            } catch (err) {
              setMsg(err instanceof Error ? err.message : "Password update failed");
            }
          }}
          className="grid sm:grid-cols-3 gap-3 items-end"
        >
          <input type="password" value={curPw} onChange={(e) => setCurPw(e.target.value)} placeholder="Current password" className="rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-xs" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
          <input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="New password (>=8 chars, letter+digit)" className="rounded-lg border border-[var(--st-glass-border)] px-3 py-2 text-xs" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
          <button type="submit" className="rounded-lg py-2 px-4 text-xs font-semibold" style={{ backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }}>
            Change Password
          </button>
        </form>
        {msg && <p className="mt-2 text-xs" style={{ color: "var(--st-brass)" }}>{msg}</p>}
      </GlassPanel>

      {user.role === "admin" && (
        <GlassPanel title="Admin Console (Rates & User Roles)" subtitle="Changes persist to SQLite and append to audit_log">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setRateMsg(null);
              const parsed = Number(rateVal);
              if (!rateCity.trim() || !rateSrc.trim() || !Number.isFinite(parsed) || parsed <= 0 || !rateDate) {
                setRateMsg("Provide city, positive rate, cited source, and effective date.");
                return;
              }
              try {
                await adminApi.upsertRate({
                  location: rateCity.trim(),
                  rate_per_sqft: parsed,
                  currency: "INR",
                  source: rateSrc.trim(),
                  effective_date: rateDate,
                  is_demo: false,
                });
                setRates(await adminApi.listRates());
                setRateMsg(`Saved verified rate for ${rateCity.trim()}.`);
                setRateCity("");
                setRateVal("");
                setRateSrc("");
              } catch (err) {
                setRateMsg(err instanceof Error ? err.message : "Failed to save rate");
              }
            }}
            className="grid sm:grid-cols-5 gap-2 mb-3"
          >
            <input value={rateCity} onChange={(e) => setRateCity(e.target.value)} placeholder="City (e.g. Berhampur)" spellCheck={false} autoCorrect="off" className="rounded-lg border border-[var(--st-glass-border)] px-3 py-2 min-h-[44px] text-xs" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
            <input type="number" inputMode="decimal" min={1} value={rateVal} onChange={(e) => setRateVal(e.target.value)} placeholder="INR / sqft" className="rounded-lg border border-[var(--st-glass-border)] px-3 py-2 min-h-[44px] text-xs tabular-nums" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
            <input value={rateSrc} onChange={(e) => setRateSrc(e.target.value)} placeholder="Published source" className="rounded-lg border border-[var(--st-glass-border)] px-3 py-1.5 text-xs" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
            <input type="date" value={rateDate} onChange={(e) => setRateDate(e.target.value)} aria-label="Effective date" className="rounded-lg border border-[var(--st-glass-border)] px-3 py-1.5 text-xs tabular-nums" style={{ backgroundColor: "var(--st-bg-elevated)" }} />
            <button type="submit" className="rounded-lg px-3 py-1.5 text-xs font-semibold" style={{ backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }}>Save Verified Rate</button>
          </form>
          <div className="mb-3 flex flex-wrap items-center gap-2 text-xs">
            <label className="cursor-pointer rounded-lg border border-[var(--st-glass-border)] px-3 py-1.5 hover:border-[var(--st-accent)]">
              Import CSV (location,rate_per_sqft,currency,source,effective_date,is_demo)
              <input
                type="file"
                accept=".csv,text/csv"
                className="sr-only"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (!file) return;
                  setRateMsg(null);
                  try {
                    const out = await adminApi.importRatesCsv(file);
                    setRates(await adminApi.listRates());
                    setRateMsg(`Imported ${out.imported_count} rate(s): ${out.locations.join(", ")}`);
                  } catch (err) {
                    setRateMsg(err instanceof Error ? err.message : "CSV import failed");
                  }
                }}
              />
            </label>
          </div>
          {rateMsg && <p className="mb-3 text-xs" style={{ color: "var(--st-brass)" }}>{rateMsg}</p>}
          <p className="text-xs font-semibold mb-1">Rates ({rates.length})</p>
          <ul className="space-y-1.5 text-xs mb-4">
            {rates.map((r) => (
              <li key={r.location} className="rounded border border-[var(--st-glass-border)] px-3 py-2 flex flex-wrap items-center justify-between gap-2 tabular-nums">
                <div>
                  <strong>{r.location}</strong>: {formatCurrency(r.rate_per_sqft, r.currency)}/sqft · {r.source} · Effective {r.effective_date}
                </div>
                <span
                  className="rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase"
                  style={{
                    borderColor: r.is_demo ? "var(--st-brass)" : "var(--st-ok)",
                    color: r.is_demo ? "var(--st-brass)" : "var(--st-ok)",
                  }}
                >
                  {r.is_demo ? "demo" : "verified"}
                </span>
              </li>
            ))}
          </ul>
          <p className="text-xs font-semibold mb-1">Users ({users.length})</p>
          <ul className="space-y-1 text-xs">
            {users.map((u) => (
              <li key={u.id} className="flex items-center justify-between gap-2">
                <span>{u.email} ({u.full_name})</span>
                <select
                  value={u.role}
                  onChange={async (e) => {
                    await adminApi.updateRole(u.id, e.target.value);
                    setUsers(await adminApi.listUsers());
                  }}
                  className="rounded border border-[var(--st-glass-border)] px-2 py-1 text-xs"
                  style={{ backgroundColor: "var(--st-bg-elevated)" }}
                >
                  {meta.roles.map((r) => <option key={r} value={r}>{r}</option>)}
                </select>
              </li>
            ))}
          </ul>
        </GlassPanel>
      )}
    </div>
  );
}
