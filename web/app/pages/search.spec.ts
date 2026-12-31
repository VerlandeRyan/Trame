import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createGate } from '~/test-support/gate'
import SearchPage from './search.vue'

// While set, the API answers only once it is released: a test sees the loading state.
let gate: Promise<void> | null = null
const requests: { path: string; query: Record<string, unknown> }[] = []
let total = 34
let failing = false
let approximate = false
// Au-delà de cette page, l'API renvoie une liste vide avec un total non nul.
let lastPage = Number.POSITIVE_INFINITY

const queryOf = (path: string) =>
  Object.fromEntries(new URL(path, 'http://localhost').searchParams) as Record<string, unknown>

const item = (id: number, title: string) => ({
  id,
  title,
  originalTitle: title,
  originalLanguage: 'fr',
  type: 'series',
  status: 'ongoing',
  formats: ['webtoon'],
  coverPath: null,
  authors: ['Auteur A'],
})

beforeEach(() => {
  requests.length = 0
  total = 34
  failing = false
  approximate = false
  lastPage = Number.POSITIVE_INFINITY
  gate = null
  // The pages mounted by earlier tests share their data: each test reads it again.
  clearNuxtData()
  useRuntimeConfig().apiBase = ''
  registerEndpoint('/api/v1/works', async (event) => {
    await gate
    requests.push({ path: '/works', query: queryOf(event.path) })
    if (failing) throw createError({ statusCode: 500, data: { code: 'INTERNAL_ERROR' } })
    const page = Number(queryOf(event.path).page ?? 1)
    const beyondLastPage = page > lastPage
    const items = total === 0 || beyondLastPage ? [] : [item(1, 'Titre A'), item(2, 'Titre B')]
    return { items, page, pageSize: 20, total, approximate }
  })
  registerEndpoint('/api/v1/works/facets', (event) => {
    requests.push({ path: '/works/facets', query: queryOf(event.path) })
    return {
      type: [
        { code: 'series', count: 28 },
        { code: 'oneshot', count: 5 },
      ],
      format: [{ code: 'webtoon', count: 9 }],
      genre: [{ code: 'fantasy', count: 12 }],
      status: [{ code: 'ongoing', count: 20 }],
      originalLanguage: [{ code: 'ja', count: 3 }],
    }
  })
})

describe('page de résultats', () => {
  it('liste le catalogue, du plus récemment ajouté, sans texte de recherche', async () => {
    const wrapper = await mountSuspended(SearchPage, { route: '/search?q=a' })

    expect(wrapper.get('[data-testid="search-count"]').text()).toBe('34 œuvres')
    expect(requests).toContainEqual({
      path: '/works',
      query: { sort: 'recent', lang: 'fr', page: '1', pageSize: '20' },
    })
    await wrapper.get('[data-testid="search-sort"]').trigger('click')
    const labels = wrapper
      .findAll('.search-page__toolbar [role="option"]')
      .map((option) => option.text())
    expect(labels).toEqual([
      'Ajoutées récemment',
      'Les plus suivies',
      'Les mieux notées',
      'Titre (A → Z)',
    ])
  })

  it('a pour titre « Catalogue », sans décompte du catalogue entier', async () => {
    const wrapper = await mountSuspended(SearchPage, { route: '/search?type=series' })

    expect(wrapper.get('h1').text()).toBe('Catalogue')
    expect(wrapper.find('.search-page__intro').exists()).toBe(false)
    expect(requests).not.toContainEqual({ path: '/works', query: { pageSize: '1' } })
  })

  it('vide la recherche avec la croix du champ, en gardant les filtres', async () => {
    const wrapper = await mountSuspended(SearchPage, { route: '/search?q=tit&type=series' })

    const input = wrapper.get('[data-testid="search-input"]')
    expect(input.attributes('placeholder')).toBe('Un titre, un auteur, un éditeur')
    await wrapper.get('[data-testid="search-clear"]').trigger('click')

    await vi.waitFor(() => expect(useRoute().query).toEqual({ type: 'series' }))
  })

  it('propose « + » à un visiteur sur chaque œuvre de la grille', async () => {
    const wrapper = await mountSuspended(SearchPage, { route: '/search?q=tit' })

    expect(wrapper.findAll('[data-testid="search-result"] h3')).toHaveLength(2)
    expect(wrapper.findAll('[data-testid="work-card-add"]')).toHaveLength(2)
  })

  it('ne propose pas « + » sur une œuvre déjà dans la liste du membre', async () => {
    useState('auth').value = {
      status: 'authenticated',
      user: { id: 1, handle: 'lectrice', role: 'user' },
    }
    registerEndpoint('/api/v1/me/entries/listed', () => ({ workIds: [1] }))
    const wrapper = await mountSuspended(SearchPage, { route: '/search?q=tit' })

    try {
      const cards = wrapper.findAll('[data-testid="search-result"]')
      expect(cards.map((card) => card.find('[data-testid="work-card-add"]').exists())).toEqual([
        false,
        true,
      ])
    } finally {
      // A page left mounted reloads its data when the session changes.
      wrapper.unmount()
      useState('auth').value = { status: 'anonymous' }
    }
  })

  it('rejoint la dernière page quand l’adresse en désigne une qui n’existe plus', async () => {
    lastPage = 2
    await mountSuspended(SearchPage, { route: '/search?q=tit&page=9' })

    await vi.waitFor(() => expect(useRoute().query).toEqual({ q: 'tit', page: '2' }))
  })

  it('recharge la liste dans la nouvelle langue au changement de langue', async () => {
    await mountSuspended(SearchPage, { route: '/search?q=tit' })
    expect(requests).toContainEqual({
      path: '/works',
      query: { q: 'tit', lang: 'fr', page: '1', pageSize: '20' },
    })

    await useNuxtApp().$i18n.setLocale('en')

    await vi.waitFor(() =>
      expect(requests).toContainEqual({
        path: '/works',
        query: { q: 'tit', lang: 'en', page: '1', pageSize: '20' },
      }),
    )
    await useNuxtApp().$i18n.setLocale('fr')
  })

  it('annonce les résultats approchants et suit les compteurs', async () => {
    approximate = true
    const wrapper = await mountSuspended(SearchPage, { route: '/search?q=aube%20inconnue' })

    expect(wrapper.get('[data-testid="search-approximate"]').text()).toContain(
      'Aucune œuvre ne contient tous les mots',
    )
    expect(requests).toContainEqual({
      path: '/works/facets',
      query: { q: 'aube inconnue', match: 'any' },
    })
  })

  it('ne montre ni menus ni « Filtres » quand il n’y a rien à filtrer', async () => {
    total = 0
    const wrapper = await mountSuspended(SearchPage, { route: '/search?q=xyzqw' })

    expect(wrapper.find('.filter-bar').exists()).toBe(false)
    expect(wrapper.find('.search-page__filters-button').exists()).toBe(false)
    // Le tri reste.
    expect(wrapper.find('[data-testid="search-sort"]').exists()).toBe(true)
  })

  it('affiche le nombre d’œuvres, la grille, les filtres et la pagination', async () => {
    const wrapper = await mountSuspended(SearchPage, { route: '/search?q=tit&type=series&page=2' })

    expect(wrapper.get('[data-testid="search-count"]').text()).toBe('34 œuvres')
    expect(wrapper.findAll('[data-testid="search-result"]')).toHaveLength(2)
    expect(wrapper.get('[data-testid="menu-type-series"]').element).toMatchObject({
      checked: true,
    })
    expect(wrapper.get('[data-testid="filter-type-series"]').attributes('aria-pressed')).toBe(
      'true',
    )
    expect(wrapper.get('[aria-current="page"]').text()).toBe('2')
    // Liste : page et langue ; compteurs : recherche et filtres seulement.
    expect(requests).toEqual(
      expect.arrayContaining([
        {
          path: '/works',
          query: { q: 'tit', type: 'series', lang: 'fr', page: '2', pageSize: '20' },
        },
        { path: '/works/facets', query: { q: 'tit', type: 'series' } },
      ]),
    )
  })

  it('met à jour l’adresse quand on coche un filtre, et revient à la page 1', async () => {
    const wrapper = await mountSuspended(SearchPage, { route: '/search?q=tit&page=3' })

    await wrapper.get('[data-testid="menu-format-webtoon"]').setValue(true)

    await vi.waitFor(() => expect(useRoute().query).toEqual({ q: 'tit', format: 'webtoon' }))
  })

  it('coche un filtre depuis un bouton de la feuille', async () => {
    const wrapper = await mountSuspended(SearchPage, { route: '/search?q=tit&page=3' })

    await wrapper.get('[data-testid="filter-format-webtoon"]').trigger('click')

    await vi.waitFor(() => expect(useRoute().query).toEqual({ q: 'tit', format: 'webtoon' }))
  })

  it('retire un filtre depuis sa pastille', async () => {
    const wrapper = await mountSuspended(SearchPage, { route: '/search?q=tit&type=series' })

    await wrapper.get('.search-page__chip-remove').trigger('click')

    await vi.waitFor(() => expect(useRoute().query).toEqual({ q: 'tit' }))
  })

  it('ne rend cliquable que la croix de la pastille, pas son libellé', async () => {
    const wrapper = await mountSuspended(SearchPage, { route: '/search?q=tit&type=series' })

    const chip = wrapper.get('.search-page__chip')
    expect(chip.element.tagName).not.toBe('BUTTON')
    const remove = chip.get('button.search-page__chip-remove')
    expect(remove.attributes('aria-label')).toBe('Retirer le filtre Série')
    expect(chip.findAll('button')).toHaveLength(1)
  })

  it('montre le texte cherché en pastille et le retire en gardant les filtres', async () => {
    const wrapper = await mountSuspended(SearchPage, { route: '/search?q=tit&type=series' })

    const chip = wrapper.get('.search-page__query-chip')
    expect(chip.text()).toBe('tit')
    expect(chip.findAll('button')).toHaveLength(1)
    const remove = chip.get('button')
    expect(remove.attributes('aria-label')).toBe('Retirer la recherche tit')
    await remove.trigger('click')

    await vi.waitFor(() => expect(useRoute().query).toEqual({ type: 'series' }))
    expect(wrapper.find('.search-page__query-chip').exists()).toBe(false)
  })

  it('affiche la pastille du texte même sans filtre, et pas pour un texte trop court', async () => {
    const wrapper = await mountSuspended(SearchPage, { route: '/search?q=tit' })
    expect(wrapper.get('.search-page__query-chip').text()).toBe('tit')

    await navigateTo({ path: '/search', query: { q: 'a' } })

    await vi.waitFor(() => expect(wrapper.find('.search-page__query-chip').exists()).toBe(false))
  })

  it('propose les tris, envoie le choix à la liste et revient à la page 1', async () => {
    const wrapper = await mountSuspended(SearchPage, { route: '/search?q=tit&page=3&sort=title' })

    const trigger = wrapper.get('[data-testid="search-sort"]')
    expect(trigger.text()).toBe('Titre (A → Z)')
    await trigger.trigger('click')
    const menu = wrapper.get('.search-page__toolbar [role="listbox"]')
    expect(menu.findAll('[role="option"]').map((option) => option.text())).toEqual([
      'Pertinence',
      'Ajoutées récemment',
      'Les plus suivies',
      'Les mieux notées',
      'Titre (A → Z)',
    ])
    expect(requests).toContainEqual({
      path: '/works',
      query: { q: 'tit', sort: 'title', lang: 'fr', page: '3', pageSize: '20' },
    })
    expect(requests).toContainEqual({ path: '/works/facets', query: { q: 'tit' } })

    await menu.get('[data-value="recent"]').trigger('click')

    await vi.waitFor(() => expect(useRoute().query).toEqual({ q: 'tit', sort: 'recent' }))
  })

  it('referme la feuille de filtres quand la fenêtre passe au format bureau', async () => {
    const listeners: ((event: { matches: boolean }) => void)[] = []
    const original = window.matchMedia
    window.matchMedia = ((query: string) => ({
      media: query,
      matches: false,
      addEventListener: (_: string, listener: (event: { matches: boolean }) => void) =>
        listeners.push(listener),
      removeEventListener: () => undefined,
    })) as unknown as typeof window.matchMedia
    try {
      const wrapper = await mountSuspended(SearchPage, { route: '/search?q=tit' })
      await wrapper.get('.search-page__filters-button').trigger('click')
      const dialog = wrapper.get('dialog').element as HTMLDialogElement
      expect(dialog.open).toBe(true)

      listeners.forEach((listener) => listener({ matches: true }))
      await nextTick()

      expect(dialog.open).toBe(false)
    } finally {
      window.matchMedia = original
    }
  })

  it('compte les choix sur le bouton « Filtres » du mobile', async () => {
    const wrapper = await mountSuspended(SearchPage, {
      route: '/search?q=tit&type=series&status=ongoing',
    })

    const button = wrapper.get('.search-page__filters-button')
    expect(button.text()).toBe('Filtres 2')
    // Its name is what it shows: a label of its own would no longer contain the visible text.
    expect(button.attributes('aria-label')).toBeUndefined()
  })

  it('range les filtres du mobile dans une feuille basse avec pied à deux boutons', async () => {
    const wrapper = await mountSuspended(SearchPage, { route: '/search?q=tit&type=series' })

    const sheet = wrapper.get('dialog.modal--bottom')
    expect(sheet.get('[data-testid="sheet-reset"]').text()).toBe('Effacer')
    expect(sheet.get('[data-testid="sheet-apply"]').text()).toBe('Voir 34 œuvres')

    await sheet.get('[data-testid="sheet-reset"]').trigger('click')

    await vi.waitFor(() => expect(useRoute().query).toEqual({ q: 'tit' }))
  })

  it('affiche l’état sans résultat avec le bouton de proposition inactif', async () => {
    total = 0
    const wrapper = await mountSuspended(SearchPage, { route: '/search?q=xyzqw' })

    expect(wrapper.get('[data-testid="search-count"]').text()).toBe('0 œuvre')
    expect(wrapper.get('[data-testid="search-empty"]').text()).toContain(
      "Cette œuvre n'est pas encore dans Trame",
    )
    const propose = wrapper.get('[data-testid="search-propose"]')
    expect(propose.text()).toBe('Proposer une œuvre')
    expect(propose.attributes('disabled')).toBeDefined()
    expect(wrapper.find('[data-testid="search-result"]').exists()).toBe(false)
  })

  it('annonce l’indisponibilité de la recherche sans afficher le message technique', async () => {
    failing = true
    const wrapper = await mountSuspended(SearchPage, { route: '/search?q=tit' })

    expect(wrapper.text()).toContain('La recherche est indisponible pour le moment.')

    failing = false
    await wrapper.get('[data-testid="search-retry"]').trigger('click')
    await vi.waitFor(() =>
      expect(wrapper.find('[data-testid="search-result"]').exists()).toBe(true),
    )
  })

  it('remplace les résultats par des squelettes pendant un rechargement, puis les rend', async () => {
    const wrapper = await mountSuspended(SearchPage, { route: '/search?q=tit' })
    expect(wrapper.find('[data-testid="search-skeleton"]').exists()).toBe(false)
    const held = createGate()
    gate = held.promise

    await navigateTo({ path: '/search', query: { q: 'autre' } })

    await vi.waitFor(() =>
      expect(wrapper.find('[data-testid="search-skeleton"]').exists()).toBe(true),
    )
    // One placeholder per result of the list being replaced (the endpoint answers two).
    expect(wrapper.findAll('[data-testid="search-skeleton"] .skeleton--cover')).toHaveLength(2)
    expect(wrapper.get('.search-page__results').attributes('aria-busy')).toBe('true')
    expect(wrapper.get('[data-testid="search-skeleton"]').attributes('aria-hidden')).toBe('true')
    expect(wrapper.find('.search-page__pagination').exists()).toBe(false)
    expect(wrapper.find('[data-testid="search-result"]').exists()).toBe(false)

    held.release()
    await vi.waitFor(() =>
      expect(wrapper.find('[data-testid="search-skeleton"]').exists()).toBe(false),
    )
    expect(wrapper.find('[data-testid="search-result"]').exists()).toBe(true)
    expect(wrapper.get('.search-page__results').attributes('aria-busy')).toBe('false')
  })

  it('réinitialise les filtres en gardant la recherche', async () => {
    const wrapper = await mountSuspended(SearchPage, {
      route: '/search?q=tit&type=series&status=ongoing',
    })

    await wrapper.get('[data-testid="filters-clear"]').trigger('click')

    await vi.waitFor(() => expect(useRoute().query).toEqual({ q: 'tit' }))
  })
})
