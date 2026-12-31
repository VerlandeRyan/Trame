import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import type { AdminKind, AdminLifecycleFilter, AdminSort, AdminWorkFilters } from '~/utils/admin'
import AdminFilters from './Filters.vue'

const NO_FILTERS: AdminWorkFilters = { type: [], status: [], format: [] }

const mountFilters = (
  filters: AdminWorkFilters = NO_FILTERS,
  extra: { kind?: AdminKind; lifecycle?: AdminLifecycleFilter; sort?: AdminSort } = {},
) =>
  mountSuspended(AdminFilters, {
    props: {
      kind: 'works',
      filters,
      lifecycle: 'active',
      sort: 'drafts',
      formats: ['manga', 'webtoon'],
      total: 12,
      ...extra,
    },
  })

type Wrapper = Awaited<ReturnType<typeof mountFilters>>

async function choose(wrapper: Wrapper, testId: string, label: string) {
  await wrapper.get(`[data-testid="${testId}"]`).trigger('click')
  const option = wrapper.findAll('[role="option"]').find((item) => item.text().includes(label))
  await option!.trigger('click')
}

describe('AdminFilters', () => {
  it('propose type, format, statut et tri, sans champ auteur', async () => {
    const wrapper = await mountFilters()

    for (const testId of ['filter-type', 'filter-format', 'filter-status', 'filter-sort']) {
      expect(wrapper.find(`[data-testid="${testId}"]`).exists()).toBe(true)
    }
    expect(wrapper.find('[data-testid="filter-author"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="filter-reset"]').exists()).toBe(false)
  })

  it('ajoute une valeur au filtre sans toucher aux autres', async () => {
    const wrapper = await mountFilters({ ...NO_FILTERS, status: ['ongoing'], type: ['series'] })

    await wrapper.get('[data-testid="filter-type-oneshot"]').setValue(true)

    expect(wrapper.emitted('change')?.[0]).toEqual([
      { type: ['series', 'oneshot'], status: ['ongoing'], format: [] },
    ])
  })

  it('retire une valeur décochée', async () => {
    const wrapper = await mountFilters({ ...NO_FILTERS, format: ['manga', 'webtoon'] })

    await wrapper.get('[data-testid="filter-format-manga"]').setValue(false)

    expect(wrapper.emitted('change')?.[0]).toEqual([{ ...NO_FILTERS, format: ['webtoon'] }])
  })

  it('émet le tri choisi', async () => {
    const wrapper = await mountFilters()

    await choose(wrapper, 'filter-sort', 'Titre Z → A')

    expect(wrapper.emitted('sort')?.[0]).toEqual(['title_desc'])
  })

  /** Labels of the sort menu once opened. */
  async function sortLabels(wrapper: Wrapper) {
    await wrapper.get('[data-testid="filter-sort"]').trigger('click')
    return wrapper
      .get('.filters__sort')
      .findAll('[role="option"]')
      .map((option) => option.text())
  }

  it('propose « Brouillons d’abord » quand la liste peut contenir des brouillons', async () => {
    const wrapper = await mountFilters()

    expect(await sortLabels(wrapper)).toEqual(["Brouillons d'abord", 'Titre A → Z', 'Titre Z → A'])
  })

  it('ne propose pas « Brouillons d’abord » parmi les fiches publiées', async () => {
    const wrapper = await mountFilters(NO_FILTERS, { lifecycle: 'published', sort: 'title' })

    expect(await sortLabels(wrapper)).toEqual(['Titre A → Z', 'Titre Z → A'])
  })

  it('propose le tri aussi pour les personnes et les éditeurs', async () => {
    const wrapper = await mountFilters(NO_FILTERS, { kind: 'people' })

    expect(wrapper.find('[data-testid="filter-sort"]').exists()).toBe(true)
  })

  it('compte les filtres actifs sur le bouton de la feuille mobile', async () => {
    const none = await mountFilters()
    const some = await mountFilters({ ...NO_FILTERS, type: ['series'], format: ['manga'] })

    expect(none.get('[data-testid="filters-open"]').text()).toBe('Filtres')
    expect(some.get('[data-testid="filters-open"]').text()).toBe('Filtres (2)')
  })

  it('choisit les mêmes filtres en cases à cocher dans la feuille', async () => {
    const wrapper = await mountFilters({ ...NO_FILTERS, type: ['series'] })

    await wrapper.get('[data-testid="filters-open"]').trigger('click')
    await wrapper.get('[data-testid="sheet-type-oneshot"]').setValue(true)

    expect(wrapper.emitted('change')?.[0]).toEqual([{ ...NO_FILTERS, type: ['series', 'oneshot'] }])
    expect(wrapper.get('[data-testid="filters-sheet-apply"]').text()).toContain('12')
  })

  it('propose « Tout replier » tant qu’un groupe est ouvert, comme au catalogue', async () => {
    const wrapper = await mountFilters(NO_FILTERS)
    await wrapper.get('[data-testid="filters-open"]').trigger('click')

    await wrapper.get('.filter-group__title').trigger('click')

    expect(wrapper.get('[data-testid="filters-sheet-collapse"]').text()).toBe('Tout replier')
  })

  it('décoche une valeur et replie les groupes depuis la feuille', async () => {
    const wrapper = await mountFilters({ ...NO_FILTERS, format: ['manga'] })

    await wrapper.get('[data-testid="sheet-format-manga"]').setValue(false)
    expect(wrapper.emitted('change')?.[0]).toEqual([NO_FILTERS])

    const collapse = wrapper.get('[data-testid="filters-sheet-collapse"]')
    expect(collapse.text()).toBe('Tout replier')
    await collapse.trigger('click')
    expect(collapse.text()).toBe('Tout déplier')
    const lists = wrapper.findAll('.filter-group__list')
    expect(lists).toHaveLength(4)
    expect(lists.every((list) => list.attributes('style')?.includes('display: none'))).toBe(true)
  })

  it('réinitialise depuis la feuille', async () => {
    const wrapper = await mountFilters({ ...NO_FILTERS, type: ['series'] })

    await wrapper.get('[data-testid="filters-sheet-reset"]').trigger('click')

    expect(wrapper.emitted('reset')).toHaveLength(1)
  })

  it('réinitialise tous les filtres quand il y en a', async () => {
    const wrapper = await mountFilters({ ...NO_FILTERS, type: ['series'] })

    await wrapper.get('[data-testid="filter-reset"]').trigger('click')

    expect(wrapper.emitted('reset')).toHaveLength(1)
  })

  it('propose « Réinitialiser » dès que seul l’état est choisi, et le compte sur « Filtres »', async () => {
    const wrapper = await mountFilters(NO_FILTERS, { lifecycle: 'draft' })

    expect(wrapper.find('[data-testid="filter-reset"]').exists()).toBe(true)
    expect(wrapper.get('[data-testid="filters-open"]').text()).toBe('Filtres (1)')
  })

  it('choisit l’état dans la feuille mobile : un second choix identique revient à « tous »', async () => {
    const wrapper = await mountFilters()

    await wrapper.get('[data-testid="sheet-state-draft"]').setValue(true)
    expect(wrapper.emitted('lifecycle')?.[0]).toEqual(['draft'])

    const draftOnly = await mountFilters(NO_FILTERS, { lifecycle: 'draft' })
    await draftOnly.get('[data-testid="sheet-state-draft"]').setValue(false)
    expect(draftOnly.emitted('lifecycle')?.[0]).toEqual(['active'])
  })

  it('ne garde que l’état et le tri pour les personnes et les éditeurs', async () => {
    const wrapper = await mountFilters(NO_FILTERS, { kind: 'people' })

    expect(wrapper.find('[data-testid="admin-state-filter"]').exists()).toBe(true)
    for (const testId of ['filter-type', 'filter-format', 'filter-status']) {
      expect(wrapper.find(`[data-testid="${testId}"]`).exists()).toBe(false)
    }
    expect(wrapper.findAll('.filter-group')).toHaveLength(1)
  })
})
