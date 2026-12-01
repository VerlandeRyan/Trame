import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import { SKELETON_ROWS } from '~/utils/skeleton'
import AdminRowsSkeleton from './RowsSkeleton.vue'

describe('AdminRowsSkeleton', () => {
  it('montre l’en-tête des colonnes d’une œuvre et cinq lignes avec couverture', async () => {
    const wrapper = await mountSuspended(AdminRowsSkeleton, { props: { kind: 'works' } })

    expect(wrapper.findAll('.rows-skeleton__head span').map((cell) => cell.text())).toEqual(
      expect.arrayContaining(['Œuvre', 'Type · format', 'Auteur', 'Statut']),
    )
    expect(wrapper.findAll('.rows-skeleton__row')).toHaveLength(SKELETON_ROWS)
    expect(wrapper.findAll('.skeleton--cover')).toHaveLength(SKELETON_ROWS)
  })

  it('dessine autant de lignes que demandé', async () => {
    const wrapper = await mountSuspended(AdminRowsSkeleton, { props: { kind: 'works', count: 3 } })

    expect(wrapper.findAll('.rows-skeleton__row')).toHaveLength(3)
  })

  it.each(['people', 'publishers'] as const)('n’a pas de couverture pour « %s »', async (kind) => {
    const wrapper = await mountSuspended(AdminRowsSkeleton, { props: { kind } })

    expect(wrapper.findAll('.rows-skeleton__row')).toHaveLength(SKELETON_ROWS)
    expect(wrapper.find('.skeleton--cover').exists()).toBe(false)
  })

  it('pose les colonnes de la ressource', async () => {
    const works = await mountSuspended(AdminRowsSkeleton, { props: { kind: 'works' } })
    const people = await mountSuspended(AdminRowsSkeleton, { props: { kind: 'people' } })

    expect(works.attributes('style')).toContain('--rows-columns: minmax(0, 3fr) minmax(0, 1.4fr)')
    expect(people.attributes('style')).toContain('--rows-columns: minmax(0, 3fr) minmax(0, 1fr)')
  })

  it('est ignoré des lecteurs d’écran, sans lien ni bouton', async () => {
    const wrapper = await mountSuspended(AdminRowsSkeleton, { props: { kind: 'works' } })

    expect(wrapper.attributes('aria-hidden')).toBe('true')
    expect(wrapper.find('a, button').exists()).toBe(false)
  })
})
