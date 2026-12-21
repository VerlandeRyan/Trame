import { mountSuspended } from '@nuxt/test-utils/runtime'
import { afterEach, describe, expect, it } from 'vitest'
import ThemeButton from './ThemeButton.vue'

describe('ThemeButton', () => {
  afterEach(() => {
    useTheme().theme.value = 'system'
  })

  it('suit le système par défaut et annonce le choix suivant', async () => {
    const wrapper = await mountSuspended(ThemeButton)
    const button = wrapper.get('[data-testid="theme-button"]')
    expect(button.attributes('type')).toBe('button')
    expect(button.attributes('data-theme-choice')).toBe('system')
    expect(button.attributes('aria-label')).toBe('Thème\u00a0: système. Passer au thème clair')
  })

  it('passe au clair, au sombre puis revient au système', async () => {
    const wrapper = await mountSuspended(ThemeButton)
    const button = wrapper.get('[data-testid="theme-button"]')
    await button.trigger('click')
    expect(button.attributes('data-theme-choice')).toBe('light')
    await button.trigger('click')
    expect(button.attributes('data-theme-choice')).toBe('dark')
    expect(button.attributes('aria-label')).toBe('Thème\u00a0: sombre. Passer au thème système')
    await button.trigger('click')
    expect(button.attributes('data-theme-choice')).toBe('system')
  })
})
