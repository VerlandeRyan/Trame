import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import LayoutTopBar from './TopBar.vue'

describe('LayoutTopBar', () => {
  it('ne porte que le logo', async () => {
    const wrapper = await mountSuspended(LayoutTopBar)

    expect(wrapper.get('header a').text()).toBe('Trame')
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('reste affichée sur grand écran quand la page n’a pas de menu latéral', async () => {
    const wrapper = await mountSuspended(LayoutTopBar, { props: { allWidths: true } })

    expect(wrapper.get('header').classes()).toContain('layout-top-bar--all-widths')
  })
})
