import { mountSuspended } from '@nuxt/test-utils/runtime'
import { afterEach, describe, expect, it } from 'vitest'
import HomeVisitorHero from './VisitorHero.vue'

const mountHero = (coverUrls: string[] = []) =>
  mountSuspended(HomeVisitorHero, { props: { coverUrls } })

describe('HomeVisitorHero', () => {
  afterEach(() => {
    useSignInModal().value = false
  })

  it('présente Trame avec son titre, son texte et la recherche', async () => {
    const wrapper = await mountHero()

    expect(wrapper.get('h1').text()).toBe('La création européenne, à suivre en un seul endroit')
    expect(wrapper.get('[data-testid="home-intro"]').text()).toContain(
      'Manga, BD, webtoons et webcomics',
    )
    expect(wrapper.get('[role="combobox"]').attributes('placeholder')).toBe(
      'Une œuvre, un auteur, un éditeur',
    )
  })

  it('ouvre la connexion avec « Créer ma liste de lecture »', async () => {
    const wrapper = await mountHero()

    await wrapper.get('[data-testid="home-create-list"]').trigger('click')

    expect(useSignInModal().value).toBe(true)
  })

  it('dresse un mur décoratif avec les couvertures, répétées pour le remplir', async () => {
    const wrapper = await mountHero(['/covers/a.webp', '/covers/b.webp'])

    const wall = wrapper.get('.visitor-hero__wall')
    expect(wall.attributes('aria-hidden')).toBe('true')
    expect(wall.findAll('img').length).toBeGreaterThan(2)
    expect(wall.findAll('img').every((image) => image.attributes('alt') === '')).toBe(true)
  })

  it('n’a pas de mur sans aucune couverture', async () => {
    const wrapper = await mountHero()

    expect(wrapper.find('.visitor-hero__wall').exists()).toBe(false)
  })
})
