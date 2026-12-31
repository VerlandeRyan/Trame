import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createGate } from '~/test-support/gate'
import HomePage from './home.vue'

// While set, the home endpoints answer only once it is released: a test sees the loading state.
let gate: Promise<void> | null = null

// Une page restée montée relit ses données quand la connexion change : elle fausserait le test suivant.
enableAutoUnmount(afterEach)

const summary = (id: number, title: string) => ({
  id,
  title,
  originalTitle: title,
  originalLanguage: 'fr',
  type: 'series',
  status: 'ongoing',
  formats: ['manga'],
  coverPath: null,
  authors: ['Autrice Inventée'],
})

// `failing` : points d'accès en panne ; `empty` : l'API n'a aucune donnée pour l'accueil.
let failing: string[] = []
let empty = false
// The popular works are ranked over the last 30 days unless a test says otherwise.
let isRecent = true

function respond<T>(name: string, body: T): T {
  if (failing.includes(name)) {
    throw createError({ statusCode: 500, data: { code: 'INTERNAL_ERROR' } })
  }
  return body
}

const BLOCKS = ['home-featured', 'home-popular', 'home-recent', 'home-top-rated']

describe("page d'accueil", () => {
  let initialValue: boolean

  beforeEach(() => {
    initialValue = useRuntimeConfig().public.componentGallery
    useRuntimeConfig().apiBase = ''
    failing = []
    empty = false
    isRecent = true
    gate = null
    // Les données de la page sont gardées par clé entre deux montages : chaque test repart de zéro.
    clearNuxtData()
    registerEndpoint('/api/v1/works/featured', async () => {
      await gate
      return respond('featured', {
        items: empty
          ? []
          : [
              {
                ...summary(1, 'Aube Fictive'),
                synopsis: 'Résumé fictif.',
                recentAdditions: 4,
                isPopular: true,
              },
            ],
      })
    })
    registerEndpoint('/api/v1/works/popular', () =>
      respond('popular', {
        isRecent,
        items: empty ? [] : [{ ...summary(4, 'Comète Fictive'), additions: 7 }],
      }),
    )
    registerEndpoint('/api/v1/works/top-rated', () =>
      respond('top-rated', {
        items: empty
          ? []
          : [{ ...summary(2, 'Brume Fictive'), ratingAverage: 8.5, ratingCount: 12 }],
      }),
    )
    registerEndpoint('/api/v1/works', () =>
      respond('works', {
        items: empty ? [] : [summary(3, 'Crépuscule Fictif')],
        page: 1,
        pageSize: 6,
        total: 1,
        approximate: false,
      }),
    )
  })

  afterEach(() => {
    useRuntimeConfig().public.componentGallery = initialValue
  })

  it('accueille le visiteur avec le titre, la recherche et la création de liste', async () => {
    const wrapper = await mountSuspended(HomePage)

    expect(wrapper.get('[data-testid="home-title"]').text()).toBe(
      'La création européenne, à suivre en un seul endroit',
    )
    expect(wrapper.find('[role="combobox"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="home-create-list"]').exists()).toBe(true)
  })

  it('propose au visiteur d’ajouter chaque œuvre, après connexion', async () => {
    const wrapper = await mountSuspended(HomePage)
    const add = wrapper.findAll('[data-testid="work-card-add"]')
    expect(add).toHaveLength(3)

    await add[0]!.trigger('click')

    expect(useSignInModal().value).toBe(true)
    useSignInModal().value = false
  })

  it('montre des squelettes à la place des blocs quand la langue change, puis les œuvres', async () => {
    const wrapper = await mountSuspended(HomePage)
    expect(wrapper.find('[data-testid="home-skeleton"]').exists()).toBe(false)
    const held = createGate()
    gate = held.promise

    await useNuxtApp().$i18n.setLocale('en')

    await vi.waitFor(() =>
      expect(wrapper.find('[data-testid="home-skeleton"]').exists()).toBe(true),
    )
    expect(wrapper.find('[data-testid="home-featured"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="home-recent"]').exists()).toBe(false)
    expect(wrapper.get('.home__body').attributes('aria-busy')).toBe('true')

    held.release()
    await vi.waitFor(() =>
      expect(wrapper.find('[data-testid="home-skeleton"]').exists()).toBe(false),
    )
    expect(wrapper.find('[data-testid="home-featured"]').exists()).toBe(true)
    await useNuxtApp().$i18n.setLocale('fr')
  })

  it("affiche tous les blocs quand l'API a des données", async () => {
    const wrapper = await mountSuspended(HomePage)

    for (const id of BLOCKS) expect(wrapper.find(`[data-testid="${id}"]`).exists(), id).toBe(true)
    expect(wrapper.find('[data-testid="home-missing"]').exists()).toBe(true)
  })

  it('masque les blocs sans donnée', async () => {
    empty = true

    const wrapper = await mountSuspended(HomePage)

    for (const id of BLOCKS) expect(wrapper.find(`[data-testid="${id}"]`).exists(), id).toBe(false)
    expect(wrapper.find('[data-testid="home-missing"]').exists()).toBe(true)
  })

  it('mène de chaque rayon au catalogue trié de la même façon', async () => {
    const wrapper = await mountSuspended(HomePage)

    const links = ['home-popular', 'home-recent', 'home-top-rated'].map((id) => {
      const link = wrapper.get(`[data-testid="${id}"] .section-head__link`)
      return [link.text(), link.attributes('href'), link.attributes('aria-label')]
    })
    expect(links).toEqual([
      ['Tout voir', '/search?sort=popular', 'Tout voir : Populaire en ce moment'],
      ['Tout voir', '/search?sort=recent', 'Tout voir : Ajoutées au catalogue'],
      ['Tout voir', '/search?sort=rating', 'Tout voir : Les mieux notées'],
    ])
  })

  it('range « Populaire en ce moment » avant les nouveautés', async () => {
    const wrapper = await mountSuspended(HomePage)

    const popular = wrapper.get('[data-testid="home-popular"]')
    expect(popular.get('h2').text()).toBe('Populaire en ce moment')
    expect(popular.get('.work-card__rank').text()).toBe('1')
    expect(popular.get('.work-card__additions').text()).toBe('+7 ce mois-ci')
    const order = wrapper
      .findAll('[data-testid="home-popular"], [data-testid="home-recent"]')
      .map((row) => row.attributes('data-testid'))
    expect(order).toEqual(['home-popular', 'home-recent'])
  })

  it('l’intitule « Populaire » quand le classement porte sur tous les ajouts', async () => {
    isRecent = false

    const wrapper = await mountSuspended(HomePage)

    const popular = wrapper.get('[data-testid="home-popular"]')
    expect(popular.get('h2').text()).toBe('Populaire')
    expect(popular.get('.work-card__additions').text()).toBe('7 ajouts')
  })

  it("masque seulement le bloc dont l'appel échoue", async () => {
    failing = ['top-rated']

    const wrapper = await mountSuspended(HomePage)

    expect(wrapper.find('[data-testid="home-top-rated"]').exists()).toBe(false)
    expect(wrapper.find('[data-testid="home-recent"]').exists()).toBe(true)
  })

  describe('membre connecté', () => {
    const MEMBER = { status: 'authenticated', user: { id: 1, handle: 'lectrice', role: 'user' } }
    const reading = {
      work: { ...summary(9, 'Lanterne Fictive'), chapters: null, volumes: null },
      entry: {
        status: 'reading',
        chaptersRead: 4,
        volumesRead: 0,
        rating: null,
        startedOn: null,
        finishedOn: null,
      },
    }
    const counts = (reading: number, plan: number) => ({
      reading,
      completed: 0,
      plan_to_read: plan,
      on_hold: 0,
      dropped: 0,
    })
    let entriesPage: { items: unknown[]; statusCounts: unknown } | null = null

    beforeEach(() => {
      useState('auth').value = MEMBER
      entriesPage = { items: [reading], statusCounts: counts(1, 0) }
      registerEndpoint('/api/v1/me/entries', () => {
        if (entriesPage === null) {
          throw createError({ statusCode: 500, data: { code: 'INTERNAL_ERROR' } })
        }
        return entriesPage
      })
    })

    // Une page montée relit ses données quand la connexion change : on la démonte avant de la changer.
    const mounted: { unmount: () => void }[] = []
    async function mountHome() {
      const wrapper = await mountSuspended(HomePage)
      mounted.push(wrapper)
      return wrapper
    }

    afterEach(() => {
      for (const wrapper of mounted.splice(0)) wrapper.unmount()
      useState('auth').value = { status: 'anonymous' }
    })

    it('salue le membre, résume sa liste et montre « Reprendre », sans rien du visiteur', async () => {
      const wrapper = await mountHome()

      expect(wrapper.get('[data-testid="home-title"]').text()).toBe('Bon retour, lectrice')
      expect(wrapper.get('[data-testid="home-intro"]').text()).toBe('1 lecture en cours.')
      expect(wrapper.findAll('[data-testid="continue-reading-work"]')).toHaveLength(1)
      for (const id of ['home-create-list', 'home-empty']) {
        expect(wrapper.find(`[data-testid="${id}"]`).exists(), id).toBe(false)
      }
    })

    it('ne propose pas d’ajouter une œuvre déjà dans la liste', async () => {
      registerEndpoint('/api/v1/me/entries/listed', () => ({ workIds: [3] }))

      const wrapper = await mountHome()

      const [recent, topRated] = [
        wrapper.get('[data-testid="home-recent"]'),
        wrapper.get('[data-testid="home-top-rated"]'),
      ]
      expect(recent.find('[data-testid="work-card-add"]').exists()).toBe(false)
      expect(topRated.find('[data-testid="work-card-add"]').exists()).toBe(true)
    })

    it('souhaite la bienvenue, sans « Reprendre », quand la liste est vide', async () => {
      entriesPage = { items: [], statusCounts: counts(0, 0) }

      const wrapper = await mountHome()

      expect(wrapper.get('[data-testid="home-title"]').text()).toBe('Bienvenue sur Trame, lectrice')
      expect(wrapper.get('[data-testid="home-intro"]').text()).toBe(
        'Ta liste est vide pour l’instant : ajoute ton premier titre.',
      )
      expect(wrapper.find('[data-testid="home-empty"]').exists()).toBe(true)
      expect(wrapper.find('[data-testid="home-continue-reading"]').exists()).toBe(false)
    })

    it('met à jour le résumé de la liste dès qu’un « + » ajoute une œuvre', async () => {
      entriesPage = { items: [], statusCounts: counts(0, 0) }
      registerEndpoint('/api/v1/me/entries/listed', () => ({ workIds: [] }))
      registerEndpoint('/api/v1/works/4/entry', { method: 'PUT', handler: () => ({}) })
      const wrapper = await mountHome()

      await wrapper
        .get('[data-testid="home-popular"] [data-testid="work-card-add"]')
        .trigger('click')

      expect(wrapper.get('[data-testid="home-title"]').text()).toBe('Bon retour, lectrice')
      expect(wrapper.get('[data-testid="home-intro"]').text()).toBe(
        'Aucune lecture en cours, 1 qui attend son tour.',
      )
    })

    it('garde « Bon retour » sans bande quand rien n’est en cours mais que la liste existe', async () => {
      entriesPage = { items: [], statusCounts: counts(0, 2) }

      const wrapper = await mountHome()

      expect(wrapper.get('[data-testid="home-title"]').text()).toBe('Bon retour, lectrice')
      expect(wrapper.get('[data-testid="home-intro"]').text()).toBe(
        'Aucune lecture en cours, 2 qui attendent leur tour.',
      )
      expect(wrapper.get('[data-testid="home-continue-reading"]').attributes('style')).toContain(
        'none',
      )
    })

    it("n'affiche pas « liste vide » quand la lecture de la liste échoue", async () => {
      entriesPage = null

      const wrapper = await mountHome()

      expect(wrapper.get('[data-testid="home-title"]').text()).toBe('Bon retour, lectrice')
      expect(wrapper.get('[data-testid="home-intro"]').text()).toBe(
        'Où en es-tu dans tes lectures ?',
      )
      expect(wrapper.find('[data-testid="home-continue-reading"]').exists()).toBe(false)
      expect(wrapper.find('[data-testid="home-empty"]').exists()).toBe(false)
    })
  })

  it('ne propose jamais de lien vers la galerie de composants', async () => {
    useRuntimeConfig().public.componentGallery = true

    const wrapper = await mountSuspended(HomePage)

    expect(wrapper.find('a[href="/components"]').exists()).toBe(false)
  })
})
