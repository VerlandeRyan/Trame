import { mountSuspended } from '@nuxt/test-utils/runtime'
import type { VueWrapper } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import SearchFilterBar from './FilterBar.vue'
import type { WorkFacets } from '~/utils/search'

const genres = ['fantasy', 'humor', 'science_fiction', 'adventure', 'romance', 'horror', 'sport']

const facets: WorkFacets = {
  type: [{ code: 'series', count: 8 }],
  format: [{ code: 'manga', count: 5 }],
  genre: genres.map((code) => ({ code, count: 2 })),
  status: [],
  originalLanguage: [{ code: 'fr', count: 10 }],
}

const triggers = (wrapper: VueWrapper) =>
  wrapper.findAll('.multi-select__trigger').map((trigger) => trigger.text())

describe('SearchFilterBar', () => {
  it('donne un menu par groupe qui a des valeurs, et pas de « Effacer » sans choix', async () => {
    const wrapper = await mountSuspended(SearchFilterBar, { props: { facets, filters: {} } })

    expect(triggers(wrapper)).toEqual(['Format', 'Genre', 'Langue originale', 'Type'])
    expect(wrapper.find('[data-testid="filters-clear"]').exists()).toBe(false)
  })

  it('garde le menu d’un groupe choisi sans valeur, et compte le choix', async () => {
    const wrapper = await mountSuspended(SearchFilterBar, {
      props: { facets, filters: { status: ['ongoing'] } },
    })

    expect(triggers(wrapper)).toContain('Publication1')
  })

  it('cherche dans les genres, longs de plus de six valeurs, et pas ailleurs', async () => {
    const wrapper = await mountSuspended(SearchFilterBar, { props: { facets, filters: {} } })

    const searches = wrapper.findAll('input[type="search"]')
    expect(searches).toHaveLength(1)
    expect(searches[0]!.attributes('placeholder')).toBe('Chercher un genre')
  })

  it('dit qu’aucun genre ne correspond à la recherche', async () => {
    const wrapper = await mountSuspended(SearchFilterBar, { props: { facets, filters: {} } })

    await wrapper.get('input[type="search"]').setValue('zzz')

    expect(wrapper.get('[role="status"]').text()).toBe('Aucun genre trouvé')
  })

  it('ne laisse pas cocher plus de dix valeurs d’un groupe', async () => {
    const many = Array.from({ length: 11 }, (_, index) => ({ code: `genre${index}`, count: 1 }))
    const wrapper = await mountSuspended(SearchFilterBar, {
      props: {
        facets: { ...facets, genre: many },
        filters: { genre: many.slice(0, 10).map((facet) => facet.code) },
      },
    })

    expect(wrapper.get('[data-testid="menu-genre-genre10"]').attributes('disabled')).toBeDefined()
  })

  it('émet les valeurs cochées d’un groupe, et la demande d’effacement', async () => {
    const wrapper = await mountSuspended(SearchFilterBar, {
      props: { facets, filters: { type: ['series'] } },
    })

    await wrapper.get('[data-testid="menu-format-manga"]').setValue(true)
    await wrapper.get('[data-testid="filters-clear"]').trigger('click')

    expect(wrapper.emitted('change')).toEqual([['format', ['manga']]])
    expect(wrapper.emitted('clear')).toHaveLength(1)
  })
})
