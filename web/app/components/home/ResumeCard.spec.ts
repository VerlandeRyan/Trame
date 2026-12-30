import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import type { LibraryEntry } from '~/utils/library'
import type { ListedEntry } from '~/utils/reading-list'
import HomeResumeCard from './ResumeCard.vue'

const READING: LibraryEntry = {
  status: 'reading',
  chaptersRead: 12,
  volumesRead: 0,
  rating: null,
  startedOn: null,
  finishedOn: null,
}

function listed(entry: Partial<LibraryEntry> = {}, totals: Partial<ListedEntry['work']> = {}) {
  return {
    work: {
      id: 1,
      title: 'Œuvre fictive',
      originalTitle: 'Œuvre fictive',
      originalLanguage: 'fr',
      type: 'series',
      status: 'ongoing',
      formats: ['webtoon'],
      coverPath: null,
      mainAuthor: 'Autrice Inventée',
      chapters: null,
      volumes: null,
      ...totals,
    },
    entry: { ...READING, ...entry },
  } as ListedEntry
}

const mountCard = (item: ListedEntry) => mountSuspended(HomeResumeCard, { props: { item } })

describe('HomeResumeCard', () => {
  it('montre le titre, l’auteur et le compteur, sans total tant qu’il est inconnu', async () => {
    const wrapper = await mountCard(listed())

    expect(wrapper.get('h3 a').attributes('href')).toMatch(/^\/work\/1-/)
    expect(wrapper.get('.resume-card__author').text()).toBe('Autrice Inventée')
    expect(wrapper.get('[data-testid="continue-reading-progress"]').text()).toBe('12 chapitres')
    expect(wrapper.get('.resume-card__bar').classes()).toContain('resume-card__bar--open')
  })

  it('donne le total connu et remplit la barre d’autant', async () => {
    const wrapper = await mountCard(listed({}, { chapters: 48 }))

    expect(wrapper.get('[data-testid="continue-reading-progress"]').text()).toBe(
      '12 chapitres sur 48',
    )
    const bar = wrapper.get('.resume-card__bar')
    expect(bar.classes()).not.toContain('resume-card__bar--open')
    expect(bar.attributes('style')).toContain('--done: 25%')
  })

  it('compte les tomes d’une œuvre suivie par tomes, au singulier pour un seul', async () => {
    const wrapper = await mountCard(listed({ chaptersRead: 0, volumesRead: 1 }))

    expect(wrapper.get('[data-testid="continue-reading-progress"]').text()).toBe('1 tome')
    expect(wrapper.get('button').attributes('aria-label')).toBe(
      '+1 : ajouter un tome à Œuvre fictive',
    )
  })

  it('prévient la rangée au +1', async () => {
    const wrapper = await mountCard(listed())

    await wrapper.get('[data-testid="continue-reading-add-one"]').trigger('click')

    expect(wrapper.emitted('addOne')).toHaveLength(1)
  })
})
