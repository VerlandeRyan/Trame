import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import DefaultLayout from './default.vue'

describe('mise en page par défaut', () => {
  it('entoure la page du menu latéral, de la barre du logo et de la barre d’onglets', async () => {
    const wrapper = await mountSuspended(DefaultLayout, {
      route: '/',
      slots: { default: '<p>Contenu de la page</p>' },
    })

    expect(wrapper.find('.layout-side').exists()).toBe(true)
    expect(wrapper.find('.layout-top-bar').exists()).toBe(true)
    expect(wrapper.find('.layout-tab-bar').exists()).toBe(true)
    expect(wrapper.get('main#contenu').text()).toBe('Contenu de la page')
  })

  it.each(['/search', '/work/1-aube-fictive'])(
    'laisse %s commencer sur son contenu, sans barre du logo',
    async (route) => {
      const wrapper = await mountSuspended(DefaultLayout, { route })

      expect(wrapper.find('.layout-top-bar').exists()).toBe(false)
    },
  )

  it('garde la barre du logo sur la page d’erreur d’une page qui n’en a pas', async () => {
    const wrapper = await mountSuspended(DefaultLayout, { route: '/work/999-inconnue' })
    expect(wrapper.find('.layout-top-bar').exists()).toBe(false)

    // Set once mounted: the router clears the error on navigation.
    const error = useError()
    error.value = createError({ statusCode: 404 })
    await nextTick()

    expect(wrapper.find('.layout-top-bar').exists()).toBe(true)
    error.value = undefined
  })

  it('limite la largeur du contenu, sauf sur l’accueil aux bandes pleines', async () => {
    const home = await mountSuspended(DefaultLayout, { route: '/' })
    expect(home.get('.layout__content').classes()).toContain('layout__content--full')

    const search = await mountSuspended(DefaultLayout, { route: '/search' })
    expect(search.get('.layout__content').classes()).not.toContain('layout__content--full')
  })

  it("propose un lien d'évitement vers le contenu", async () => {
    const wrapper = await mountSuspended(DefaultLayout)
    const skipLink = wrapper.get('a[href="#contenu"]')

    expect(skipLink.text()).toBe('Aller au contenu')
  })
})
