import { afterEach, describe, expect, it } from 'vitest'
import { ANONYMOUS, type AuthState } from '~/utils/auth'
import guard from './visitor'

const callGuard = () => (guard as (...args: unknown[]) => unknown)({}, {})

describe('garde des pages réservées aux visiteurs', () => {
  afterEach(() => {
    useState<AuthState>('auth').value = ANONYMOUS
  })

  it('laisse passer un visiteur', () => {
    expect(callGuard()).toBeUndefined()
  })

  it('renvoie un membre connecté à l’accueil', () => {
    useState<AuthState>('auth').value = {
      status: 'authenticated',
      user: { id: 1, handle: 'lectrice', role: 'user', profileVisibility: 'public' },
    }

    expect(callGuard()).toBeDefined()
  })
})
