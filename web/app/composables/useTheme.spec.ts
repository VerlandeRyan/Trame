import { afterEach, describe, expect, it, vi } from 'vitest'
import { useTheme } from './useTheme'

describe('useTheme', () => {
  afterEach(() => {
    useTheme().theme.value = 'system'
    document.cookie = 'trame.theme=; max-age=0'
  })

  it('fait défiler les thèmes et garde le choix dans un cookie', async () => {
    const { theme, cycleTheme } = useTheme()
    expect(theme.value).toBe('system')

    cycleTheme()
    expect(theme.value).toBe('light')
    await vi.waitFor(() => expect(document.cookie).toContain('trame.theme=light'))

    cycleTheme()
    await vi.waitFor(() => expect(document.cookie).toContain('trame.theme=dark'))
  })

  it('applique le thème choisi et le garde', async () => {
    const { theme, setTheme } = useTheme()

    setTheme('dark')

    expect(theme.value).toBe('dark')
    await vi.waitFor(() => expect(document.cookie).toContain('trame.theme=dark'))
  })

  it('retire le cookie quand le thème revient au système', async () => {
    const { theme, cycleTheme } = useTheme()
    theme.value = 'dark'
    cycleTheme()

    expect(theme.value).toBe('system')
    await vi.waitFor(() => expect(document.cookie).not.toContain('trame.theme='))
  })
})
