import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import type { WorkSummary } from '~/utils/search'
import WorkCard from './Card.vue'

const work: WorkSummary = {
  id: 7,
  title: 'Aube Fictive',
  originalTitle: 'Aube Fictive',
  originalLanguage: 'fr',
  type: 'series',
  status: 'ongoing',
  formats: ['manga', 'webtoon'],
  coverPath: null,
  mainAuthor: 'Autrice Inventée',
}

describe('WorkCard', () => {
  it('donne le titre lié à la fiche, puis le format, puis l’auteur sur sa ligne', async () => {
    const wrapper = await mountSuspended(WorkCard, { props: { work } })

    const link = wrapper.get('h3 a')
    expect(link.text()).toBe('Aube Fictive')
    expect(link.attributes('href')).toBe('/work/7-aube-fictive')
    expect(link.attributes('title')).toBe('Aube Fictive')
    expect(wrapper.findAll('.work-card__line').map((line) => line.text())).toEqual([
      'Manga, Webtoon',
      'Autrice Inventée',
    ])
  })

  it("transmet l'adresse de la couverture", async () => {
    const wrapper = await mountSuspended(WorkCard, {
      props: { work: { ...work, coverPath: '/covers/c.webp' } },
    })

    expect(wrapper.get('img').attributes('src')).toBe('/covers/c.webp')
  })

  it('n’écrit aucune ligne vide sans format ni auteur', async () => {
    const wrapper = await mountSuspended(WorkCard, {
      props: { work: { ...work, formats: [], mainAuthor: null } },
    })

    expect(wrapper.find('.work-card__line').exists()).toBe(false)
  })

  it('montre la note sur la couverture, sans le nombre de notes', async () => {
    const wrapper = await mountSuspended(WorkCard, {
      props: { work: { ...work, ratingAverage: 9.1 } },
    })

    expect(wrapper.get('.work-card__score .sr-only').text()).toBe('Note moyenne : 9,1/10')
    expect(wrapper.text()).not.toContain('notes')
  })

  it('passe le focus au titre quand le « + » qui l’avait disparaît', async () => {
    const wrapper = await mountSuspended(WorkCard, {
      props: { work, canAdd: true },
      attachTo: document.body,
    })
    wrapper.get('button').element.focus()

    await wrapper.setProps({ canAdd: false })

    expect(document.activeElement).toBe(wrapper.get('h3 a').element)
    wrapper.unmount()
  })

  it('montre le rang sur la couverture et les ajouts du mois sous la carte', async () => {
    const wrapper = await mountSuspended(WorkCard, {
      props: { work, popularity: { rank: 2, additions: 12, isRecent: true } },
    })

    // The list order already says the rank to a screen reader.
    const rank = wrapper.get('.work-card__rank')
    expect(rank.text()).toBe('2')
    expect(rank.attributes('aria-hidden')).toBe('true')
    expect(wrapper.get('.work-card__additions--recent').text()).toBe('+12 ce mois-ci')
  })

  it('compte tous les ajouts quand le classement n’est pas sur la période', async () => {
    const wrapper = await mountSuspended(WorkCard, {
      props: { work, popularity: { rank: 1, additions: 1, isRecent: false } },
    })

    expect(wrapper.get('.work-card__additions').text()).toBe('1 ajout')
    expect(wrapper.find('.work-card__additions--recent').exists()).toBe(false)
  })

  it('propose « + » seulement quand l’ajout est possible, et prévient la page', async () => {
    const without = await mountSuspended(WorkCard, { props: { work } })
    const wrapper = await mountSuspended(WorkCard, { props: { work, canAdd: true } })

    expect(without.find('button').exists()).toBe(false)
    const add = wrapper.get('button')
    expect(add.attributes('aria-label')).toBe('Ajouter « Aube Fictive » à ma liste')
    await add.trigger('click')
    expect(wrapper.emitted('add')).toHaveLength(1)
  })
})
