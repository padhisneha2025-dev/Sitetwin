/// <reference types="vitest/globals" />
import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { toolsApi, type MetaOptions } from '../api/client'
import { ValuationPage } from './PlannerAndValuationPages'

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>('../api/client')
  return {
    ...actual,
    toolsApi: { ...actual.toolsApi, valuation: vi.fn() },
  }
})

const META: MetaOptions = {
  quality_tiers: ['standard'],
  building_types: ['residential'],
  planner_defaults: { area_sqft: 1000, floors: 1, quality_tier: 'standard', building_type: 'residential' },
  weather_activities: ['concrete_pour'],
  valuation_locations: ['Pune'],
  roles: ['site_manager'],
  gantt_horizon_days: 30,
  custom_rate_limits: { min: 100, max: 1000000 },
  config_version: '1.0.0',
}

describe('ValuationPage (A4 empty custom rate & user_supplied labelling)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('starts custom rate empty, requires source + bounds, and renders user_supplied UNCERTAIN result', async () => {
    vi.mocked(toolsApi.valuation)
      .mockResolvedValueOnce({
        status: 'INSUFFICIENT_DATA',
        location: 'Berhampur',
        disclaimer: 'Preliminary',
        finding: {
          id: 'f1',
          module: 'valuation',
          claim: "No rate available for 'Berhampur'; valuation withheld.",
          provenance: 'UNCERTAIN',
          evidence: [],
          assumptions_used: [],
          warnings: [{ code: 'INSUFFICIENT_DATA', message: 'Location not found', severity: 'warning' }],
        },
      })
      .mockResolvedValueOnce({
        status: 'ESTIMATED',
        location: 'Berhampur',
        rate_per_sqft: 4200,
        age_factor: 1,
        low_value: 3780000,
        mid_value: 4200000,
        high_value: 4620000,
        data_source: {
          name: 'Odisha Sub-Registrar Circle Rate',
          is_demo: false,
          rate_status: 'user_supplied',
          effective_date: '2026-12-04',
          retrieved_at: '2026-12-04T00:00:00Z',
        },
        disclaimer: 'Preliminary',
        finding: {
          id: 'f2',
          module: 'valuation',
          claim: 'Estimated 4,200,000.00 INR for 1000 sqft in Berhampur (user_supplied source: Odisha Sub-Registrar Circle Rate)',
          provenance: 'UNCERTAIN',
          evidence: [
            { source_type: 'user_supplied', reference: 'Berhampur', detail: '4200 INR/sqft · user_supplied', timestamp: '2026-12-04T00:00:00Z' },
          ],
          assumptions_used: [],
          warnings: [{ code: 'USER_SUPPLIED_RATE', message: 'Unverified user_supplied rate', severity: 'warning' }],
        },
      })

    render(<ValuationPage meta={META} projectId="p1" defaultLocation="Berhampur" />)

    fireEvent.click(screen.getByRole('button', { name: 'Estimate Valuation' }))
    const rateInput = (await screen.findByPlaceholderText('Enter INR / sq ft')) as HTMLInputElement
    expect(rateInput.value).toBe('')

    const submitCustom = screen.getByRole('button', { name: 'Compute With Custom Rate' })
    expect(submitCustom).toBeDisabled()

    fireEvent.change(rateInput, { target: { value: '4200' } })
    fireEvent.change(screen.getByPlaceholderText(/Local Sub-Registrar/i), {
      target: { value: 'Odisha Sub-Registrar Circle Rate' },
    })
    expect(submitCustom).not.toBeDisabled()
    fireEvent.click(submitCustom)

    await waitFor(() => expect(toolsApi.valuation).toHaveBeenCalledTimes(2))
    expect(screen.getAllByText('user_supplied').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText('UNCERTAIN')).toBeInTheDocument()
    expect(screen.getAllByText(/Odisha Sub-Registrar Circle Rate/i).length).toBeGreaterThanOrEqual(1)
  })
})
