import { nextTick, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useHasFailedNewQuery, useIsLoadingNewQuery } from './useIsLoadingNewQuery'

describe('useHasFailedNewQuery', () => {
  it('est vrai quand le chargement d’une autre requête échoue', async () => {
    const status = ref('success')
    const key = ref('a')
    const hasFailed = useHasFailedNewQuery(status, key)

    key.value = 'b'
    status.value = 'pending'
    status.value = 'error'
    await nextTick()

    expect(hasFailed.value).toBe(true)
  })

  it('est faux quand la même requête échoue (la liste affichée est la bonne)', async () => {
    const status = ref('success')
    const hasFailed = useHasFailedNewQuery(status, ref('a'))

    status.value = 'pending'
    status.value = 'error'
    await nextTick()

    expect(hasFailed.value).toBe(false)
  })

  it('redevient faux quand un nouvel essai aboutit', async () => {
    const status = ref('success')
    const key = ref('a')
    const hasFailed = useHasFailedNewQuery(status, key)
    key.value = 'b'
    status.value = 'error'
    await nextTick()
    expect(hasFailed.value).toBe(true)

    status.value = 'pending'
    status.value = 'success'
    await nextTick()

    expect(hasFailed.value).toBe(false)
  })
})

describe('useIsLoadingNewQuery', () => {
  it('est faux quand rien ne se charge', () => {
    const isLoading = useIsLoadingNewQuery(ref('success'), ref('a'))

    expect(isLoading.value).toBe(false)
  })

  it('est vrai pendant le chargement d’une autre requête, faux une fois la liste arrivée', async () => {
    const status = ref('success')
    const key = ref('a')
    const isLoading = useIsLoadingNewQuery(status, key)

    key.value = 'b'
    status.value = 'pending'
    expect(isLoading.value).toBe(true)

    status.value = 'success'
    await nextTick()
    expect(isLoading.value).toBe(false)
  })

  it('reste faux quand la même requête se relit (nouvel essai, resynchronisation)', () => {
    const status = ref('success')
    const isLoading = useIsLoadingNewQuery(status, ref('a'))

    status.value = 'pending'

    expect(isLoading.value).toBe(false)
  })

  it('reste vrai si la requête change encore avant l’arrivée de la première', async () => {
    const status = ref('success')
    const key = ref('a')
    const isLoading = useIsLoadingNewQuery(status, key)

    key.value = 'b'
    status.value = 'pending'
    key.value = 'c'
    await nextTick()

    expect(isLoading.value).toBe(true)
  })

  describe('avec un délai', () => {
    afterEach(() => vi.useRealTimers())

    it('n’annonce le chargement qu’une fois le délai écoulé', () => {
      vi.useFakeTimers()
      const status = ref('success')
      const key = ref('a')
      const isLoading = useIsLoadingNewQuery(status, key, 150)

      key.value = 'b'
      status.value = 'pending'
      expect(isLoading.value).toBe(false)

      vi.advanceTimersByTime(149)
      expect(isLoading.value).toBe(false)
      vi.advanceTimersByTime(1)
      expect(isLoading.value).toBe(true)
    })

    it('ne l’annonce jamais quand la réponse arrive avant le délai', async () => {
      vi.useFakeTimers()
      const status = ref('success')
      const key = ref('a')
      const isLoading = useIsLoadingNewQuery(status, key, 150)

      key.value = 'b'
      status.value = 'pending'
      vi.advanceTimersByTime(100)
      status.value = 'success'
      await nextTick()
      vi.advanceTimersByTime(500)

      expect(isLoading.value).toBe(false)
    })

    it('cesse de l’annoncer quand la liste arrive', async () => {
      vi.useFakeTimers()
      const status = ref('success')
      const key = ref('a')
      const isLoading = useIsLoadingNewQuery(status, key, 150)

      key.value = 'b'
      status.value = 'pending'
      vi.advanceTimersByTime(150)
      expect(isLoading.value).toBe(true)
      status.value = 'success'
      await nextTick()

      expect(isLoading.value).toBe(false)
    })
  })

  it('garde la liste affichée après un échec, jusqu’à ce qu’une requête aboutisse', async () => {
    const status = ref('success')
    const key = ref('a')
    const isLoading = useIsLoadingNewQuery(status, key)

    key.value = 'b'
    status.value = 'pending'
    status.value = 'error'
    await nextTick()
    expect(isLoading.value).toBe(false)

    status.value = 'pending'
    expect(isLoading.value).toBe(true)
    status.value = 'success'
    await nextTick()
    expect(isLoading.value).toBe(false)
  })
})
