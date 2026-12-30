import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { scssBlock } from '~~/vitest.support'

// Vitest s'exécute depuis `web/`.
const appDirectory = resolve(process.cwd(), 'app')

// Garde-fou de #156 : ces petits liens reçoivent la zone tactile commune (mixin `touch-target`),
// jamais un `::after` recopié à la main.
const guards: [string, string][] = [
  ['assets/styles/main.scss', '.link-underlined'],
  ['components/layout/Logo.vue', '.layout-logo'],
  ['components/search/ResultItem.vue', '.result__link'],
]

describe('zones tactiles de 44 px', () => {
  it('lit le corps d’une règle', () => {
    expect(scssBlock('.a { color: red; .b { x: y } }\n.c { z: z }', '.a {')).toContain('.b')
    expect(scssBlock('.a { color: red }', '.missing {')).toBe('')
  })

  it.each(guards)('%s : `%s` inclut touch-target', (file, selector) => {
    const source = readFileSync(join(appDirectory, file), 'utf8')
    expect(scssBlock(source, `${selector} {`)).toContain('@include touch-target')
  })

  it('le mixin ne joue qu’au doigt', () => {
    const mixins = readFileSync(join(appDirectory, 'assets/styles/_mixins.scss'), 'utf8')
    expect(scssBlock(mixins, '@mixin touch-target')).toContain('@media (pointer: coarse)')
  })
})
