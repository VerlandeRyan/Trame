import { describe, expect, it } from 'vitest'
import { adminColumnNames, adminGridColumns } from './admin-rows'

describe('adminColumnNames', () => {
  it('donne les colonnes d’une œuvre, sans « Publication » par défaut', () => {
    expect(adminColumnNames('works')).toEqual(['work', 'typeFormat', 'author', 'status'])
  })

  it('ajoute « Publication » à une œuvre quand la liste en a une', () => {
    expect(adminColumnNames('works', { hasPublication: true })).toEqual([
      'work',
      'typeFormat',
      'author',
      'status',
      'publication',
    ])
  })

  it.each(['people', 'publishers'] as const)('donne les colonnes de « %s »', (kind) => {
    expect(adminColumnNames(kind)).toEqual(['name', 'kindLabel', 'works'])
  })
})

describe('adminGridColumns', () => {
  it('place la colonne d’action après celles d’une œuvre', () => {
    expect(adminGridColumns('works')).toBe(
      'minmax(0, 3fr) minmax(0, 1.4fr) minmax(0, 1.2fr) minmax(0, 1fr) 7.5rem',
    )
  })

  it('insère « Publication » avant l’action', () => {
    expect(adminGridColumns('works', { hasPublication: true })).toBe(
      'minmax(0, 3fr) minmax(0, 1.4fr) minmax(0, 1.2fr) minmax(0, 1fr) minmax(0, 1.8fr) 7.5rem',
    )
  })

  it('ajoute la colonne « ⋮ » quand la liste contient une archive', () => {
    expect(adminGridColumns('people', { hasArchive: true })).toBe(
      'minmax(0, 3fr) minmax(0, 1fr) minmax(0, 1fr) 7.5rem 2.5rem',
    )
  })

  it('donne trois colonnes et l’action à une personne ou un éditeur', () => {
    expect(adminGridColumns('publishers')).toBe(
      'minmax(0, 3fr) minmax(0, 1fr) minmax(0, 1fr) 7.5rem',
    )
  })
})
