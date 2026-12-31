import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import WorkLanguageTag from './LanguageTag.vue'

describe('WorkLanguageTag', () => {
  it('écrit le code d’une langue autre que celle de l’interface, puis « : » à lire', async () => {
    const wrapper = await mountSuspended(WorkLanguageTag, { props: { language: 'en' } })

    const tag = wrapper.get('.language-tag')
    expect(tag.text()).toBe('EN')
    expect(tag.attributes('title')).toBe('Langue originale')
    expect(wrapper.get('.sr-only').text()).toBe(':')
  })

  it('n’écrit rien pour la langue de l’interface', async () => {
    const wrapper = await mountSuspended(WorkLanguageTag, { props: { language: 'fr' } })

    expect(wrapper.text()).toBe('')
  })
})
