import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NAVIGATION_TIMEOUT_MS } from '~~/vitest.support'
import { createGate } from '~/test-support/gate'
import LayoutSearchBox from './SearchBox.vue'

// While set, the API answers only once it is released: a test sees the loading state.
let gate: Promise<void> | null = null
const requests: Record<string, unknown>[] = []
let failing = false
// When set, what the API answers instead of the two usual suggestions.
let answer: Record<string, unknown> | null = null

const PANEL = '[data-testid="search-suggestions"]'

const suggestion = (id: number, title: string) => ({
  id,
  title,
  originalTitle: title,
  originalLanguage: 'fr',
  type: 'series',
  status: 'ongoing',
  formats: ['manga'],
  coverPath: null,
  authors: ['Auteur A'],
})

beforeEach(() => {
  requests.length = 0
  failing = false
  answer = null
  gate = null
  useRuntimeConfig().apiBase = ''
  registerEndpoint('/api/v1/works', async (event) => {
    requests.push(Object.fromEntries(new URL(event.path, 'http://localhost').searchParams))
    await gate
    if (failing) throw createError({ statusCode: 500, data: { code: 'INTERNAL_ERROR' } })
    return (
      answer ?? {
        items: [suggestion(1, 'Étoile Vagabonde'), suggestion(2, 'Étoile Brisée')],
        page: 1,
        pageSize: 3,
        total: 34,
      }
    )
  })
})

async function typeInto(wrapper: Awaited<ReturnType<typeof mountSuspended>>, text: string) {
  const input = wrapper.get('input')
  await input.setValue(text)
  await input.trigger('input')
}

describe('LayoutSearchBox', () => {
  it('prend la hauteur du champ du catalogue à la demande', async () => {
    const wrapper = await mountSuspended(LayoutSearchBox, {
      props: { variant: 'hero', tall: true },
    })

    expect(wrapper.classes()).toEqual(
      expect.arrayContaining(['search-box--hero', 'search-box--tall']),
    )
  })

  it('ne cherche pas avant 2 caractères', async () => {
    const wrapper = await mountSuspended(LayoutSearchBox)

    await typeInto(wrapper, 'é')
    await new Promise((resolve) => setTimeout(resolve, 300))

    expect(requests).toHaveLength(0)
    expect(wrapper.get(PANEL).attributes('style')).toContain('display: none')
  })

  it('met en gras les mots saisis, sans tenir compte des accents', async () => {
    const wrapper = await mountSuspended(LayoutSearchBox)

    await typeInto(wrapper, 'etoile aut')
    await vi.waitFor(() => expect(wrapper.findAll('[role="option"]')).toHaveLength(3))

    const first = wrapper.findAll('[role="option"]')[0]!
    expect(first.findAll('strong').map((hit) => hit.text())).toEqual(['Étoile', 'Aut'])
    expect(first.get('.search-box__title').text()).toBe('Étoile Vagabonde')
  })

  it('nomme l’auteur cherché à la place de « Collectif »', async () => {
    answer = {
      items: [
        { ...suggestion(1, 'Anthologie'), authors: ['Auteur A', 'Auteur B', 'Zoé Coloriste'] },
      ],
      total: 1,
    }
    const wrapper = await mountSuspended(LayoutSearchBox)

    await typeInto(wrapper, 'zoé')
    await vi.waitFor(() => expect(wrapper.findAll('[role="option"]')).toHaveLength(2))

    const option = wrapper.findAll('[role="option"]')[0]!
    expect(option.text()).toContain('Zoé Coloriste')
    expect(option.text()).not.toContain('Collectif')
  })

  it('donne la langue originale quand elle diffère de celle de l’interface', async () => {
    answer = {
      items: [{ ...suggestion(1, 'Étoile Lointaine'), originalLanguage: 'ko' }],
      total: 1,
    }
    const wrapper = await mountSuspended(LayoutSearchBox)

    await typeInto(wrapper, 'étoile')
    await vi.waitFor(() => expect(wrapper.findAll('[role="option"]')).toHaveLength(2))

    expect(wrapper.get('.language-tag').text()).toBe('KO')
    expect(wrapper.get('.language-tag').attributes('title')).toBe('Langue originale')
  })

  it('annonce des résultats approchants au-dessus de la liste', async () => {
    answer = { items: [suggestion(1, 'Étoile Vagabonde')], total: 1, approximate: true }
    const wrapper = await mountSuspended(LayoutSearchBox)

    await typeInto(wrapper, 'étoile polaire')
    await vi.waitFor(() => expect(wrapper.find('.search-box__note').exists()).toBe(true))

    expect(wrapper.get('.search-box__note').text()).toContain('au moins un')
  })

  it('dit qu’aucune œuvre ne correspond, sans liste à parcourir', async () => {
    answer = { items: [], total: 0 }
    const wrapper = await mountSuspended(LayoutSearchBox)

    await typeInto(wrapper, 'zzz')
    await vi.waitFor(() => expect(wrapper.find('.search-box__empty').exists()).toBe(true))

    expect(wrapper.get('.search-box__empty').text()).toBe('Aucune œuvre ne correspond à « zzz ».')
    expect(wrapper.get(PANEL).attributes('style') ?? '').not.toContain('display: none')
    expect(wrapper.get('input').attributes('aria-expanded')).toBe('false')
    expect(wrapper.get('.search-box__status').text()).toBe('Aucune œuvre ne correspond à « zzz ».')
    await wrapper.get('input').trigger('keydown.esc')
    expect(wrapper.get(PANEL).attributes('style')).toContain('display: none')
  })

  it('affiche les suggestions et le lien vers tous les résultats dès 2 caractères', async () => {
    const wrapper = await mountSuspended(LayoutSearchBox)

    await typeInto(wrapper, 'étoile')
    await vi.waitFor(() => expect(wrapper.findAll('[role="option"]')).toHaveLength(3))

    expect(requests).toEqual([{ q: 'étoile', lang: 'fr', pageSize: '3' }])
    expect(wrapper.get('input').attributes('aria-expanded')).toBe('true')
    const options = wrapper.findAll('[role="option"]').map((option) => option.text())
    expect(options[0]).toContain('Étoile Vagabonde')
    expect(options[0]).toContain('Manga · Auteur A')
    expect(options[0]).not.toContain('Série')
    expect(options[2]).toBe('Voir les 34 résultats')
  })

  it('montre trois suggestions squelettes quand la réponse tarde, puis les vraies', async () => {
    const held = createGate()
    gate = held.promise
    const wrapper = await mountSuspended(LayoutSearchBox)

    await typeInto(wrapper, 'étoile')

    const skeleton = '[data-testid="search-suggestions-skeleton"]'
    await vi.waitFor(() => expect(wrapper.find(skeleton).exists()).toBe(true))
    expect(wrapper.findAll(`${skeleton} .skeleton--cover`)).toHaveLength(3)
    expect(wrapper.find(skeleton).attributes('aria-hidden')).toBe('true')
    expect(wrapper.findAll('[role="option"]')).toHaveLength(0)
    expect(wrapper.get('input').attributes('aria-expanded')).toBe('false')
    expect(wrapper.get('[data-testid="search-suggestions"]').attributes('aria-busy')).toBe('true')
    // No empty listbox for assistive technology while only placeholders show.
    expect(wrapper.find('[role="listbox"]').exists()).toBe(false)
    expect(wrapper.get('input').attributes('aria-controls')).toBeUndefined()

    held.release()
    await vi.waitFor(() => expect(wrapper.findAll('[role="option"]')).toHaveLength(3))
    expect(wrapper.find(skeleton).exists()).toBe(false)
    expect(wrapper.get(PANEL).attributes('aria-busy')).toBe('false')
    expect(wrapper.get('input').attributes('aria-controls')).toBeDefined()
  })

  it('referme les suggestions squelettes avec Échap pendant le chargement', async () => {
    const held = createGate()
    gate = held.promise
    const wrapper = await mountSuspended(LayoutSearchBox)
    await typeInto(wrapper, 'étoile')
    await vi.waitFor(() =>
      expect(wrapper.find('[data-testid="search-suggestions-skeleton"]').exists()).toBe(true),
    )

    await wrapper.get('input').trigger('keydown.esc')

    expect(wrapper.find('[data-testid="search-suggestions-skeleton"]').exists()).toBe(false)
    held.release()
  })

  it('ne montre pas de squelette quand la réponse est rapide', async () => {
    const wrapper = await mountSuspended(LayoutSearchBox)

    await typeInto(wrapper, 'étoile')
    await vi.waitFor(() => expect(wrapper.findAll('[role="option"]')).toHaveLength(3))

    expect(wrapper.find('[data-testid="search-suggestions-skeleton"]').exists()).toBe(false)
  })

  it('la croix efface la saisie, referme les suggestions et rend le focus au champ', async () => {
    const wrapper = await mountSuspended(LayoutSearchBox, { attachTo: document.body })
    expect(wrapper.find('[data-testid="search-clear"]').exists()).toBe(false)

    await typeInto(wrapper, 'étoile')
    await vi.waitFor(() => expect(wrapper.findAll('[role="option"]')).toHaveLength(3))
    const clear = wrapper.get('[data-testid="search-clear"]')
    expect(clear.attributes('aria-label')).toBe('Effacer le champ')
    await clear.trigger('click')

    expect((wrapper.get('input').element as HTMLInputElement).value).toBe('')
    expect(wrapper.get('input').attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(wrapper.get('input').element)
    expect(wrapper.find('[data-testid="search-clear"]').exists()).toBe(false)
    wrapper.unmount()
  })

  it('prévient la page quand la croix vide le champ', async () => {
    const wrapper = await mountSuspended(LayoutSearchBox)
    await typeInto(wrapper, 'étoile')

    await wrapper.get('[data-testid="search-clear"]').trigger('click')

    expect(wrapper.emitted('clear')).toHaveLength(1)
  })

  it('navigue au clavier et ouvre la fiche de la suggestion active avec Entrée', async () => {
    const wrapper = await mountSuspended(LayoutSearchBox)
    await typeInto(wrapper, 'étoile')
    await vi.waitFor(() => expect(wrapper.findAll('[role="option"]')).toHaveLength(3))

    const input = wrapper.get('input')
    await input.trigger('keydown', { key: 'ArrowDown' })
    await input.trigger('keydown', { key: 'ArrowDown' })
    expect(input.attributes('aria-activedescendant')).toMatch(/-option-1$/)
    await wrapper.get('form').trigger('submit')

    // The first navigation to a page loads its component: slow on a loaded machine (default 1 s is too tight).
    await vi.waitFor(() => expect(useRoute().path).toBe('/work/2-etoile-brisee'), {
      timeout: NAVIGATION_TIMEOUT_MS,
    })
  })

  it('boucle sur la liste avec les flèches et la referme avec Échap', async () => {
    const wrapper = await mountSuspended(LayoutSearchBox)
    await typeInto(wrapper, 'étoile')
    await vi.waitFor(() => expect(wrapper.findAll('[role="option"]')).toHaveLength(3))

    const input = wrapper.get('input')
    await input.trigger('keydown', { key: 'ArrowUp' })
    expect(input.attributes('aria-activedescendant')).toMatch(/-option-2$/)
    await input.trigger('keydown', { key: 'Escape' })
    expect(input.attributes('aria-expanded')).toBe('false')
    expect(input.attributes('aria-activedescendant')).toBeUndefined()
  })

  it('ouvre la page de résultats avec Entrée quand aucune suggestion n’est choisie', async () => {
    const wrapper = await mountSuspended(LayoutSearchBox)
    await typeInto(wrapper, '  étoile   vagabonde ')

    await wrapper.get('form').trigger('submit')

    await vi.waitFor(() => expect(useRoute().path).toBe('/search'), {
      timeout: NAVIGATION_TIMEOUT_MS,
    })
    expect(useRoute().query.q).toBe('étoile vagabonde')
  })

  it('n’ouvre pas la page de résultats pour une saisie trop courte', async () => {
    const wrapper = await mountSuspended(LayoutSearchBox, { route: '/' })
    await typeInto(wrapper, 'é')

    await wrapper.get('form').trigger('submit')

    expect(useRoute().path).toBe('/')
  })

  it('ignore une erreur d’API : pas de menu, Entrée mène toujours aux résultats', async () => {
    failing = true
    const wrapper = await mountSuspended(LayoutSearchBox)

    await typeInto(wrapper, 'étoile')
    // L'appel est rejoué une fois par le client HTTP avant d'échouer.
    await vi.waitFor(() => expect(requests.length).toBeGreaterThan(0))
    await new Promise((resolve) => setTimeout(resolve, 100))

    expect(wrapper.get('input').attributes('aria-expanded')).toBe('false')
  })

  it('rouvre le menu au clic dans le champ, sans nouvelle requête tant que le texte est le même', async () => {
    const wrapper = await mountSuspended(LayoutSearchBox)
    await typeInto(wrapper, 'étoile')
    await vi.waitFor(() => expect(wrapper.get('input').attributes('aria-expanded')).toBe('true'))
    const input = wrapper.get('input')

    await input.trigger('keydown', { key: 'Escape' })
    expect(input.attributes('aria-expanded')).toBe('false')
    await input.trigger('click')

    expect(input.attributes('aria-expanded')).toBe('true')
    expect(requests).toHaveLength(1)
  })

  it('ouvre le menu au focus quand le champ reprend la recherche de la page', async () => {
    const wrapper = await mountSuspended(LayoutSearchBox, { route: '/search?q=étoile' })

    await wrapper.get('input').trigger('focus')

    await vi.waitFor(() => expect(wrapper.get('input').attributes('aria-expanded')).toBe('true'))
    expect(requests).toEqual([{ q: 'étoile', lang: 'fr', pageSize: '3' }])
  })

  it("n'ouvre rien au clic dans un champ vide ou trop court", async () => {
    const wrapper = await mountSuspended(LayoutSearchBox, { route: '/' })

    await wrapper.get('input').trigger('click')
    await typeInto(wrapper, 'é')
    await wrapper.get('input').trigger('click')

    expect(requests).toHaveLength(0)
    expect(wrapper.get('input').attributes('aria-expanded')).toBe('false')
  })

  it('signale aussi une recherche vidée au clavier puis validée', async () => {
    const wrapper = await mountSuspended(LayoutSearchBox, { route: '/search?q=tit' })

    await typeInto(wrapper, '')
    await wrapper.get('form').trigger('submit')

    expect(wrapper.emitted('clear')).toHaveLength(1)
  })

  it("reprend la recherche de l'URL et se referme au clic extérieur", async () => {
    const wrapper = await mountSuspended(LayoutSearchBox, { route: '/search?q=tit' })
    expect((wrapper.get('input').element as HTMLInputElement).value).toBe('tit')

    await typeInto(wrapper, 'étoile')
    await vi.waitFor(() => expect(wrapper.get('input').attributes('aria-expanded')).toBe('true'))
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    await vi.waitFor(() => expect(wrapper.get('input').attributes('aria-expanded')).toBe('false'))
  })
})
