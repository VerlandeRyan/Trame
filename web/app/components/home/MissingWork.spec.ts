import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import HomeMissingWork from './MissingWork.vue'

describe('HomeMissingWork', () => {
  it('annonce la proposition d’œuvre, encore inactive', async () => {
    const wrapper = await mountSuspended(HomeMissingWork)

    const heading = wrapper.get('h2')
    expect(heading.text()).toBe('Une œuvre manque à Trame ?')
    expect(wrapper.get('section').attributes('aria-labelledby')).toBe(heading.attributes('id'))
    const propose = wrapper.get('[data-testid="home-propose"]')
    expect(propose.text()).toBe('Proposer une œuvre')
    expect(propose.attributes('disabled')).toBeDefined()
  })
})
