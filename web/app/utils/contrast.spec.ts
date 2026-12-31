import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { contrastRatio, mixColors } from './contrast'

// Vitest s'exécute depuis `web/` ; `import.meta.url` n'est pas un fichier dans l'environnement Nuxt.
const tokens = readFileSync(resolve(process.cwd(), 'app/assets/styles/_tokens.scss'), 'utf8')
const darkStart = tokens.indexOf('@mixin dark-theme')
const themes = {
  clair: tokens.slice(0, darkStart),
  sombre: tokens.slice(darkStart),
} as const
type Theme = keyof typeof themes

/** `#rrggbb` value of a token in one theme; the dark theme falls back to the light value. */
function token(name: string, theme: Theme): string {
  const pattern = new RegExp(`--${name}:\\s*#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})\\s*;`)
  const match = pattern.exec(themes[theme]) ?? pattern.exec(themes.clair)
  if (!match) throw new Error(`Jeton --${name} absent ou non écrit en hexadécimal`)
  const digits = match[1]!
  const full = digits.length === 3 ? [...digits].map((digit) => digit + digit).join('') : digits
  return `#${full.toLowerCase()}`
}

const bothThemes: Theme[] = ['clair', 'sombre']
const statuses = ['reading', 'completed', 'plan_to_read', 'on_hold', 'dropped']

describe('contrastRatio', () => {
  it('vaut 21 entre noir et blanc, 1 entre deux couleurs identiques', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrastRatio('#336699', '#336699')).toBeCloseTo(1, 5)
  })

  it("ne dépend pas de l'ordre des couleurs", () => {
    expect(contrastRatio('#1b2a5c', '#f07a9c')).toBe(contrastRatio('#f07a9c', '#1b2a5c'))
  })
})

describe('mixColors', () => {
  it('mélange deux couleurs comme `color-mix(in srgb, …)`', () => {
    expect(mixColors('#000000', '#ffffff', 0.5)).toBe('#808080')
    expect(mixColors('#2f3539', '#2f3539', 0.82)).toBe('#2f3539')
  })

  it('rend la première couleur à 100 % et la seconde à 0 %', () => {
    expect(mixColors('#ff0000', '#0000ff', 1)).toBe('#ff0000')
    expect(mixColors('#ff0000', '#0000ff', 0)).toBe('#0000ff')
  })
})

// Seuils AA : 4,5:1 pour le texte, 3:1 pour un contour ou un élément graphique.
describe.each(bothThemes)('jetons du thème %s', (theme) => {
  const color = (name: string) => token(name, theme)

  it.each([
    ['ink', 'bg'],
    ['ink', 'surface'],
    ['ink', 'sunk'],
    ['ink-2', 'bg'],
    ['ink-2', 'surface'],
    ['ink-3', 'bg'],
    ['ink-3', 'surface'],
    ['ink-3', 'sunk'],
    ['ink-3', 'accent-soft'],
    ['accent-strong', 'accent-soft'],
    ['on-accent', 'accent'],
    ['on-ink', 'ink'],
    ['on-ink', 'crimson'],
    ['on-ink', 'danger'],
    ['on-frame', 'frame'],
    ['crimson', 'surface'],
    ['crimson', 'bg'],
    ['danger', 'surface'],
    ['pulse', 'bg'],
    ['pulse', 'surface'],
  ])('texte %s lisible sur %s', (text, background) => {
    expect(contrastRatio(color(text), color(background))).toBeGreaterThanOrEqual(4.5)
  })

  it.each([
    ['control', 'surface'],
    ['control', 'bg'],
    ['focus', 'bg'],
    ['focus', 'surface'],
  ])('contour %s visible sur %s', (line, background) => {
    expect(contrastRatio(color(line), color(background))).toBeGreaterThanOrEqual(3)
  })

  // A filled control on hover: its colour mixed at 82 % with the surface, text untouched.
  it.each([
    ['on-accent', 'accent'],
    ['on-ink', 'danger'],
  ])('texte %s lisible sur %s au survol', (text, background) => {
    const hover = mixColors(color(background), color('surface'), 0.82)
    expect(contrastRatio(color(text), hover)).toBeGreaterThanOrEqual(4.5)
  })

  // Status pill: the status at 15 % on the surface, its text at 60 % mixed with ink.
  // On hover (button of a status), the background goes to 25 %.
  it.each(statuses)('pastille du statut %s lisible, au repos et au survol', (status) => {
    const tone = color(`status-${status}`)
    const text = mixColors(tone, color('ink'), 0.6)
    for (const weight of [0.15, 0.25]) {
      const background = mixColors(tone, color('surface'), weight)
      expect(contrastRatio(text, background)).toBeGreaterThanOrEqual(4.5)
    }
  })

  it.each(statuses)('point du statut %s visible sur la surface', (status) => {
    expect(contrastRatio(color(`status-${status}`), color('surface'))).toBeGreaterThanOrEqual(3)
  })

  it('bouton vert : texte lisible au repos et au survol (mêlé à 82 % d’encre)', () => {
    const hover = mixColors(color('status-reading'), color('ink'), 0.82)
    expect(contrastRatio(color('on-ink'), color('status-reading'))).toBeGreaterThanOrEqual(4.5)
    expect(contrastRatio(color('on-ink'), hover)).toBeGreaterThanOrEqual(4.5)
  })

  // The rank and "popular" badges keep a dark text in both themes: their yellow does not change.
  it('texte lisible sur le jaune des badges', () => {
    expect(contrastRatio(color('on-badge'), color('badge'))).toBeGreaterThanOrEqual(4.5)
  })

  // Icons and the large "+1" / "−1" drawn on a status colour: graphics and large text, 3:1.
  it.each(statuses)('contenu lisible sur le statut %s plein', (status) => {
    expect(contrastRatio(color('on-ink'), color(`status-${status}`))).toBeGreaterThanOrEqual(3)
  })

  it("pastille d'erreur (crimson à 12 % sur la surface) lisible", () => {
    const background = mixColors(color('crimson'), color('surface'), 0.12)
    expect(contrastRatio(color('crimson'), background)).toBeGreaterThanOrEqual(4.5)
  })
})
