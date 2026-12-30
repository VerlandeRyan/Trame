import { mountSuspended } from '@nuxt/test-utils/runtime'
import { enableAutoUnmount, flushPromises } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NAVIGATION_TIMEOUT_MS } from '~~/vitest.support'
import UiToasts from '~/components/ui/Toasts.vue'

// Une instance restée montée annoncerait à son tour les retours des tests suivants.
enableAutoUnmount(afterEach)

// Avec la pile, comme dans le layout : c'est elle qui ferme les annonces au changement de page.
const Posting = defineComponent({
  setup: () => useAuthAnnouncements(),
  render: () => h(UiToasts),
})

const Returning = defineComponent({
  setup: () => useSignInReturnAnnouncement(),
  render: () => h(UiToasts),
})

/** Goes to a page and waits for the address to be there. */
async function goTo(path: string) {
  await navigateTo(path)
  await vi.waitFor(() => expect(useRoute().path).toBe(path.split('?')[0]), {
    timeout: NAVIGATION_TIMEOUT_MS,
  })
  await flushPromises()
}

afterEach(() => {
  const { toasts, dismiss } = useToasts()
  for (const toast of [...toasts.value]) dismiss(toast.id)
})

describe('useAuthAnnouncements', () => {
  it('annonce l’avis dans la pile, sans bouton d’action', async () => {
    const wrapper = await mountSuspended(Posting, { route: '/' })

    wrapper.vm.announce({ key: 'auth.signedOut', tone: 'success' })

    expect(useToasts().toasts.value).toMatchObject([
      { tone: 'success', messageKey: 'auth.signedOut', isPageBound: true },
    ])
    expect(useToasts().toasts.value[0]).not.toHaveProperty('action')
  })

  it('le retire à la page suivante, pas sur un changement de paramètres', async () => {
    const wrapper = await mountSuspended(Posting, { route: '/' })
    wrapper.vm.announce({ key: 'auth.signOutFailed', tone: 'error' })

    await goTo('/?page=2')
    expect(useToasts().toasts.value).toHaveLength(1)

    await goTo('/search')
    expect(useToasts().toasts.value).toEqual([])
  })
})

describe('useSignInReturnAnnouncement', () => {
  it('n’annonce rien sans motif de retour de Google', async () => {
    await mountSuspended(Returning, { route: '/' })

    expect(useToasts().toasts.value).toEqual([])
  })

  it('annonce l’annulation puis retire le seul paramètre de l’adresse', async () => {
    await mountSuspended(Returning, { route: '/?auth_error=cancelled&utm=1' })

    await vi.waitFor(() => expect(useRoute().query).toEqual({ utm: '1' }))
    await flushPromises()
    expect(useToasts().toasts.value).toMatchObject([{ tone: 'info', messageKey: 'auth.cancelled' }])
  })

  // As `/en/?auth_error=` does: the cleaned address is redirected to `/en`.
  it('garde l’annonce quand le nettoyage de l’adresse change aussi le chemin', async () => {
    const removeRedirect = useRouter().beforeEach((to) =>
      to.path === '/search' && !to.query.auth_error ? '/' : true,
    )

    await mountSuspended(Returning, { route: '/search?auth_error=cancelled' })

    await vi.waitFor(() => expect(useRoute().path).toBe('/'), { timeout: NAVIGATION_TIMEOUT_MS })
    await flushPromises()
    expect(useToasts().toasts.value).toMatchObject([{ messageKey: 'auth.cancelled' }])
    removeRedirect()
  })

  it('traduit un code d’erreur de l’API en annonce d’erreur', async () => {
    await mountSuspended(Returning, { route: '/?auth_error=AUTH_UNAVAILABLE' })

    await vi.waitFor(() =>
      expect(useToasts().toasts.value).toMatchObject([
        { tone: 'error', messageKey: 'error.AUTH_UNAVAILABLE' },
      ]),
    )
  })

  it('annonce aussi un retour arrivé après le montage', async () => {
    await mountSuspended(Returning, { route: '/' })

    await goTo('/?auth_error=signup_cancelled')

    await vi.waitFor(() => expect(useToasts().toasts.value).toMatchObject([{ tone: 'info' }]))
  })
})
