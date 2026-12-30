import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import LayoutLanguageRow from './LanguageRow.vue'

describe('LayoutLanguageRow', () => {
  it('montre la langue en cours sur sa ligne', async () => {
    const wrapper = await mountSuspended(LayoutLanguageRow)

    expect(wrapper.get('[data-testid="language-row"]').text()).toBe('LangueFrançais')
    expect(wrapper.find('dialog[open]').exists()).toBe(false)
  })

  it('ouvre une feuille avec un lien par langue vers la même page', async () => {
    const wrapper = await mountSuspended(LayoutLanguageRow)

    await wrapper.get('[data-testid="language-row"]').trigger('click')

    const links = wrapper.findAll('dialog[open] a')
    expect(links.map((link) => link.attributes('href'))).toEqual(['/', '/en'])
    expect(links[0]?.attributes('aria-current')).toBe('true')
  })
})
