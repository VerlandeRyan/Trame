// Values and helpers shared by the unit tests (imported as `~~/vitest.support`).

/**
 * Time allowed for a navigation to a page that has not been loaded yet. `vi.waitFor` gives up
 * after 1 s by default, which a loaded machine can exceed while the page component loads.
 */
export const NAVIGATION_TIMEOUT_MS = 5000

/**
 * The first block opened by `header` (`.tabs {`, `@mixin name`) in a style source, its braces
 * balanced; empty when there is none. Read by the style rule tests.
 */
export function scssBlock(source: string, header: string): string {
  const start = source.indexOf(header)
  if (start === -1) return ''
  let depth = 0
  for (let index = source.indexOf('{', start); index < source.length; index++) {
    if (source[index] === '{') depth++
    if (source[index] === '}' && --depth === 0) return source.slice(start, index + 1)
  }
  return ''
}

/** The `.className { … }` rule at the first level of a style source: nested rules are indented. */
export function ruleBody(source: string, className: string): string {
  return scssBlock(source, `\n.${className} {`)
}
