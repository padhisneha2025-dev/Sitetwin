import type React from "react";
import { useEffect, useRef, useState } from "react";
import { Bell, Eye, LogOut, Menu, Moon, Plus, Sun, X } from "lucide-react";
import type { ProjectOut, UserPublic } from "../api/client";
import { validateSafeLabel } from "../utils/validation";
import { NAV_ITEMS, type NavKey } from "./nav";

export interface AlertItem {
  id: string;
  source: string;
  summary: string;
  nav: NavKey;
}

interface AppShellProps {
  user: UserPublic;
  activeNav: NavKey;
  onSelectNav: (nav: NavKey) => void;
  projects: ProjectOut[];
  activeProjectId: string;
  onSelectProject: (id: string) => void;
  onCreateProject: (name: string, location: string) => Promise<void>;
  alertCount: number;
  alerts?: AlertItem[];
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [alertsOpen, setAlertsOpen] = useState(false);
  const [showNewProj, setShowNewProj] = useState(false);
  const [newName, setNewName] = useState("");
  const [newLoc, setNewLoc] = useState("");
  const [projErr, setProjErr] = useState<string | null>(null);
  const alertsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      if (alertsRef.current && !alertsRef.current.contains(e.target as Node)) {
        setAlertsOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setAlertsOpen(false);
        setMobileMenuOpen(false);
      }
    };
    document.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const submitProject = async (e: React.FormEvent) => {
    e.preventDefault();
    const nameErr = validateSafeLabel(newName, "Project name");
    if (nameErr) {
      setProjErr(nameErr);
      return;
    }
    const locErr = validateSafeLabel(newLoc, "Site location");
    if (locErr) {
      setProjErr(locErr);
      return;
    }
    setProjErr(null);
    try {
      await props.onCreateProject(newName.trim(), newLoc.trim());
      setNewName("");
      setNewLoc("");
      setShowNewProj(false);
    } catch (err) {
      setProjErr(err instanceof Error ? err.message : "Failed to create project");
    }
  };

  const navContent = (isMobile: boolean) => (
    <>
      <div className="space-y-4">
        <div className="flex items-center justify-between px-1">
          {(!collapsed || isMobile) && (
            <div className="flex items-center gap-2">
              <img src="/brand/sitetwin-mark.svg" alt="SiteTwin logo" className="h-7 w-7 rounded-md shrink-0" />
              <span className="font-semibold tracking-tight text-sm">SiteTwin</span>
            </div>
          )}
          <button
            type="button"
            onClick={() => (isMobile ? setMobileMenuOpen(false) : setCollapsed((c) => !c))}
            aria-label={isMobile ? "Close navigation menu" : collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="rounded-lg p-2 min-h-[44px] min-w-[44px] flex items-center justify-center hover:bg-white/5"
          >
            {isMobile ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        <nav aria-label={isMobile ? "Mobile workspace navigation" : "Workspace navigation"} className="space-y-1">
          {NAV_ITEMS.map(({ key, label, icon: Icon }) => {
            const active = props.activeNav === key;
            return (
              <button
                key={key}
                type="button"
                title={label}
                onClick={() => {
                  props.onSelectNav(key);
                  if (isMobile) setMobileMenuOpen(false);
                }}
                className="w-full flex items-center gap-2.5 rounded-lg px-2.5 py-2 min-h-[44px] text-xs font-medium transition-all"
                style={
                  active
                    ? { backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }
                    : { color: "var(--st-text-muted)" }
                }
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {(!collapsed || isMobile) && <span className="truncate">{label}</span>}
              </button>
            );
          })}
        </nav>
      </div>

      <button
        type="button"
        onClick={props.onSignOut}
        title="Sign out"
        className="flex items-center gap-2 rounded-lg px-2.5 py-2 min-h-[44px] text-xs font-medium hover:bg-white/5"
        style={{ color: "var(--st-text-muted)" }}
      >
        <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
        {(!collapsed || isMobile) && <span>Sign Out</span>}
      </button>
    </>
  );

  const alerts = props.alerts ?? [];

  return (
    <div className="min-h-screen flex overflow-x-hidden">
      <aside
        className={`hidden md:flex st-glass m-3 mr-0 flex-col justify-between p-3 transition-all duration-200 ${collapsed ? "w-16" : "w-60"}`}
      >
        {navContent(false)}
      </aside>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="fixed inset-0 bg-black/60" onClick={() => setMobileMenuOpen(false)} aria-hidden="true" />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full overflow-y-auto st-glass rounded-none flex flex-col justify-between p-4" style={{ backgroundColor: "var(--st-surface-solid)" }}>
            {navContent(true)}
          </aside>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0 p-2 sm:p-3 gap-3">
        <header className="st-glass relative z-20 px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="md:hidden rounded-lg border border-[var(--st-glass-border)] p-2 min-h-[44px] min-w-[44px] flex items-center justify-center"
            >
              <Menu className="h-4 w-4" />
            </button>
            <label htmlFor="project-switcher" className="hidden sm:inline text-[11px] uppercase tracking-wider" style={{ color: "var(--st-text-muted)" }}>
              Project
            </label>
            <select
              id="project-switcher"
              value={props.activeProjectId}
              onChange={(e) => props.onSelectProject(e.target.value)}
              className="rounded-lg border border-[var(--st-glass-border)] px-2.5 py-2 min-h-[44px] text-xs max-w-[180px] sm:max-w-xs"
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
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--st-glass-border)] px-2.5 py-2 min-h-[44px] text-xs hover:border-[var(--st-accent)]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" /> New
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={props.onOpenPalette}
              className="hidden sm:inline-flex items-center rounded-lg border border-[var(--st-glass-border)] px-2.5 py-2 min-h-[44px] text-xs"
              style={{ color: "var(--st-text-muted)" }}
            >
              Ctrl+K
            </button>
            <button
              type="button"
              onClick={props.onToggleTransparency}
              aria-label="Toggle reduce transparency"
              title={props.reduceTransparency ? "Restore frosted glass" : "Reduce transparency"}
              className="rounded-lg border border-[var(--st-glass-border)] p-2 min-h-[44px] min-w-[44px] flex items-center justify-center"
            >
              <Eye className="h-3.5 w-3.5" style={{ color: props.reduceTransparency ? "var(--st-accent)" : "var(--st-text-muted)" }} />
            </button>
            <button
              type="button"
              onClick={props.onToggleTheme}
              aria-label="Toggle theme"
              className="rounded-lg border border-[var(--st-glass-border)] p-2 min-h-[44px] min-w-[44px] flex items-center justify-center"
            >
              {props.theme === "dark" ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            </button>

            <div className="relative" ref={alertsRef}>
              <button
                type="button"
                onClick={() => setAlertsOpen((o) => !o)}
                aria-expanded={alertsOpen}
                aria-label={`Project alerts (${props.alertCount})`}
                className="relative rounded-lg border border-[var(--st-glass-border)] px-2.5 py-2 min-h-[44px] inline-flex items-center gap-1"
              >
                <Bell className="h-3.5 w-3.5" />
                {props.alertCount > 0 && (
                  <span className="text-[11px] font-bold tabular-nums" style={{ color: "var(--st-accent)" }}>
                    {props.alertCount}
                  </span>
                )}
              </button>
              {alertsOpen && (
                <div
                  role="dialog"
                  aria-label="Active project alerts"
                  className="absolute right-0 mt-2 w-72 sm:w-80 z-50 rounded-xl border border-[var(--st-glass-border)] p-3 shadow-2xl text-xs space-y-2"
                  style={{ backgroundColor: "var(--st-surface-solid)" }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">Project Alerts ({props.alertCount})</span>
                    <button type="button" onClick={() => setAlertsOpen(false)} aria-label="Close alerts" className="p-1">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="text-[11px]" style={{ color: "var(--st-text-muted)" }}>
                    Count = uncertain findings + active schedule conflicts for this project.
                  </p>
                  {alerts.length === 0 ? (
                    <p className="text-[11px] italic" style={{ color: "var(--st-ok)" }}>
                      No unresolved alerts right now.
                    </p>
                  ) : (
                    <ul className="space-y-1.5 max-h-56 overflow-y-auto">
                      {alerts.map((a) => (
                        <li key={a.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setAlertsOpen(false);
                              props.onSelectNav(a.nav);
                            }}
                            className="w-full text-left rounded-lg border border-[var(--st-glass-border)] p-2 hover:border-[var(--st-accent)] space-y-0.5"
                            style={{ backgroundColor: "var(--st-bg-elevated)" }}
                          >
                            <span className="text-[10px] font-semibold uppercase" style={{ color: "var(--st-warn)" }}>
                              {a.source}
                            </span>
                            <p className="line-clamp-2 text-[11px]" style={{ color: "var(--st-text)" }}>
                              {a.summary}
                            </p>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            <span className="hidden lg:inline-block text-xs px-2.5 py-1 rounded-full border border-[var(--st-glass-border)]" style={{ color: "var(--st-brass)" }}>
              {props.user.full_name} ({props.user.role})
            </span>
          </div>
        </header>

        {showNewProj && (
          <form onSubmit={submitProject} className="st-glass p-3 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value);
                  setProjErr(null);
                }}
                placeholder="Project name (e.g. Skyline Tower)"
                spellCheck={false}
                className="rounded-lg border border-[var(--st-glass-border)] px-3 py-2 min-h-[44px] text-xs flex-1 min-w-44"
                style={{ backgroundColor: "var(--st-bg-elevated)" }}
              />
              <input
                value={newLoc}
                onChange={(e) => {
                  setNewLoc(e.target.value);
                  setProjErr(null);
                }}
                placeholder="Site city (e.g. Pune)"
                spellCheck={false}
                autoCorrect="off"
                className="rounded-lg border border-[var(--st-glass-border)] px-3 py-2 min-h-[44px] text-xs flex-1 min-w-36"
                style={{ backgroundColor: "var(--st-bg-elevated)" }}
              />
              <button
                type="submit"
                className="rounded-lg px-4 py-2 min-h-[44px] text-xs font-semibold"
                style={{ backgroundColor: "var(--st-accent)", color: "var(--st-on-accent)" }}
              >
                Create Project
              </button>
            </div>
            {projErr && (
              <p role="alert" className="text-xs" style={{ color: "var(--st-danger)" }}>
                {projErr}
              </p>
            )}
          </form>
        )}

        <main className="flex-1 min-w-0">{props.children}</main>
      </div>
    </div>
  );
}
