import { mountSuspended } from '@nuxt/test-utils/runtime'
import { afterEach, describe, expect, it } from 'vitest'
import SettingsThemeRow from './ThemeRow.vue'

describe('SettingsThemeRow', () => {
  afterEach(() => {
    useTheme().theme.value = 'system'
    document.cookie = 'trame.theme=; max-age=0'
  })

  it('propose les trois thèmes, celui en cours coché', async () => {
    const wrapper = await mountSuspended(SettingsThemeRow)
    const choices = wrapper.findAll('input[type="radio"]')

    expect(choices.map((choice) => choice.attributes('aria-label'))).toEqual([
      'Système',
      'Clair',
      'Sombre',
    ])
    expect((choices[0]?.element as HTMLInputElement).checked).toBe(true)
  })

  it('applique le thème choisi', async () => {
    const wrapper = await mountSuspended(SettingsThemeRow)

    await wrapper.get('input[aria-label="Sombre"]').trigger('change')

    expect(useTheme().theme.value).toBe('dark')
  })
})
