import { mountSuspended } from '@nuxt/test-utils/runtime'
import { beforeEach, describe, expect, it } from 'vitest'
import LayoutTabBar from './TabBar.vue'

const signIn = (role: 'user' | 'admin' = 'user') => {
  useState('auth').value = { status: 'authenticated', user: { id: 1, handle: 'Lune', role } }
}

/** Label and address of each tab, in order. */
const tabs = async (route = '/') => {
  const wrapper = await mountSuspended(LayoutTabBar, { route })
  return wrapper.findAll('a').map((link) => [link.text(), link.attributes('href')])
}

describe('LayoutTabBar', () => {
  beforeEach(() => {
    useState('auth').value = { status: 'anonymous' }
  })

  it('propose à un visiteur quatre onglets, dont « Connexion »', async () => {
    expect(await tabs()).toEqual([
      ['Accueil', '/'],
      ['Catalogue', '/search'],
      ['Ma liste', '/list'],
      ['Connexion', '/signin'],
    ])
  })

  it('garde la page lue dans le lien « Connexion »', async () => {
    expect((await tabs('/work/1-aube-fictive')).at(-1)).toEqual([
      'Connexion',
      '/signin?from=/work/1-aube-fictive',
    ])
  })

  it('mène un membre à son profil', async () => {
    signIn()

    expect((await tabs()).at(-1)).toEqual(['Profil', '/u/Lune'])
  })

  it.each([
    ['/', 'Accueil'],
    ['/work/1-aube-fictive', 'Catalogue'],
    ['/u/Lune', 'Profil'],
    ['/settings', 'Profil'],
    ['/admin/catalogue', 'Profil'],
  ])('marque sur %s l’onglet « %s » seul', async (route, label) => {
    // An administrator, so that the admin page does not send away.
    signIn('admin')
    const wrapper = await mountSuspended(LayoutTabBar, { route })

    const current = wrapper.findAll('a[aria-current="page"]')
    expect(current.map((link) => link.text())).toEqual([label])
  })

  it('ne marque aucun onglet sur le profil d’un autre membre', async () => {
    signIn()
    const wrapper = await mountSuspended(LayoutTabBar, { route: '/u/Autre' })

    expect(wrapper.findAll('a[aria-current="page"]')).toHaveLength(0)
  })

  it('nomme la navigation', async () => {
    const wrapper = await mountSuspended(LayoutTabBar)

    expect(wrapper.get('nav').attributes('aria-label')).toBe('Navigation principale')
  })
})
