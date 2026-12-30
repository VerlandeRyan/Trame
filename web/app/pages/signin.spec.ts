import { mountSuspended } from '@nuxt/test-utils/runtime'
import { beforeEach, describe, expect, it } from 'vitest'
import SigninPage from './signin.vue'

describe('page Connexion', () => {
  beforeEach(() => {
    useState('auth').value = { status: 'anonymous' }
  })

  it('propose Google, avec un retour à l’accueil', async () => {
    const wrapper = await mountSuspended(SigninPage, { route: '/signin' })

    expect(wrapper.get('h1').text()).toBe('Connecte-toi à Trame')
    const google = wrapper.get('[data-testid="signin-page-google"]')
    expect(google.text()).toContain('Continuer avec Google')
    expect(google.attributes('href')).toBe('/api/v1/auth/google?returnTo=%2F')
  })

  it.each([
    ['/signin?from=/work/1-aube-fictive', '%2Fwork%2F1-aube-fictive'],
    ['/signin?from=//ailleurs.example', '%2F'],
  ])('depuis %s, revient sur la page lue, jamais hors du site', async (route, returnTo) => {
    const wrapper = await mountSuspended(SigninPage, { route })

    expect(wrapper.get('[data-testid="signin-page-google"]').attributes('href')).toBe(
      `/api/v1/auth/google?returnTo=${returnTo}`,
    )
  })

  it('ouvre sur un éventail de trois couvertures, purement décoratif', async () => {
    const wrapper = await mountSuspended(SigninPage, { route: '/signin' })
    const covers = wrapper.get('[data-testid="signin-covers"]')

    expect(covers.findAll('.cover')).toHaveLength(3)
    expect(covers.attributes('aria-hidden')).toBe('true')
  })

  it('permet de choisir la langue et le thème, sans menu latéral', async () => {
    const wrapper = await mountSuspended(SigninPage, { route: '/signin' })
    const preferences = wrapper.get('[data-testid="signin-preferences"]')

    expect(preferences.find('[data-testid="language-row"]').exists()).toBe(true)
    expect(preferences.findAll('input[type="radio"]')).toHaveLength(3)
  })
})
