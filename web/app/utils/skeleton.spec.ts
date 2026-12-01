import { describe, expect, it } from 'vitest'
import { skeletonCount } from './skeleton'

describe('skeletonCount', () => {
  it('suit le nombre d’éléments de la liste qu’elle remplace', () => {
    expect(skeletonCount(3, 20, 5)).toBe(3)
  })

  it('ne dépasse pas le plafond', () => {
    expect(skeletonCount(50, 20, 5)).toBe(20)
  })

  it('prend le nombre par défaut quand la liste précédente était vide', () => {
    expect(skeletonCount(0, 20, 5)).toBe(5)
  })
})
