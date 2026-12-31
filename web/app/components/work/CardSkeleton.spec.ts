import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import WorkCardSkeleton from './CardSkeleton.vue'

describe('WorkCardSkeleton', () => {
  it('reprend les emplacements d’une carte : couverture, titre, format, auteur', async () => {
    const wrapper = await mountSuspended(WorkCardSkeleton)

    expect(wrapper.findAll('.skeleton--cover')).toHaveLength(1)
    expect(wrapper.findAll('.skeleton--bar')).toHaveLength(3)
  })

  it('ne contient ni texte, ni lien, ni bouton', async () => {
    const wrapper = await mountSuspended(WorkCardSkeleton)

    expect(wrapper.text()).toBe('')
    expect(wrapper.find('a, button').exists()).toBe(false)
  })

  it('a une couverture de la largeur de sa case', async () => {
    const wrapper = await mountSuspended(WorkCardSkeleton)

    expect(wrapper.get('.skeleton--cover').attributes('style') ?? '').not.toContain(
      '--skeleton-width',
    )
  })
})
