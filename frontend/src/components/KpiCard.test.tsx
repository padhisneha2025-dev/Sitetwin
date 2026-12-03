/// <reference types="vitest/globals" />
import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import KpiCard from './KpiCard'

describe('KpiCard', () => {
  it('shows honest emptyHint when value is null and renders numeric value when provided', () => {
    const { rerender } = render(
      <KpiCard label="Schedule Progress" value={null} emptyHint="No tasks yet." />,
    )
    expect(screen.getByText('No tasks yet.')).toBeInTheDocument()

    rerender(<KpiCard label="Schedule Progress" value={74} unit="%" emptyHint="No tasks yet." status="ok" />)
    expect(screen.getByText('74')).toBeInTheDocument()
    expect(screen.getByText('%')).toBeInTheDocument()
  })
})
