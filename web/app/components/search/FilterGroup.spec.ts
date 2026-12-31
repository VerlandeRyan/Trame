import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import SearchFilterGroup from './FilterGroup.vue'

const genres = [
  { code: 'fantasy', count: 12 },
  { code: 'humor', count: 8 },
  { code: 'science_fiction', count: 6 },
  { code: 'manga', count: 5 },
  { code: 'bd', count: 4 },
  { code: 'webtoon', count: 3 },
  { code: 'comics', count: 2 },
  { code: 'adventure', count: 1 },
]

describe('SearchFilterGroup', () => {
  it('donne un bouton par valeur avec son nombre d’œuvres, sous le titre du groupe', async () => {
    const wrapper = await mountSuspended(SearchFilterGroup, {
      props: { filterKey: 'status', facets: [{ code: 'ongoing', count: 7 }] },
    })

    expect(wrapper.get('h3').text()).toBe('Publication')
    expect(wrapper.get('[role="group"]').attributes('aria-labelledby')).toBe(
      wrapper.get('h3').attributes('id'),
    )
    const option = wrapper.get('[data-testid="filter-status-ongoing"]')
    expect(option.text()).toBe('En cours 7')
    expect(option.attributes('aria-pressed')).toBe('false')
  })

  it("n'affiche rien sans valeur ni sélection", async () => {
    const wrapper = await mountSuspended(SearchFilterGroup, {
      props: { filterKey: 'status', facets: [] },
    })

    expect(wrapper.find('[role="group"]').exists()).toBe(false)
  })

  it('marque les valeurs choisies et émet la valeur touchée', async () => {
    const wrapper = await mountSuspended(SearchFilterGroup, {
      props: {
        filterKey: 'type',
        facets: [
          { code: 'series', count: 2 },
          { code: 'oneshot', count: 1 },
        ],
        selected: ['series'],
      },
    })

    expect(wrapper.get('[data-testid="filter-type-series"]').attributes('aria-pressed')).toBe(
      'true',
    )
    await wrapper.get('[data-testid="filter-type-oneshot"]').trigger('click')
    expect(wrapper.emitted('toggle')).toEqual([['oneshot']])
  })

  it('garde la valeur choisie même sans résultat', async () => {
    const wrapper = await mountSuspended(SearchFilterGroup, {
      props: { filterKey: 'type', facets: [], selected: ['oneshot'] },
    })

    expect(wrapper.get('li').text()).toBe('One-shot 0')
  })

  it('se replie par son titre, qui dit alors ce qui est choisi', async () => {
    const wrapper = await mountSuspended(SearchFilterGroup, {
      props: { filterKey: 'genre', facets: genres, selected: ['fantasy', 'humor'] },
      attachTo: document.body,
    })
    const title = wrapper.get('h3 button')
    expect(title.attributes('aria-expanded')).toBe('true')
    expect(wrapper.find('.filter-group__chosen').exists()).toBe(false)

    await title.trigger('click')
    expect(wrapper.emitted('update:open')).toEqual([[false]])

    expect(title.attributes('aria-expanded')).toBe('false')
    expect(wrapper.get('ul').isVisible()).toBe(false)
    expect(wrapper.get('.filter-group__chosen').text()).toBe('Fantasy, Humour')
    wrapper.unmount()
  })

  it('montre tous les genres, avec une recherche à partir de sept', async () => {
    const wrapper = await mountSuspended(SearchFilterGroup, {
      props: { filterKey: 'genre', facets: genres },
    })
    expect(wrapper.findAll('[data-testid^="filter-genre-"]')).toHaveLength(8)

    await wrapper.get('input[type="search"]').setValue('FANTA')

    expect(wrapper.findAll('[data-testid^="filter-genre-"]')).toHaveLength(1)
    expect(wrapper.get('input[type="search"]').attributes('placeholder')).toBe('Chercher un genre')
  })

  it('dit qu’aucun genre ne correspond à la recherche', async () => {
    const wrapper = await mountSuspended(SearchFilterGroup, {
      props: { filterKey: 'genre', facets: genres },
    })
    expect(wrapper.find('[role="status"]').exists()).toBe(false)

    await wrapper.get('input[type="search"]').setValue('zzz')

    expect(wrapper.get('[role="status"]').text()).toBe('Aucun genre trouvé')
  })

  it('n’a pas de recherche sous sept genres, ni dans un autre groupe', async () => {
    const few = await mountSuspended(SearchFilterGroup, {
      props: { filterKey: 'genre', facets: genres.slice(0, 6) },
    })
    const status = await mountSuspended(SearchFilterGroup, {
      props: { filterKey: 'status', facets: genres },
    })

    expect(few.find('input').exists()).toBe(false)
    expect(status.find('input').exists()).toBe(false)
  })

  it('au maximum de choix, les autres valeurs ne se touchent plus', async () => {
    const many = Array.from({ length: 11 }, (_, index) => ({ code: 'genre' + index, count: 1 }))
    const wrapper = await mountSuspended(SearchFilterGroup, {
      props: {
        filterKey: 'genre',
        facets: many,
        selected: many.slice(0, 10).map((facet) => facet.code),
      },
    })

    expect(wrapper.get('[data-testid="filter-genre-genre10"]').attributes('disabled')).toBeDefined()
    expect(
      wrapper.get('[data-testid="filter-genre-genre0"]').attributes('disabled'),
    ).toBeUndefined()
  })

  it('met en majuscules un code de langue sans traduction', async () => {
    const wrapper = await mountSuspended(SearchFilterGroup, {
      props: {
        filterKey: 'originalLanguage',
        facets: [
          { code: 'ja', count: 3 },
          { code: 'xx', count: 1 },
        ],
      },
    })

    expect(wrapper.findAll('li').map((item) => item.text())).toEqual(['Japonais 3', 'XX 1'])
  })
})
