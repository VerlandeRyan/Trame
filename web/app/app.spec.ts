import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it, vi } from 'vitest'
import App from './app.vue'

describe('application', () => {
  it('affiche la mise en page par défaut autour de la page courante', async () => {
    const wrapper = await mountSuspended(App, { route: '/' })

    expect(wrapper.find('header').exists()).toBe(true)
    expect(wrapper.get('main#contenu').text()).toContain('La création européenne')
  })

  it('écrit le thème forcé sur l’élément html', async () => {
    const { theme } = useTheme()
    theme.value = 'dark'
    await mountSuspended(App, { route: '/' })

    await vi.waitFor(() => expect(document.documentElement.dataset.theme).toBe('dark'))
    theme.value = 'system'
    await vi.waitFor(() => expect(document.documentElement.dataset.theme).toBeUndefined())
  })
})
