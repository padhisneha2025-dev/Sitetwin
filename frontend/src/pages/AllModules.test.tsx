/// <reference types="vitest/globals" />
import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { toolsApi, type MetaOptions } from '../api/client'
import { AppShell } from '../components/AppShell'
import { NAV_ITEMS } from '../components/nav'
import { DashboardPage } from './DashboardPage'
import { PlannerPage } from './PlannerAndValuationPages'
import { CrackPage, SafetyPage } from './VisionWorkspacePages'
import { ChatbotPage, WeatherPage } from './WeatherAndChatPages'

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>('../api/client')
  return {
    ...actual,
    toolsApi: {
      ...actual.toolsApi,
      planner: vi.fn(),
      weather: vi.fn(),
      crack: vi.fn(),
      safety: vi.fn(),
      chat: vi.fn(),
    },
    workspaceApi: {
      ...actual.workspaceApi,
      summary: vi.fn().mockResolvedValue({
        project_id: 'p1',
        findings_count: 2,
        uncertain_count: 1,
        task_count: 1,
        avg_task_progress: 50,
        conflict_count: 1,
        latest_plan_claim: 'Estimated 2100000 INR for 1000 sqft (standard)',
        latest_weather_claim: 'Pune GO',
        recent_findings: [
          {
            id: 'f-risk',
            module: 'valuation',
            claim: 'Estimated 5000000 INR for 1000 sqft in Berhampur',
            provenance: 'UNCERTAIN',
            evidence: [],
            assumptions_used: [],
            warnings: [{ code: 'USER_SUPPLIED_RATE', message: 'Unverified rate', severity: 'warning' }],
          },
        ],
      }),
    },
  }
})

const SAMPLE_META: MetaOptions = {
  quality_tiers: ['standard', 'premium'],
  building_types: ['residential', 'commercial'],
  planner_defaults: { area_sqft: 1000, floors: 1, quality_tier: 'standard', building_type: 'residential' },
  weather_activities: ['concrete_pour', 'crane_lift'],
  valuation_locations: ['Pune'],
  roles: ['admin', 'site_manager', 'viewer'],
  gantt_horizon_days: 30,
  custom_rate_limits: { min: 100, max: 1000000 },
  formatting: { locale: 'en-IN', currency: 'INR', maximum_fraction_digits: 2 },
  config_version: '1.0.0',
}

describe('B4 Chatbot, C1/C3/C4/C5 & Full Module Coverage', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('B4: Chatbot renders header disclaimer, subtle AI tag, fallback warning, and hides large AI_PREDICTED badge', async () => {
    vi.mocked(toolsApi.chat)
      .mockResolvedValueOnce({
        reply: 'M20 concrete typically cures for 7 to 14 days.',
        trimmed_history_count: 0,
        disclaimer: 'General info',
        finding: {
          id: 'c1',
          module: 'chatbot',
          claim: 'M20 reply',
          provenance: 'AI_PREDICTED',
          evidence: [{ source_type: 'llm_general', reference: 'gemini', detail: 'ok', timestamp: '2026-12-04T00:00:00Z' }],
          assumptions_used: [],
          confidence: 0.9,
          warnings: [],
        },
      })
      .mockResolvedValueOnce({
        reply: 'Assistant temporarily unavailable.',
        trimmed_history_count: 2,
        disclaimer: 'General info',
        finding: {
          id: 'c2',
          module: 'chatbot',
          claim: 'Fallback',
          provenance: 'UNCERTAIN',
          evidence: [],
          assumptions_used: [],
          warnings: [{ code: 'AI_UPSTREAM_ERROR', message: 'Timeout', severity: 'warning' }],
        },
      })

    render(<ChatbotPage projectId="p1" />)
    expect(screen.getByText('General construction information, not verified project data.')).toBeInTheDocument()

    const input = screen.getByPlaceholderText(/Ask a construction question/i)
    fireEvent.change(input, { target: { value: 'M20 curing?' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))

    await waitFor(() => expect(screen.getByText(/7 to 14 days/i)).toBeInTheDocument())
    expect(screen.getByTitle('AI-generated, may be wrong')).toHaveTextContent('AI')
    expect(screen.queryByText('AI_PREDICTED')).not.toBeInTheDocument()
    expect(screen.queryByText(/0\.9/)).not.toBeInTheDocument()

    fireEvent.change(input, { target: { value: 'Follow-up' } })
    fireEvent.click(screen.getByRole('button', { name: 'Send' }))
    await waitFor(() => expect(screen.getByText('Provider fallback used')).toBeInTheDocument())
  })

  it('C3/C4/C5: Dashboard shows Risk Summary, Recent Activity, Indian INR numbers; AppShell bell popover & semicolon validation', async () => {
    expect(NAV_ITEMS.map((n) => n.label)).toContain('Risk Register')
    expect(NAV_ITEMS.map((n) => n.label)).toContain('Schedule (Gantt)')

    render(
      <DashboardPage
        project={{ id: 'p1', name: 'Skyline', location: 'Pune', stage: 'planning', owner_id: 'u1', created_at: '2026-12-04' }}
        onNavigate={vi.fn()}
        onCreateProjectPrompt={vi.fn()}
      />,
    )

    await waitFor(() => expect(screen.getByText('Risk Summary')).toBeInTheDocument())
    expect(screen.getByText('Recent Activity')).toBeInTheDocument()
    expect(screen.getByText(/21,00,000 INR/)).toBeInTheDocument()
    expect(screen.getAllByText(/50,00,000 INR/).length).toBeGreaterThanOrEqual(1)

    const onCreate = vi.fn()
    render(
      <AppShell
        user={{ id: 'u1', email: 's@site.com', full_name: 'Sneha', role: 'site_manager', is_active: true, created_at: '2026-12-04' }}
        activeNav="dashboard"
        onSelectNav={vi.fn()}
        projects={[]}
        activeProjectId=""
        onSelectProject={vi.fn()}
        onCreateProject={onCreate}
        alertCount={2}
        alerts={[{ id: 'a1', source: 'schedule · Slab', summary: 'Starts before dependency ends', nav: 'gantt' }]}
        theme="dark"
        onToggleTheme={vi.fn()}
        reduceTransparency={false}
        onToggleTransparency={vi.fn()}
        onOpenPalette={vi.fn()}
        onSignOut={vi.fn()}
      >
        <div>Body</div>
      </AppShell>,
    )

    fireEvent.click(screen.getByRole('button', { name: /Project alerts \(2\)/i }))
    expect(screen.getByRole('dialog', { name: 'Active project alerts' })).toBeInTheDocument()
    expect(screen.getByText('Starts before dependency ends')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /New/i }))
    fireEvent.change(screen.getByPlaceholderText(/Project name/i), { target: { value: 'Bad; Name' } })
    fireEvent.change(screen.getByPlaceholderText(/Site city/i), { target: { value: 'Pune' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create Project' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/disallowed characters/i)
    expect(onCreate).not.toHaveBeenCalled()
  })

  it('Planner, Weather, Crack, and Safety pages submit and format results cleanly', async () => {
    vi.mocked(toolsApi.planner).mockResolvedValue({
      total_built_up_sqft: 1000,
      cement_bags: 400,
      steel_kg: 4000,
      sand_cft: 1800,
      aggregate_cft: 1350,
      estimated_cost_inr: 2100000,
      disclaimer: 'Preliminary only',
      finding: { id: 'pf', module: 'planner', claim: 'Estimated 2100000 INR', provenance: 'CALCULATED', evidence: [], assumptions_used: [], warnings: [] },
    })
    render(<PlannerPage meta={SAMPLE_META} projectId="p1" />)
    fireEvent.click(screen.getByRole('button', { name: 'Calculate Plan' }))
    await waitFor(() => expect(screen.getByText('21,00,000')).toBeInTheDocument())

    vi.mocked(toolsApi.weather).mockResolvedValue({
      activity: 'concrete_pour',
      decision: 'GO',
      reasons: ['Within limits'],
      observation: { resolved_location: 'Pune, India', temperature_c: 28, wind_kmh: 10, rain_mm: 0, observed_at: '2026-12-04T06:00', age_minutes: 5 },
      data_source: { name: 'Open-Meteo', is_demo: false, effective_date: '2026-12-04', retrieved_at: '2026-12-04T06:05' },
      external_finding: { id: 'we', module: 'weather', claim: 'Obs', provenance: 'EXTERNAL', evidence: [], assumptions_used: [], warnings: [] },
      rule_finding: { id: 'wr', module: 'weather', claim: 'concrete_pour: GO', provenance: 'CALCULATED', evidence: [], assumptions_used: [], warnings: [] },
    })
    render(<WeatherPage meta={SAMPLE_META} projectId="p1" defaultLocation="Pune" />)
    fireEvent.click(screen.getByRole('button', { name: 'Evaluate Site Weather' }))
    await waitFor(() => expect(screen.getByText('Decision: GO')).toBeInTheDocument())

    vi.mocked(toolsApi.crack).mockResolvedValue({
      region_count: 1,
      regions: [{ x: 10, y: 12, w: 30, h: 4, area_px: 120 }],
      overlay_png_base64: 'AA==',
      disclaimer: 'Not structural safety',
      finding: { id: 'cf', module: 'crack', claim: '1 region', provenance: 'OBSERVED', evidence: [], assumptions_used: [], warnings: [] },
    })
    render(<CrackPage projectId="p1" />)
    const crackInput = screen.getByLabelText('Upload surface crack photo')
    fireEvent.change(crackInput, { target: { files: [new File(['png'], 'wall.png', { type: 'image/png' })] } })
    fireEvent.click(screen.getByRole('button', { name: /Analyze wall\.png/i }))
    await waitFor(() => expect(screen.getByText('Detected Regions (1)')).toBeInTheDocument())

    vi.mocked(toolsApi.safety).mockResolvedValue({
      image_clarity: 'clear',
      summary: 'No major hazard',
      observations: [],
      findings: [{ id: 'sf', module: 'safety', claim: '[LOW] Tidy site', provenance: 'AI_PREDICTED', evidence: [{ source_type: 'image_region', reference: 'center', detail: 'ok', timestamp: '2026-12-04' }], assumptions_used: [], warnings: [] }],
      disclaimer: 'AI screening only',
    })
    render(<SafetyPage projectId="p1" />)
    const safetyInput = screen.getByLabelText('Upload site safety photo')
    fireEvent.change(safetyInput, { target: { files: [new File(['png'], 'site.png', { type: 'image/png' })] } })
    fireEvent.click(screen.getByRole('button', { name: 'Run Safety Screen' }))
    await waitFor(() => expect(screen.getByText('Verified Observations Log')).toBeInTheDocument())
  })
})
