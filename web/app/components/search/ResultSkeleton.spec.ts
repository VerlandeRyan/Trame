import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import SearchResultSkeleton from './ResultSkeleton.vue'

describe('SearchResultSkeleton', () => {
  it('reprend les emplacements d’un résultat : couverture, titre, étiquettes, auteur, bouton', async () => {
    const wrapper = await mountSuspended(SearchResultSkeleton)

    expect(wrapper.findAll('.skeleton--cover')).toHaveLength(1)
    expect(wrapper.findAll('.skeleton--button')).toHaveLength(1)
    expect(wrapper.findAll('.skeleton--bar').length).toBeGreaterThanOrEqual(4)
  })

  it('ne contient ni texte, ni lien, ni bouton', async () => {
    const wrapper = await mountSuspended(SearchResultSkeleton)

    expect(wrapper.text()).toBe('')
    expect(wrapper.find('a, button').exists()).toBe(false)
  })

  it('a la couverture du résultat (64 px)', async () => {
    const wrapper = await mountSuspended(SearchResultSkeleton)

    expect(wrapper.get('.skeleton--cover').attributes('style')).toContain('--skeleton-width: 64px')
  })
})
