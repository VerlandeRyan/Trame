import { mountSuspended } from '@nuxt/test-utils/runtime'
import { beforeEach, describe, expect, it } from 'vitest'
import SettingsPage from './settings.vue'

const signIn = (role: 'user' | 'admin' = 'user') => {
  useState('auth').value = { status: 'authenticated', user: { id: 1, handle: 'Lune', role } }
}

const mountPage = () => mountSuspended(SettingsPage, { route: '/settings' })

describe('page Paramètres', () => {
  beforeEach(() => {
    useState('auth').value = { status: 'anonymous' }
  })

  it('réunit la langue, le thème et la déconnexion, avec un retour vers mon profil', async () => {
    signIn()
    const wrapper = await mountPage()

    expect(wrapper.get('h1').text()).toBe('Paramètres')
    expect(wrapper.get('.settings__back').attributes('href')).toBe('/u/Lune')
    expect(wrapper.find('[data-testid="language-row"]').exists()).toBe(true)
    expect(wrapper.findAll('input[type="radio"]')).toHaveLength(3)
    expect(wrapper.find('[data-testid="sign-out"]').exists()).toBe(true)
  })

  it('montre grisés les envois, qui n’ont pas encore de page', async () => {
    signIn()
    const wrapper = await mountPage()

    const sent = wrapper.findAll('[data-testid="settings-sent"] button')
    expect(sent.map((row) => row.text())).toEqual([
      'Proposer une œuvre',
      'Mes propositions',
      'Mes signalements',
    ])
    for (const row of sent) expect(row.attributes('disabled')).toBeDefined()
  })

  it('n’a pas de section Administration pour un membre', async () => {
    signIn()
    const wrapper = await mountPage()

    expect(wrapper.find('[data-testid="settings-admin"]').exists()).toBe(false)
  })

  it('donne à un admin le catalogue, réservé aux écrans sans menu latéral', async () => {
    signIn('admin')
    const wrapper = await mountPage()
    const section = wrapper.get('[data-testid="settings-admin"]')

    expect(section.classes()).toContain('settings__section--narrow')
    expect(section.get('a').attributes('href')).toBe('/admin/catalogue')
    expect(section.findAll('button').map((row) => row.text())).toEqual(['À traiter', 'Retraits'])
  })
})
