import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import ComponentsPage from './components.vue'

describe('galerie de composants', () => {
  it('présente les composants de base avec des données fictives', async () => {
    const wrapper = await mountSuspended(ComponentsPage)

    expect(wrapper.get('h1').text()).toBe('Composants')
    expect(wrapper.findAll('[role="tab"]')).toHaveLength(3)
    // Three work cards in a row, then the card of a work in progress.
    expect(wrapper.findAll('article')).toHaveLength(4)
    expect(wrapper.text()).toContain('Œuvre fictive 1')
  })

  it("change d'onglet et met à jour les compteurs", async () => {
    const wrapper = await mountSuspended(ComponentsPage)

    await wrapper.findAll('[role="tab"]')[1]!.trigger('click')
    await wrapper.get('[aria-label="Augmenter : Chapitres lus"]').trigger('click')

    expect(wrapper.findAll('[role="tab"]')[1]!.attributes('aria-selected')).toBe('true')
    expect((wrapper.get('[aria-label="Chapitres lus"]').element as HTMLInputElement).value).toBe(
      '13',
    )
  })

  it('met à jour le compteur de tomes', async () => {
    const wrapper = await mountSuspended(ComponentsPage)

    await wrapper.get('[aria-label="Augmenter : Tomes lus"]').trigger('click')

    expect((wrapper.get('[aria-label="Tomes lus"]').element as HTMLInputElement).value).toBe('3')
  })

  it('ouvre et ferme la fenêtre modale', async () => {
    const wrapper = await mountSuspended(ComponentsPage)
    const dialog = wrapper.get('dialog').element as HTMLDialogElement

    await wrapper.get('button.btn--secondary').trigger('click')
    expect(dialog.open).toBe(true)

    await wrapper.get('[aria-label="Fermer"]').trigger('click')
    expect(dialog.open).toBe(false)
  })

  it('saisit une recherche dans le champ', async () => {
    const wrapper = await mountSuspended(ComponentsPage)

    await wrapper.get('#gallery-search').setValue('manga')

    expect((wrapper.get('#gallery-search').element as HTMLInputElement).value).toBe('manga')
  })

  it('présente les squelettes de chargement, ignorés des lecteurs d’écran', async () => {
    const wrapper = await mountSuspended(ComponentsPage)
    const section = wrapper.get('[data-testid="gallery-skeletons"]')

    expect(section.get('h2').text()).toBe('Squelettes de chargement')
    expect(section.find('[data-testid="home-skeleton"]').exists()).toBe(true)
    // Catalogue card, list row and three grid covers, then the featured work and 6 + 8 + 3 shelf covers.
    expect(section.findAll('.skeleton--cover')).toHaveLength(5 + 1 + 17)
    expect(section.find('[data-testid="admin-rows-skeleton"]').exists()).toBe(true)
    expect(section.findAll('[aria-hidden="true"]').length).toBeGreaterThan(0)
    expect(section.find('a, button').exists()).toBe(false)
  })

  it('présente les filtres du catalogue : les menus et ceux de la feuille', async () => {
    const wrapper = await mountSuspended(ComponentsPage)
    const section = wrapper.get('[data-testid="gallery-choices"]')

    expect(section.find('[data-testid="menu-format"]').exists()).toBe(true)
    expect(section.get('[data-testid="filter-type-series"]').attributes('aria-pressed')).toBe(
      'true',
    )

    await section.get('[data-testid="filter-type-oneshot"]').trigger('click')
    expect(section.get('[data-testid="filter-type-oneshot"]').attributes('aria-pressed')).toBe(
      'true',
    )
  })

  it('montre un bouton par statut de lecture', async () => {
    const wrapper = await mountSuspended(ComponentsPage)
    const labels = wrapper.findAll('button').map((button) => button.text())

    for (const status of ['En cours', 'Terminé', 'À lire', 'En pause', 'Abandonné']) {
      expect(labels).toContain(status)
    }
  })
})
