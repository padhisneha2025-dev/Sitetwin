/// <reference types="vitest/globals" />
import '@testing-library/jest-dom/vitest'
import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { FindingPanel } from './FindingPanel'

describe('FindingPanel (no raw JSON dumps)', () => {
  it('renders structured evidence and assumption cards instead of <pre> JSON', () => {
    const { container } = render(
      <FindingPanel
        finding={{
          id: '12345678-aaaa',
          module: 'planner',
          claim: 'Estimated cost calculated',
          provenance: 'CALCULATED',
          evidence: [
            {
              source_type: 'rule_formula',
              reference: 'assumptions.yaml',
              detail: '1000 sqft * 2100 INR/sqft',
              timestamp: '2026-12-04T10:00:00Z',
            },
          ],
          assumptions_used: [
            {
              id: 'valuation.range_spread',
              value: 10,
              unit: '%',
              description: 'Symmetric low/high valuation band (+/- percentage)',
              source: 'Low/high valuation band (+/- 10%)',
              version: '1.0.0',
            },
          ],
          warnings: [],
        }}
      />,
    )

    expect(container.querySelector('pre')).toBeNull()
    expect(screen.getByText('rule_formula')).toBeInTheDocument()
    expect(screen.getByText('assumptions.yaml')).toBeInTheDocument()
    expect(screen.getByText('10 %')).toBeInTheDocument()
    expect(screen.getByText('Symmetric low/high valuation band (+/- percentage)')).toBeInTheDocument()
  })
})
