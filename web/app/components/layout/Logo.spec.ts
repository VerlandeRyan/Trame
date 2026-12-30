import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import LayoutLogo from './Logo.vue'

describe('LayoutLogo', () => {
  it('mène à l’accueil, sous le nom de l’application seul', async () => {
    const wrapper = await mountSuspended(LayoutLogo)
    const link = wrapper.get('a')

    expect(link.attributes('href')).toBe('/')
    expect(link.text()).toBe('Trame')
  })

  it('montre la marque comme une image décorative', async () => {
    const wrapper = await mountSuspended(LayoutLogo)

    expect(wrapper.get('span.layout-logo__mark').attributes('aria-hidden')).toBe('true')
  })
})
