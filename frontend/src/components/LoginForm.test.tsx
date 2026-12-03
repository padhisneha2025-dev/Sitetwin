/// <reference types="vitest/globals" />
import '@testing-library/jest-dom/vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import LoginForm from './LoginForm'

describe('LoginForm', () => {
  it('validates email inline, toggles password visibility, and keeps unconfigured Google disabled', () => {
    render(<LoginForm onAuthSuccess={vi.fn()} googleConfigured={false} />)

    fireEvent.click(screen.getByRole('button', { name: 'Sign In' }))
    expect(screen.getByRole('alert')).toHaveTextContent('valid email')

    const pwInput = screen.getByLabelText('Password') as HTMLInputElement
    expect(pwInput.type).toBe('password')
    fireEvent.click(screen.getByRole('button', { name: 'Show password' }))
    expect(pwInput.type).toBe('text')

    expect(screen.getByRole('button', { name: /Google \(Not configured\)/i })).toBeDisabled()
  })
})
