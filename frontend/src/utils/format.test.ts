/// <reference types="vitest/globals" />
import { afterEach, describe, expect, it } from 'vitest'
import {
  configureFormatting,
  formatCurrency,
  formatFindingClaim,
  formatNumber,
  getFormattingConfig,
} from './format'

describe('Shared Number & INR Formatter (B3)', () => {
  afterEach(() => {
    configureFormatting({ locale: 'en-IN', currency: 'INR', maximum_fraction_digits: 2 })
  })

  it('formats numbers using Indian digit grouping by default', () => {
    expect(formatNumber(6400000)).toBe('64,00,000')
    expect(formatNumber(123456789)).toBe('12,34,56,789')
    expect(formatNumber(2100000.5)).toBe('21,00,000.5')
    expect(formatCurrency(6400000)).toBe('64,00,000 INR')
  })

  it('normalizes raw backend and legacy Western-formatted numbers inside finding claims', () => {
    expect(formatFindingClaim('Estimated 6400000.0 INR for 1000.0 sqft in Hyderabad')).toBe(
      'Estimated 64,00,000 INR for 1,000 sqft in Hyderabad',
    )
    expect(formatFindingClaim('Estimated 6,400,000.00 INR for 1000 sqft')).toBe(
      'Estimated 64,00,000 INR for 1,000 sqft',
    )
  })

  it('supports configurable locale and fraction digits', () => {
    configureFormatting({ locale: 'en-US', currency: 'USD', maximum_fraction_digits: 1 })
    expect(getFormattingConfig().locale).toBe('en-US')
    expect(formatCurrency(6400000)).toBe('6,400,000 USD')
  })
})
