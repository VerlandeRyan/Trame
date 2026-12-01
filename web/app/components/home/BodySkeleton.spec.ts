import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import HomeBodySkeleton from './BodySkeleton.vue'

const mountSkeleton = (counts: { featured: number; recent: number; topRated: number }) =>
  mountSuspended(HomeBodySkeleton, {
    props: {
      featuredCount: counts.featured,
      recentCount: counts.recent,
      topRatedCount: counts.topRated,
    },
  })

describe('HomeBodySkeleton', () => {
  it('reprend les blocs de l’accueil : une œuvre à la une et deux rayons', async () => {
    const wrapper = await mountSkeleton({ featured: 3, recent: 6, topRated: 4 })

    expect(wrapper.findAll('.featured-skeleton')).toHaveLength(1)
    expect(wrapper.findAll('.shelf-skeleton')).toHaveLength(2)
  })

  it('dessine une couverture par œuvre de chaque rayon', async () => {
    const wrapper = await mountSkeleton({ featured: 1, recent: 6, topRated: 3 })
    const shelves = wrapper.findAll('.shelf-skeleton')

    expect(shelves[0]!.findAll('.shelf-skeleton__item')).toHaveLength(6)
    expect(shelves[1]!.findAll('.shelf-skeleton__item')).toHaveLength(3)
  })

  it('n’affiche pas un bloc qui n’avait aucune œuvre, comme la vraie page', async () => {
    const wrapper = await mountSkeleton({ featured: 0, recent: 0, topRated: 5 })

    expect(wrapper.find('.featured-skeleton').exists()).toBe(false)
    expect(wrapper.findAll('.shelf-skeleton')).toHaveLength(1)
    expect(wrapper.findAll('.shelf-skeleton__item')).toHaveLength(5)
  })

  it('est ignoré des lecteurs d’écran, sans texte, lien ni bouton', async () => {
    const wrapper = await mountSkeleton({ featured: 1, recent: 4, topRated: 4 })

    expect(wrapper.attributes('aria-hidden')).toBe('true')
    expect(wrapper.text()).toBe('')
    expect(wrapper.find('a, button').exists()).toBe(false)
  })
})
