/** Theme choice shared by the app, kept in a cookie and written on the html element. */
import { nextTheme, parseTheme, THEME_COOKIE, themeAttribute, type Theme } from '~/utils/theme'

/** One year, in seconds: the choice outlives the session. */
const THEME_COOKIE_MAX_AGE = 60 * 60 * 24 * 365

/** Current theme choice, shared by the whole app and kept in a cookie. */
export function useTheme() {
  const cookie = useCookie<string | null>(THEME_COOKIE, {
    maxAge: THEME_COOKIE_MAX_AGE,
    sameSite: 'lax',
    default: () => null,
  })
  const theme = useState<Theme>('theme', () => parseTheme(cookie.value))

  /** Moves to the next choice and stores it; following the system removes the cookie. */
  function cycleTheme() {
    theme.value = nextTheme(theme.value)
    cookie.value = themeAttribute(theme.value) ?? null
  }

  return { theme, cycleTheme }
}

/** Writes the forced theme on the html element, where the dark tokens look for it. */
export function useThemeAttribute() {
  const { theme } = useTheme()
  useHead(() => ({ htmlAttrs: { 'data-theme': themeAttribute(theme.value) } }))
}
