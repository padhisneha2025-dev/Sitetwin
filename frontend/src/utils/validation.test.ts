/// <reference types="vitest/globals" />
import { describe, expect, it } from 'vitest'
import { validateDailyTaskGraph, validateSafeLabel } from './validation'

describe('Input & Task Graph Validation (C2 & C5)', () => {
  it('trims and rejects disallowed punctuation such as semicolons in project labels', () => {
    expect(validateSafeLabel('  Skyline Tower (Pune)  ', 'Project name')).toBeNull()
    expect(validateSafeLabel('Tower; DROP TABLE', 'Project name')).toContain('disallowed characters')
    expect(validateSafeLabel(' a ', 'Project name')).toContain('at least 2')
  })

  it('detects duplicate task IDs, unknown dependencies, and circular dependencies', () => {
    expect(
      validateDailyTaskGraph([
        { id: 'T1', name: 'A', depends_on: [] },
        { id: 'T1', name: 'B', depends_on: [] },
      ]),
    ).toContain('Duplicate Task ID')

    expect(
      validateDailyTaskGraph([{ id: 'T1', name: 'A', depends_on: ['T99'] }]),
    ).toContain('unknown dependency')

    expect(
      validateDailyTaskGraph([
        { id: 'T1', name: 'A', depends_on: ['T2'] },
        { id: 'T2', name: 'B', depends_on: ['T1'] },
      ]),
    ).toContain('Circular dependency')

    expect(
      validateDailyTaskGraph([
        { id: 'T1', name: 'Excavation', depends_on: [] },
        { id: 'T2', name: 'Footing', depends_on: ['T1'] },
      ]),
    ).toBeNull()
  })
})
