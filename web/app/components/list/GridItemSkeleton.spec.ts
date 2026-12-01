import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import ListGridItemSkeleton from './GridItemSkeleton.vue'

describe('ListGridItemSkeleton', () => {
  it('reprend les emplacements d’un élément de grille : couverture fluide et titre', async () => {
    const wrapper = await mountSuspended(ListGridItemSkeleton)

    expect(wrapper.findAll('.skeleton--cover')).toHaveLength(1)
    expect(wrapper.findAll('.skeleton--bar')).toHaveLength(1)
    // Fluid like the grid cover: no fixed width.
    expect(wrapper.get('.skeleton--cover').attributes('style')).toBeUndefined()
  })

  it('ne contient ni texte, ni lien, ni bouton', async () => {
    const wrapper = await mountSuspended(ListGridItemSkeleton)

    expect(wrapper.text()).toBe('')
    expect(wrapper.find('a, button').exists()).toBe(false)
  })
})
