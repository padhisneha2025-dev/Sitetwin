import type React from "react";
import { useState } from "react";
import {
  AlertTriangle,
  Bell,
  Building2,
  CalendarRange,
  Calculator,
  CloudSun,
  Eye,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Moon,
  Plus,
  ScanLine,
  Settings,
  ShieldAlert,
  Sun,
} from "lucide-react";
import type { ProjectOut, UserPublic } from "../api/client";

export type NavKey =
  | "dashboard"
  | "planner"
  | "valuation"
  | "weather"
  | "crack"
  | "safety"
  | "daily"
  | "chat"
  | "gantt"
  | "risk"
  | "settings";

export const NAV_ITEMS: { key: NavKey; label: string; icon: typeof LayoutDashboard }[] = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "planner", label: "Planner", icon: Calculator },
  { key: "valuation", label: "Valuation", icon: Building2 },
  { key: "weather", label: "Weather", icon: CloudSun },
  { key: "crack", label: "Crack CV", icon: ScanLine },
  { key: "safety", label: "Safety AI", icon: ShieldAlert },
  { key: "daily", label: "Daily Ops", icon: AlertTriangle },
  { key: "gantt", label: "Gantt Schedule", icon: CalendarRange },
  { key: "chat", label: "Chatbot", icon: MessageSquare },
  { key: "risk", label: "Risk Ledger", icon: Bell },
  { key: "settings", label: "Settings", icon: Settings },
];

interface AppShellProps {
  user: UserPublic;
  activeNav: NavKey;
  onSelectNav: (nav: NavKey) => void;
  projects: ProjectOut[];
  activeProjectId: string;
  onSelectProject: (id: string) => void;
  onCreateProject: (name: string, location: string) => Promise<void>;
  alertCount: number;
  theme: "dark" | "light";
  onToggleTheme: () => void;
  reduceTransparency: boolean;
  onToggleTransparency: () => void;
  onOpenPalette: () => void;
  onSignOut: () => void;
  children: React.ReactNode;
}

export function AppShell(props: AppShellProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [showNewProj, setShowNewProj] = useState(false);
  const [newName, setNewName] = useState("");
  const [newLoc, setNewLoc] = useState("");

  const submitProject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newLoc.trim()) return;
    await props.onCreateProject(newName.trim(), newLoc.trim());
    setNewName("");
    setNewLoc("");
    setShowNewProj(false);
  };

  return (
    <div className="min-h-screen flex">
      <aside
        className={`st-glass m-3 mr-0 flex flex-col justify-between p-3 transition-all duration-200 ${collapsed ? "w-16" : "w-56"}`}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between px-1">
            {!collapsed && (
              <div className="flex items-center gap-2">
                <span className="h-7 w-7 rounded-md flex items-center justify-center text-xs font-bold" style={{ backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }}>
                  ST
                </span>
                <span className="font-semibold tracking-tight text-sm">SiteTwin</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => setCollapsed((c) => !c)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="rounded-lg p-1.5 hover:bg-white/5"
            >
              <Menu className="h-4 w-4" />
            </button>
          </div>

          <nav aria-label="Workspace navigation" className="space-y-1">
            {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
              const active = props.activeNav === key;
              return (
                <button
                  key={key}
                  type="button"
                  title={label}
                  onClick={() => props.onSelectNav(key)}
                  className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-all"
                  style={
                    active
                      ? { backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }
                      : { color: "var(--st-text-muted)" }
                  }
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {!collapsed && <span className="truncate">{label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={props.onSignOut}
          title="Sign out"
          className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium hover:bg-white/5"
          style={{ color: "var(--st-text-muted)" }}
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </aside>

      <div className="flex-1 flex flex-col min-w-0 p-3 gap-3">
        <header className="st-glass px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="project-switcher" className="text-[11px] uppercase tracking-wider" style={{ color: "var(--st-text-muted)" }}>
              Project
            </label>
            <select
              id="project-switcher"
              value={props.activeProjectId}
              onChange={(e) => props.onSelectProject(e.target.value)}
              className="rounded-lg border border-[var(--st-glass-border)] px-2.5 py-1 text-xs"
              style={{ backgroundColor: "var(--st-bg-elevated)", color: "var(--st-text)" }}
            >
              {props.projects.length === 0 && <option value="">No projects yet</option>}
              {props.projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.location})
                </option>
              ))}
            </select>
            {props.user.role !== "viewer" && (
              <button
                type="button"
                onClick={() => setShowNewProj((s) => !s)}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--st-glass-border)] px-2.5 py-1 text-xs hover:border-[var(--st-accent)]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" /> New
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={props.onOpenPalette}
              className="rounded-lg border border-[var(--st-glass-border)] px-2.5 py-1 text-xs"
              style={{ color: "var(--st-text-muted)" }}
            >
              Ctrl+K
            </button>
            <button
              type="button"
              onClick={props.onToggleTransparency}
              aria-label="Toggle reduce transparency"
              title={props.reduceTransparency ? "Restore frosted glass" : "Reduce transparency"}
              className="rounded-lg border border-[var(--st-glass-border)] p-1.5"
            >
              <Eye className="h-3.5 w-3.5" style={{ color: props.reduceTransparency ? "var(--st-accent)" : "var(--st-text-muted)" }} />
            </button>
            <button
              type="button"
              onClick={props.onToggleTheme}
              aria-label="Toggle theme"
              className="rounded-lg border border-[var(--st-glass-border)] p-1.5"
            >
              {props.theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              onClick={() => props.onSelectNav("risk")}
              aria-label={`Alerts (${props.alertCount})`}
              className="relative rounded-lg border border-[var(--st-glass-border)] p-1.5"
            >
              <Bell className="h-3.5 w-3.5" />
              {props.alertCount > 0 && (
                <span className="ml-1 text-[10px] font-bold tabular-nums" style={{ color: "var(--st-accent)" }}>
                  {props.alertCount}
                </span>
              )}
            </button>
            <span className="text-xs px-2.5 py-1 rounded-full border border-[var(--st-glass-border)]" style={{ color: "var(--st-brass)" }}>
              {props.user.full_name} ({props.user.role})
            </span>
          </div>
        </header>

        {showNewProj && (
          <form onSubmit={submitProject} className="st-glass p-3 flex flex-wrap items-center gap-2">
            <input
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Project name (e.g. Skyline Tower)"
              className="rounded-lg border border-[var(--st-glass-border)] px-3 py-1.5 text-xs flex-1 min-w-44"
              style={{ backgroundColor: "var(--st-bg-elevated)" }}
            />
            <input
              value={newLoc}
              onChange={(e) => setNewLoc(e.target.value)}
              placeholder="City / Site location"
              className="rounded-lg border border-[var(--st-glass-border)] px-3 py-1.5 text-xs flex-1 min-w-36"
              style={{ backgroundColor: "var(--st-bg-elevated)" }}
            />
            <button
              type="submit"
              className="rounded-lg px-3 py-1.5 text-xs font-semibold"
              style={{ backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }}
            >
              Create Project
            </button>
          </form>
        )}

        <main className="flex-1 min-w-0">{props.children}</main>
      </div>
    </div>
  );
}
