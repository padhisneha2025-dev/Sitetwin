import { useCallback, useEffect, useState } from 'react'
import './App.css'
import {
  authApi,
  clearWorkspaceCache,
  metaApi,
  projectsApi,
  setAccessToken,
  setOnSessionExpired,
  subscribeWorkspaceCache,
  workspaceApi,
  type MetaOptions,
  type ProjectOut,
  type TokenResponse,
  type UserPublic,
} from './api/client'
import { AppShell, type AlertItem } from './components/AppShell'
import { NAV_ITEMS, type NavKey } from './components/nav'
import { CommandPalette } from './components/CommandPalette'
import GlassPanel from './components/GlassPanel'
import { DashboardPage } from './pages/DashboardPage'
import { GanttPage, RiskLedgerPage, SettingsAdminPage } from './pages/GanttAndAdminPages'
import { LoginPage } from './pages/LoginPage'
import { PlannerPage, ValuationPage } from './pages/PlannerAndValuationPages'
import { CrackPage, SafetyPage } from './pages/VisionWorkspacePages'
import { ChatbotPage, DailyPage, WeatherPage } from './pages/WeatherAndChatPages'
import { configureFormatting, formatFindingClaim } from './utils/format'

function App() {
  const [user, setUser] = useState<UserPublic | null>(null)
  const [booting, setBooting] = useState(true)
  const [googleConfigured, setGoogleConfigured] = useState(false)
  const [projects, setProjects] = useState<ProjectOut[]>([])
  const [activeProjectId, setActiveProjectId] = useState('')
  const [meta, setMeta] = useState<MetaOptions | null>(null)
  const [activeNav, setActiveNav] = useState<NavKey>('dashboard')
  const [theme, setTheme] = useState<'dark' | 'light'>('dark')
  const [reduceTransparency, setReduceTransparency] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [alertCount, setAlertCount] = useState(0)
  const [alerts, setAlerts] = useState<AlertItem[]>([])
  const [cacheEpoch, setCacheEpoch] = useState(0)

  useEffect(() => {
    setOnSessionExpired(() => {
      setUser(null)
      setProjects([])
      setActiveProjectId('')
      setMeta(null)
    })
    return () => setOnSessionExpired(null)
  }, [])

  useEffect(() => subscribeWorkspaceCache(() => setCacheEpoch((n) => n + 1)), [])

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme)
  }, [theme])

  useEffect(() => {
    document.documentElement.setAttribute('data-reduce-transparency', String(reduceTransparency))
  }, [reduceTransparency])

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setPaletteOpen((prev) => !prev)
      } else if (e.key === 'Escape') {
        setPaletteOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const loadWorkspace = useCallback(async () => {
    const [projList, opts] = await Promise.all([projectsApi.list(), metaApi.options()])
    configureFormatting(opts.formatting)
    setProjects(projList)
    setMeta(opts)
    setActiveProjectId((prev) => (projList.some((p) => p.id === prev) ? prev : (projList[0]?.id ?? '')))
  }, [])

  useEffect(() => {
    let active = true
    Promise.all([authApi.refreshSession(), authApi.googleStatus()])
      .then(async ([session, google]) => {
        if (!active) return
        setGoogleConfigured(google.configured)
        if (session) {
          setAccessToken(session.access_token)
          setUser(session.user)
          await loadWorkspace()
        }
      })
      .finally(() => active && setBooting(false))
    return () => {
      active = false
    }
  }, [loadWorkspace])

  useEffect(() => {
    if (!activeProjectId) return
    let active = true
    Promise.all([workspaceApi.summary(activeProjectId), workspaceApi.listTasks(activeProjectId).catch(() => [])])
      .then(([s, taskRows]) => {
        if (!active) return
        setAlertCount(s.uncertain_count + s.conflict_count)
        const uncertainAlerts: AlertItem[] = s.recent_findings
          .filter((f) => f.provenance === 'UNCERTAIN')
          .map((f) => ({
            id: f.id,
            source: `${f.module} · UNCERTAIN`,
            summary: formatFindingClaim(f.claim),
            nav: 'risk',
          }))
        const conflictAlerts: AlertItem[] = taskRows.flatMap((t) =>
          t.conflicts.map((c, idx) => ({
            id: `${t.id}-conf-${idx}`,
            source: `schedule · ${t.name}`,
            summary: c,
            nav: 'gantt' as NavKey,
          })),
        )
        setAlerts([...conflictAlerts, ...uncertainAlerts])
      })
      .catch(() => {
        if (!active) return
        setAlertCount(0)
        setAlerts([])
      })
    return () => {
      active = false
    }
  }, [activeProjectId, cacheEpoch])

  const handleAuthSuccess = async (data: TokenResponse) => {
    setAccessToken(data.access_token)
    setUser(data.user)
    await loadWorkspace()
  }

  const handleCreateProject = async (name: string, location: string) => {
    const created = await projectsApi.create(name, location)
    setProjects((prev) => [created, ...prev])
    setActiveProjectId(created.id)
  }

  const handleSignOut = async () => {
    await authApi.logout()
    clearWorkspaceCache()
    setUser(null)
    setProjects([])
    setActiveProjectId('')
    setMeta(null)
  }

  if (booting) {
    return (
      <main className="min-h-screen flex items-center justify-center p-6">
        <p className="text-sm" style={{ color: 'var(--st-text-muted)' }}>
          Restoring SiteTwin Control Room...
        </p>
      </main>
    )
  }

  if (!user) {
    return <LoginPage onAuthSuccess={handleAuthSuccess} googleConfigured={googleConfigured} />
  }

  const activeProject = projects.find((p) => p.id === activeProjectId) ?? null
  const paletteItems = [
    ...NAV_ITEMS.map((item) => ({
      id: `nav-${item.key}`,
      label: item.label,
      category: 'Tool',
      onSelect: () => setActiveNav(item.key),
    })),
    ...projects.map((p) => ({
      id: `proj-${p.id}`,
      label: `${p.name} (${p.location})`,
      category: 'Project',
      onSelect: () => setActiveProjectId(p.id),
    })),
  ]

  return (
    <>
      <AppShell
        user={user}
        activeNav={activeNav}
        onSelectNav={setActiveNav}
        projects={projects}
        activeProjectId={activeProjectId}
        onSelectProject={setActiveProjectId}
        onCreateProject={handleCreateProject}
        alertCount={activeProjectId ? alertCount : 0}
        alerts={activeProjectId ? alerts : []}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        reduceTransparency={reduceTransparency}
        onToggleTransparency={() => setReduceTransparency((r) => !r)}
        onOpenPalette={() => setPaletteOpen(true)}
        onSignOut={handleSignOut}
      >
        {activeNav === 'dashboard' && (
          <DashboardPage
            project={activeProject}
            onNavigate={setActiveNav}
            onCreateProjectPrompt={handleCreateProject}
          />
        )}
        {activeNav === 'planner' && meta && <PlannerPage meta={meta} projectId={activeProject?.id} />}
        {activeNav === 'valuation' && meta && <ValuationPage meta={meta} projectId={activeProject?.id} defaultLocation={activeProject?.location ?? ''} />}
        {activeNav === 'weather' && meta && <WeatherPage meta={meta} projectId={activeProject?.id} defaultLocation={activeProject?.location ?? ''} />}
        {activeNav === 'crack' && <CrackPage projectId={activeProject?.id} />}
        {activeNav === 'safety' && <SafetyPage projectId={activeProject?.id} />}
        {activeNav === 'daily' && <DailyPage projectId={activeProject?.id} />}
        {activeNav === 'chat' && <ChatbotPage projectId={activeProject?.id} />}
        {activeNav === 'gantt' && meta && (
          activeProject ? (
            <GanttPage projectId={activeProject.id} horizonDays={meta.gantt_horizon_days} />
          ) : (
            <GlassPanel title="Gantt Schedule" subtitle="Select or create a project first">
              <p className="text-xs" style={{ color: 'var(--st-text-muted)' }}>Create a project in Dashboard or the top bar to manage schedule tasks.</p>
            </GlassPanel>
          )
        )}
        {activeNav === 'risk' && <RiskLedgerPage projectId={activeProject?.id} />}
        {activeNav === 'settings' && meta && <SettingsAdminPage user={user} meta={meta} />}
      </AppShell>
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} items={paletteItems} />
    </>
  )
}

export default App
