/// <reference types="vitest/globals" />
import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import GlassPanel from './GlassPanel'

describe('GlassPanel', () => {
  it('renders title, subtitle, and children', () => {
    render(
      <GlassPanel title="Site Metrics" subtitle="Live project data">
        <p>Concrete Pour Ready</p>
      </GlassPanel>,
    )
    expect(screen.getByText('Site Metrics')).toBeInTheDocument()
    expect(screen.getByText('Live project data')).toBeInTheDocument()
    expect(screen.getByText('Concrete Pour Ready')).toBeInTheDocument()
  })
})
