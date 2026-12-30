import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import LayoutSideMenu from './SideMenu.vue'

const signIn = (role: 'user' | 'admin' = 'user') => {
  useState('auth').value = {
    status: 'authenticated',
    user: { id: 1, handle: 'Lune', role, profileVisibility: 'public' },
  }
}

/** Addresses of the main entries, in order. */
const mainLinks = async (route: string) => {
  const wrapper = await mountSuspended(LayoutSideMenu, { route })
  return wrapper.findAll('[data-testid="main-nav"] a').map((link) => link.attributes('href'))
}

describe('LayoutSideMenu', () => {
  beforeEach(() => {
    useState('auth').value = { status: 'anonymous' }
    useRuntimeConfig().apiBase = ''
    registerEndpoint('/api/v1/me/entries', () => ({
      items: [],
      statusCounts: { reading: 4, completed: 1, plan_to_read: 0, on_hold: 0, dropped: 0 },
    }))
  })

  it('propose à un visiteur l’accueil, le catalogue et sa liste, sans Paramètres', async () => {
    expect(await mainLinks('/')).toEqual(['/', '/search', '/list'])
  })

  it('invite un visiteur à se connecter, avec la langue et le thème', async () => {
    const wrapper = await mountSuspended(LayoutSideMenu)

    expect(wrapper.text()).toContain('Suis tes lectures')
    expect(wrapper.find('.language-switcher').exists()).toBe(true)
    expect(wrapper.find('[data-testid="theme-button"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="account-card"]').exists()).toBe(false)

    await wrapper.get('[data-testid="sign-in"]').trigger('click')
    expect(useSignInModal().value).toBe(true)
  })

  it('ajoute Paramètres et la carte du compte pour un membre', async () => {
    signIn()
    expect(await mainLinks('/')).toEqual(['/', '/search', '/list', '/settings'])

    const wrapper = await mountSuspended(LayoutSideMenu)
    expect(wrapper.get('[data-testid="account-card"]').attributes('href')).toBe('/u/Lune')
    expect(wrapper.get('[data-testid="account-card"]').text()).toContain('@Lune')
    expect(wrapper.find('[data-testid="sign-in"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="admin-group"]').exists()).toBe(false)
  })

  it.each([
    ['public', 'Mon profil · public'],
    ['private', 'Mon profil · privé'],
  ])('dit sur la carte du compte si le profil est %s', async (profileVisibility, label) => {
    useState('auth').value = {
      status: 'authenticated',
      user: { id: 1, handle: 'Lune', role: 'user', profileVisibility },
    }
    const wrapper = await mountSuspended(LayoutSideMenu)

    expect(wrapper.get('[data-testid="account-card"]').text()).toContain(label)
  })

  it('affiche le nombre d’œuvres de ma liste', async () => {
    signIn()
    const wrapper = await mountSuspended(LayoutSideMenu)

    await vi.waitFor(() => expect(wrapper.get('[data-testid="list-count"]').text()).toBe('5'))
  })

  it.each([
    ['/', '/'],
    ['/search', '/search'],
    ['/work/1-aube-fictive', '/search'],
    ['/list', '/list'],
    ['/settings', '/settings'],
  ])('marque comme courante, sur %s, l’entrée %s seule', async (route, href) => {
    signIn()
    const wrapper = await mountSuspended(LayoutSideMenu, { route })

    // Within the entries: on the home page, the router also marks the logo link.
    const current = wrapper.findAll('[data-testid="main-nav"] a[aria-current="page"]')
    expect(current.map((link) => link.attributes('href'))).toEqual([href])
  })

  it('marque la carte du compte sur mon profil', async () => {
    signIn()
    const wrapper = await mountSuspended(LayoutSideMenu, { route: '/u/Lune' })

    expect(wrapper.get('[data-testid="account-card"]').attributes('aria-current')).toBe('page')
  })

  it('donne à un admin le catalogue, et montre grisées les pages à venir', async () => {
    signIn('admin')
    const wrapper = await mountSuspended(LayoutSideMenu)
    const group = wrapper.get('[data-testid="admin-group"]')

    expect(group.text()).toContain('Administration')
    expect(group.get('a').attributes('href')).toBe('/admin/catalogue')
    expect(group.get('a').text()).toBe('Fiches du catalogue')
    const planned = group.findAll('button')
    expect(planned.map((button) => button.text())).toEqual(['À traiter', 'Retraits'])
    for (const button of planned) expect(button.attributes('disabled')).toBeDefined()
  })
})
