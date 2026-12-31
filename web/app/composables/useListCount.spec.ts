import { mountSuspended, registerEndpoint } from '@nuxt/test-utils/runtime'
import { enableAutoUnmount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useListCount } from './useListCount'
import { useSavedWrites } from './useSavedWrites'
import { createGate } from '~/test-support/gate'

let reading = 2
let requests = 0

const Counter = defineComponent({
  setup() {
    const count = useListCount()
    return () => h('p', String(count.value))
  },
})

const signIn = () => {
  useState('auth').value = {
    status: 'authenticated',
    user: { id: 1, handle: 'Lune', role: 'user' },
  }
}

// A counter left mounted would keep reading and counting requests.
enableAutoUnmount(afterEach)

describe('useListCount', () => {
  beforeEach(() => {
    useState('auth').value = { status: 'anonymous' }
    useState('list-count').value = null
    useRuntimeConfig().apiBase = ''
    reading = 2
    requests = 0
    registerEndpoint('/api/v1/me/entries', () => {
      requests += 1
      return {
        items: [],
        statusCounts: { reading, completed: 1, plan_to_read: 0, on_hold: 0, dropped: 0 },
      }
    })
  })

  it('compte les œuvres de ma liste, tous statuts confondus', async () => {
    signIn()
    const wrapper = await mountSuspended(Counter)

    await vi.waitFor(() => expect(wrapper.text()).toBe('3'))
  })

  it('relit le compte après une écriture réussie', async () => {
    signIn()
    const wrapper = await mountSuspended(Counter)
    await vi.waitFor(() => expect(wrapper.text()).toBe('3'))

    reading = 3
    useSavedWrites().value += 1

    await vi.waitFor(() => expect(wrapper.text()).toBe('4'))
  })

  it('ignore une réponse en retard sur une lecture plus récente', async () => {
    const firstAnswer = createGate()
    registerEndpoint('/api/v1/me/entries', async () => {
      requests += 1
      const counted = reading
      if (requests === 1) await firstAnswer.promise
      return {
        items: [],
        statusCounts: { reading: counted, completed: 1, plan_to_read: 0, on_hold: 0, dropped: 0 },
      }
    })
    signIn()
    const wrapper = await mountSuspended(Counter)
    await vi.waitFor(() => expect(requests).toBe(1))

    reading = 3
    useSavedWrites().value += 1
    await vi.waitFor(() => expect(wrapper.text()).toBe('4'))
    firstAnswer.release()
    await new Promise((resolve) => setTimeout(resolve, 50))

    expect(wrapper.text()).toBe('4')
  })

  it('ne demande rien pour un visiteur', async () => {
    const wrapper = await mountSuspended(Counter)

    expect(wrapper.text()).toBe('null')
    expect(requests).toBe(0)
  })
})
