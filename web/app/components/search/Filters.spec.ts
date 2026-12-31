import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import SearchFilters from './Filters.vue'
import type { WorkFacets } from '~/utils/search'

const facets: WorkFacets = {
  type: [{ code: 'series', count: 8 }],
  format: [{ code: 'manga', count: 5 }],
  genre: [{ code: 'fantasy', count: 2 }],
  status: [{ code: 'ongoing', count: 7 }],
  originalLanguage: [{ code: 'fr', count: 10 }],
}

describe('SearchFilters', () => {
  it('ouvre d’abord Format, Genre et les groupes qui ont un choix', async () => {
    const wrapper = await mountSuspended(SearchFilters, {
      props: { facets, filters: { type: ['series'] } },
    })

    expect(wrapper.findAll('h3 button').map((title) => title.attributes('aria-expanded'))).toEqual([
      'true',
      'true',
      'false',
      'false',
      'true',
    ])
  })

  it('replie tout, puis déplie tout', async () => {
    const wrapper = await mountSuspended(SearchFilters, { props: { facets, filters: {} } })
    const expanded = () =>
      wrapper.findAll('h3 button').filter((title) => title.attributes('aria-expanded') === 'true')
    expect(wrapper.vm.anyOpen).toBe(true)

    wrapper.vm.toggleAll()
    await nextTick()
    expect(expanded()).toHaveLength(0)
    expect(wrapper.vm.anyOpen).toBe(false)

    wrapper.vm.toggleAll()
    await nextTick()
    expect(expanded()).toHaveLength(5)
  })

  it('donne les groupes dans l’ordre du catalogue', async () => {
    const wrapper = await mountSuspended(SearchFilters, { props: { facets, filters: {} } })

    expect(wrapper.findAll('h3').map((title) => title.text())).toEqual([
      'Format',
      'Genre',
      'Publication',
      'Langue originale',
      'Type',
    ])
    expect(wrapper.findAll('[aria-pressed]')).toHaveLength(5)
  })

  it('transmet le groupe et la valeur touchée', async () => {
    const wrapper = await mountSuspended(SearchFilters, { props: { facets, filters: {} } })

    await wrapper.get('[data-testid="filter-format-manga"]').trigger('click')

    expect(wrapper.emitted('toggle')).toEqual([['format', 'manga']])
  })
})
