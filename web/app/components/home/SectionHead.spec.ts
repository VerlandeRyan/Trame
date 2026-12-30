import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import SectionHead from './SectionHead.vue'

const mountHead = (props: Record<string, unknown> = {}) =>
  mountSuspended(SectionHead, {
    props: { title: 'À la une', headingId: 'featured-heading', ...props },
  })

describe('HomeSectionHead', () => {
  it('porte le titre sous l’identifiant donné, sans lien ni flèches', async () => {
    const wrapper = await mountHead()

    expect(wrapper.get('h2').text()).toBe('À la une')
    expect(wrapper.get('h2').attributes('id')).toBe('featured-heading')
    expect(wrapper.find('a').exists()).toBe(false)
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('garde la place des flèches, sans bouton, tant qu’on ne sait pas s’il y en aura', async () => {
    const wrapper = await mountHead({ areArrowsPending: true })

    expect(wrapper.find('.section-head__arrows--pending').exists()).toBe(true)
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('place les flèches avant le lien, qui reste au bord qu’il y en ait ou non', async () => {
    const wrapper = await mountHead({
      link: { to: '/search', label: 'Tout voir', name: 'Tout voir : Ajoutées' },
      arrows: { previous: 'Précédent', next: 'Suivant' },
    })

    expect(wrapper.element.lastElementChild!.tagName).toBe('A')
  })

  it('montre le lien de la section avec son nom complet', async () => {
    const wrapper = await mountHead({
      link: { to: '/search', label: 'Tout voir', name: 'Tout voir : Ajoutées', testId: 'all' },
    })

    const link = wrapper.get('[data-testid="all"]')
    expect(link.attributes('href')).toBe('/search')
    expect(link.text()).toBe('Tout voir')
    expect(link.attributes('aria-label')).toBe('Tout voir : Ajoutées')
  })

  it('nomme ses deux flèches et émet le sens demandé', async () => {
    const wrapper = await mountHead({
      arrows: { previous: 'Œuvre précédente', next: 'Œuvre suivante', testId: 'featured' },
    })

    const previous = wrapper.get('[data-testid="featured-prev"]')
    const next = wrapper.get('[data-testid="featured-next"]')
    expect(previous.attributes('aria-label')).toBe('Œuvre précédente')
    expect(next.attributes('aria-label')).toBe('Œuvre suivante')

    await next.trigger('click')
    await previous.trigger('click')

    expect(wrapper.emitted('next')).toHaveLength(1)
    expect(wrapper.emitted('previous')).toHaveLength(1)
  })
})
