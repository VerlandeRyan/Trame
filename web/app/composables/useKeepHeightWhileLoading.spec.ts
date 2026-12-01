import { ref } from 'vue'
import { describe, expect, it } from 'vitest'
import { useKeepHeightWhileLoading } from './useKeepHeightWhileLoading'

describe('useKeepHeightWhileLoading', () => {
  it('ne réserve rien tant que rien ne se charge', () => {
    const minHeight = useKeepHeightWhileLoading(ref({ offsetHeight: 420 }), ref(false))

    expect(minHeight.value).toBeUndefined()
  })

  it('réserve la hauteur de la liste affichée dès que le chargement commence', () => {
    const isLoading = ref(false)
    const minHeight = useKeepHeightWhileLoading(ref({ offsetHeight: 420 }), isLoading)

    isLoading.value = true

    expect(minHeight.value).toBe('420px')
  })

  it('rend la hauteur quand la liste est arrivée', () => {
    const isLoading = ref(false)
    const minHeight = useKeepHeightWhileLoading(ref({ offsetHeight: 420 }), isLoading)

    isLoading.value = true
    isLoading.value = false

    expect(minHeight.value).toBeUndefined()
  })

  it('lit l’élément d’un composant (`$el`)', () => {
    const isLoading = ref(false)
    const minHeight = useKeepHeightWhileLoading(
      ref({ $el: { offsetHeight: 300 } as HTMLElement }),
      isLoading,
    )

    isLoading.value = true

    expect(minHeight.value).toBe('300px')
  })

  it('ne réserve rien sans élément', () => {
    const isLoading = ref(false)
    const minHeight = useKeepHeightWhileLoading(ref(null), isLoading)

    isLoading.value = true

    expect(minHeight.value).toBeUndefined()
  })
})
