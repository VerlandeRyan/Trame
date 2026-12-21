/** Colour theme: follow the system setting, or force light or dark (header button). */

/** Theme choices, in the order the header button cycles through them. */
export const THEMES = ['system', 'light', 'dark'] as const

/** One theme choice. */
export type Theme = (typeof THEMES)[number]

/** Cookie that keeps the choice: read at server render, so the first paint has the right colours. */
export const THEME_COOKIE = 'trame.theme'

/** Reads a stored value; anything unknown means following the system. */
export function parseTheme(value: unknown): Theme {
  return THEMES.find((theme) => theme === value) ?? 'system'
}

/** Next choice of the header button: system, light, dark, then system again. */
export function nextTheme(theme: Theme): Theme {
  return THEMES[(THEMES.indexOf(theme) + 1) % THEMES.length]!
}

/** Value of `data-theme` on the html element; absent when the system decides. */
export function themeAttribute(theme: Theme): Exclude<Theme, 'system'> | undefined {
  return theme === 'system' ? undefined : theme
}
