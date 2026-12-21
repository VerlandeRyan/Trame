import { describe, expect, it } from 'vitest'
import { nextTheme, parseTheme, themeAttribute } from './theme'

describe('parseTheme', () => {
  it('reconnaît un thème forcé', () => {
    expect(parseTheme('light')).toBe('light')
    expect(parseTheme('dark')).toBe('dark')
  })

  it('suit le système pour une valeur absente ou inconnue', () => {
    expect(parseTheme(undefined)).toBe('system')
    expect(parseTheme(null)).toBe('system')
    expect(parseTheme('blue')).toBe('system')
    expect(parseTheme(42)).toBe('system')
  })
})

describe('nextTheme', () => {
  it('fait défiler système, clair, sombre, puis revient au système', () => {
    expect(nextTheme('system')).toBe('light')
    expect(nextTheme('light')).toBe('dark')
    expect(nextTheme('dark')).toBe('system')
  })
})

describe('themeAttribute', () => {
  it("n'écrit rien quand le thème suit le système", () => {
    expect(themeAttribute('system')).toBeUndefined()
    expect(themeAttribute('dark')).toBe('dark')
  })
})
