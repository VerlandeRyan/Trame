import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { setResponseStatus } from 'h3'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import AuthSignOutRow from './SignOutRow.vue'

let loggedOut = 0
let logoutFails = false

/** Mounts the row for a signed-in member and opens its confirmation. */
async function askToSignOut() {
  useState('auth').value = {
    status: 'authenticated',
    user: { id: 1, handle: 'Ryan', role: 'user' },
  }
  const wrapper = await mountSuspended(AuthSignOutRow, { route: '/settings' })
  await wrapper.get('[data-testid="sign-out"]').trigger('click')
  return wrapper
}

describe('AuthSignOutRow', () => {
  beforeEach(() => {
    useState('auth').value = { status: 'anonymous' }
    useRuntimeConfig().apiBase = ''
    loggedOut = 0
    logoutFails = false
    registerEndpoint('/api/v1/auth/logout', {
      method: 'POST',
      handler: (event) => {
        if (logoutFails) {
          setResponseStatus(event, 500)
          return { code: 'INTERNAL_ERROR' }
        }
        loggedOut += 1
        return null
      },
    })
  })

  it('demande confirmation avant de déconnecter', async () => {
    const wrapper = await askToSignOut()

    expect(wrapper.get('dialog[open] h2').text()).toBe('Se déconnecter ?')
    await wrapper.get('[data-testid="confirm-cancel"]').trigger('click')

    expect(loggedOut).toBe(0)
    expect(useState('auth').value).toMatchObject({ status: 'authenticated' })
  })

  it('déconnecte puis revient à l’accueil avec l’avis', async () => {
    const wrapper = await askToSignOut()

    await wrapper.get('[data-testid="confirm-accept"]').trigger('click')

    await vi.waitFor(() => expect(useRouter().currentRoute.value.path).toBe('/'))
    expect(loggedOut).toBe(1)
    expect(useState('auth').value).toEqual({ status: 'anonymous' })
    await vi.waitFor(() =>
      expect(useToasts().toasts.value).toContainEqual(
        expect.objectContaining({ messageKey: 'auth.signedOut', tone: 'success' }),
      ),
    )
  })

  it('le dit et reste connecté quand la déconnexion échoue', async () => {
    logoutFails = true
    const wrapper = await askToSignOut()

    await wrapper.get('[data-testid="confirm-accept"]').trigger('click')

    await vi.waitFor(() =>
      expect(useToasts().toasts.value).toContainEqual(
        expect.objectContaining({ messageKey: 'auth.signOutFailed', tone: 'error' }),
      ),
    )
    expect(useState('auth').value).toMatchObject({ status: 'authenticated' })
  })
})
