/// <reference types="vitest/globals" />
import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { toolsApi, workspaceApi } from '../api/client'
import { DailyPage } from './WeatherAndChatPages'

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>('../api/client')
  return {
    ...actual,
    workspaceApi: { ...actual.workspaceApi, listTasks: vi.fn() },
    toolsApi: { ...actual.toolsApi, daily: vi.fn() },
  }
})

describe('DailyPage (A1 single source of truth)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('clears empty error on adding a task and runs check with manual tasks', async () => {
    vi.mocked(workspaceApi.listTasks).mockResolvedValue([])
    vi.mocked(toolsApi.daily).mockResolvedValue({
      ready_tasks: ['T1'],
      blocked_tasks: [],
      task_details: [{ id: 'T1', name: 'slab pour', status: 'ready', missing_deps: [], shortages: {} }],
      ai_summary: 'T1 is ready.',
      rule_finding: {
        id: 'f1',
        module: 'daily_assistant',
        claim: '1 ready, 0 blocked task(s).',
        provenance: 'CALCULATED',
        evidence: [],
        assumptions_used: [],
        warnings: [],
      },
      summary_finding: null,
    })

    render(<DailyPage projectId="proj-1" />)

    const aiToggle = screen.getByLabelText(/AI Briefing/i) as HTMLInputElement
    expect(aiToggle.checked).toBe(false)

    fireEvent.click(screen.getByRole('button', { name: 'Run Check' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Add at least one task')

    fireEvent.change(screen.getByPlaceholderText(/Add task to check/i), { target: { value: 'slab pour' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add Task' }))

    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByText(/Task source: Added on Daily Site Assistant \(1\)/i)).toBeInTheDocument()
    expect(screen.getByText('T1')).toBeInTheDocument()
    expect(screen.getByText('workers: 4')).toBeInTheDocument()
    expect(document.querySelector('pre')).toBeNull()

    fireEvent.click(screen.getByRole('button', { name: 'Run Check' }))
    await waitFor(() => expect(toolsApi.daily).toHaveBeenCalledTimes(1))
    expect(toolsApi.daily).toHaveBeenCalledWith(expect.objectContaining({ include_ai_summary: false }), 'proj-1')
    expect(screen.getByText(/Readiness & Resource Gaps/i)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Remove slab pour' }))
    expect(screen.getByText(/Task source: No tasks loaded yet/i)).toBeInTheDocument()
  })

  it('loads Gantt schedule UUID tasks and runs check from Gantt source', async () => {
    const ganttId = '11111111-2222-4333-8444-555555555555'
    vi.mocked(workspaceApi.listTasks).mockResolvedValue([
      {
        id: ganttId,
        project_id: 'proj-2',
        name: 'Footing Pour',
        start_day: 0,
        duration_days: 2,
        percent_complete: 0,
        depends_on: [],
        required_resources: { workers: 4 },
        conflicts: [],
        updated_at: '2026-12-04T00:00:00Z',
      },
    ])
    vi.mocked(toolsApi.daily).mockResolvedValue({
      ready_tasks: [ganttId],
      blocked_tasks: [],
      task_details: [{ id: ganttId, name: 'Footing Pour', status: 'ready', missing_deps: [], shortages: {} }],
      ai_summary: 'Footing Pour is ready.',
      rule_finding: {
        id: 'f2',
        module: 'daily_assistant',
        claim: '1 ready, 0 blocked task(s).',
        provenance: 'CALCULATED',
        evidence: [],
        assumptions_used: [],
        warnings: [],
      },
      summary_finding: null,
    })

    render(<DailyPage projectId="proj-2" />)

    await waitFor(() => expect(screen.getByText(/Task source: Project Schedule \(Gantt\) \(1\)/i)).toBeInTheDocument())
    fireEvent.click(screen.getByRole('button', { name: 'Run Check' }))
    await waitFor(() => expect(toolsApi.daily).toHaveBeenCalledWith(expect.objectContaining({ tasks: [expect.objectContaining({ id: ganttId, name: 'Footing Pour' })] }), 'proj-2'))
    expect(screen.getAllByText('Footing Pour').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText('READY')).toBeInTheDocument()
  })

  it('C2: supports custom project resource types and rejects duplicate Task IDs', () => {
    vi.mocked(workspaceApi.listTasks).mockResolvedValue([])
    render(<DailyPage />)

    fireEvent.change(screen.getByPlaceholderText(/Resource \(e\.g\. crane, masons\)/i), { target: { value: 'crane' } })
    fireEvent.change(screen.getByLabelText('Resource quantity'), { target: { value: '1' } })
    fireEvent.click(screen.getByRole('button', { name: '+ Resource' }))
    expect(screen.getByLabelText('Available crane')).toBeInTheDocument()

    fireEvent.change(screen.getByPlaceholderText(/^T1$/i), { target: { value: 'T_DUP' } })
    fireEvent.change(screen.getByPlaceholderText(/Add task to check/i), { target: { value: 'Rigging' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add Task' }))

    fireEvent.change(screen.getByPlaceholderText(/^T2$/i), { target: { value: 'T_DUP' } })
    fireEvent.change(screen.getByPlaceholderText(/Add task to check/i), { target: { value: 'Lift' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add Task' }))

    expect(screen.getByRole('alert')).toHaveTextContent('Duplicate Task ID detected: "T_DUP"')
  })
})
