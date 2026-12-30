import { describe, expect, it } from 'vitest'
import { isTabCurrent, navSectionOf } from './navigation'

describe('navSectionOf', () => {
  it.each([
    ['home', 'home'],
    ['search', 'catalogue'],
    ['work-slug', 'catalogue'],
    ['list', 'list'],
    ['settings', 'settings'],
    ['admin-catalogue', 'admin'],
    ['admin-catalogue-kind-id', 'admin'],
    ['signin', 'signin'],
  ])('range la page %s dans la rubrique %s', (routeName, section) => {
    expect(navSectionOf(routeName, undefined, 'Lune')).toBe(section)
  })

  it('range mon profil dans « profil », sans tenir compte de la casse', () => {
    expect(navSectionOf('u-handle', 'lune', 'Lune')).toBe('profile')
  })

  it.each([
    ['u-handle', 'Autre'],
    ['u-handle-list', 'Autre'],
  ])('ne range la page %s d’un autre membre nulle part', (routeName, handle) => {
    expect(navSectionOf(routeName, handle, 'Lune')).toBeNull()
  })

  it('ne range nulle part le profil vu par un visiteur, ni une page inconnue', () => {
    expect(navSectionOf('u-handle', 'Lune', null)).toBeNull()
    expect(navSectionOf('components', undefined, 'Lune')).toBeNull()
    expect(navSectionOf(undefined, undefined, null)).toBeNull()
  })
})

describe('isTabCurrent', () => {
  it.each(['profile', 'settings', 'admin'] as const)(
    'garde l’onglet « Profil » courant sur la rubrique %s',
    (section) => {
      expect(isTabCurrent('profile', section)).toBe(true)
    },
  )

  it('ne marque sinon que l’onglet de la rubrique affichée', () => {
    expect(isTabCurrent('catalogue', 'catalogue')).toBe(true)
    expect(isTabCurrent('home', 'catalogue')).toBe(false)
    expect(isTabCurrent('signin', 'signin')).toBe(true)
    expect(isTabCurrent('profile', null)).toBe(false)
  })
})
