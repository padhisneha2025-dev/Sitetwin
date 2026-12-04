/// <reference types="vitest/globals" />
import '@testing-library/jest-dom/vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { workspaceApi } from '../api/client'
import { LocationSearchInput } from './LocationSearchInput'

vi.mock('../api/client', async () => {
  const actual = await vi.importActual<typeof import('../api/client')>('../api/client')
  return {
    ...actual,
    workspaceApi: { ...actual.workspaceApi, searchLocations: vi.fn() },
  }
})

describe('LocationSearchInput (A2 combobox & close behavior)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('closes dropdown on selection, Escape, outside click, blur, and supports keyboard nav', async () => {
    const onChange = vi.fn()
    vi.mocked(workspaceApi.searchLocations).mockResolvedValue([
      {
        name: 'Pune',
        country: 'India',
        hierarchy_path: 'Pune, Pune, Maharashtra, India',
        latitude: 18.52,
        longitude: 73.86,
        has_rate: true,
        rate_status: 'Rated',
        rate_per_sqft: 8200,
      },
      {
        name: 'Berhampur',
        country: 'India',
        hierarchy_path: 'Berhampur, Ganjam, Odisha, India',
        latitude: 19.31,
        longitude: 84.79,
        has_rate: false,
        rate_status: 'No rate data',
        rate_per_sqft: null,
      },
    ])

    render(<LocationSearchInput value="" onChange={onChange} label="City / Location" />)
    const input = screen.getByRole('combobox', { name: /City \/ Location/i })
    expect(input).toHaveAttribute('aria-expanded', 'false')

    fireEvent.change(input, { target: { value: 'Be' } })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(220)
    })

    expect(input).toHaveAttribute('aria-expanded', 'true')
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    expect(screen.getByText('Berhampur, Ganjam, Odisha, India')).toBeInTheDocument()
    expect(screen.getByText('No rate data')).toBeInTheDocument()

    // Keyboard ArrowDown -> Enter picks second option ('Berhampur') cleanly and closes listbox
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    const options = screen.getAllByRole('option')
    expect(options[1]).toHaveAttribute('aria-selected', 'true')

    fireEvent.keyDown(input, { key: 'Enter' })
    expect(onChange).toHaveBeenLastCalledWith('Berhampur')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
    expect(input).toHaveAttribute('aria-expanded', 'false')

    // Re-open -> Escape closes
    fireEvent.change(input, { target: { value: 'Pun' } })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(220)
    })
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    fireEvent.keyDown(input, { key: 'Escape' })
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()

    // Re-focus -> outside pointerDown closes
    fireEvent.focus(input)
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    fireEvent.pointerDown(document.body)
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()

    // Re-focus -> blur outside closes
    fireEvent.focus(input)
    expect(screen.getByRole('listbox')).toBeInTheDocument()
    fireEvent.blur(input, { relatedTarget: document.body })
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()

    // Re-focus -> click option closes dropdown
    fireEvent.focus(input)
    fireEvent.click(screen.getByText('Pune, Pune, Maharashtra, India'))
    expect(onChange).toHaveBeenLastCalledWith('Pune')
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('ignores stale in-flight response after selection', async () => {
    let resolveSlow!: (rows: { name: string; country: string; has_rate: boolean; rate_per_sqft: number | null }[]) => void
    const slowPromise = new Promise<{ name: string; country: string; has_rate: boolean; rate_per_sqft: number | null }[]>((r) => {
      resolveSlow = r
    })
    vi.mocked(workspaceApi.searchLocations)
      .mockResolvedValueOnce([{ name: 'Pune', country: 'India', hierarchy_path: 'Pune, Pune, Maharashtra, India', has_rate: true, rate_status: 'Rated', rate_per_sqft: 8200 }])
      .mockReturnValueOnce(slowPromise)

    const onChange = vi.fn()
    render(<LocationSearchInput value="" onChange={onChange} />)
    const input = screen.getByRole('combobox')

    fireEvent.change(input, { target: { value: 'Pun' } })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(220)
    })
    expect(screen.getByRole('listbox')).toBeInTheDocument()

    // Trigger second slow request while user clicks Pune from first list
    fireEvent.change(input, { target: { value: 'Pune' } })
    await act(async () => {
      await vi.advanceTimersByTimeAsync(220)
    })
    fireEvent.click(screen.getByText('Pune, Pune, Maharashtra, India'))
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()

    // Late response settles AFTER selection — dropdown must stay closed
    await act(async () => {
      resolveSlow([{ name: 'Pune, Maharashtra', country: 'India', has_rate: false, rate_per_sqft: null }])
      await Promise.resolve()
    })
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })
})
