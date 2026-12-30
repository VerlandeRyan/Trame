import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import SettingsRow from './Row.vue'

describe('SettingsRow', () => {
  it('est un lien quand elle mène à une page', async () => {
    const wrapper = await mountSuspended(SettingsRow, {
      props: { label: 'Fiches du catalogue', to: '/admin/catalogue' },
    })

    expect(wrapper.get('a').attributes('href')).toBe('/admin/catalogue')
    expect(wrapper.get('a').text()).toBe('Fiches du catalogue')
  })

  it('est sinon un bouton, avec la valeur en cours', async () => {
    const wrapper = await mountSuspended(SettingsRow, {
      props: { label: 'Langue', value: 'Français' },
    })

    await wrapper.get('button').trigger('click')

    expect(wrapper.get('button').text()).toContain('Français')
    expect(wrapper.emitted('click')).toHaveLength(1)
  })

  it('reste visible mais sans clic quand la page n’existe pas encore', async () => {
    const wrapper = await mountSuspended(SettingsRow, {
      props: { label: 'Mes propositions', disabled: true },
    })

    expect(wrapper.get('button').attributes('disabled')).toBeDefined()
    expect(wrapper.text()).toBe('Mes propositions')
  })
})
