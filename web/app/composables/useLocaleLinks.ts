/** Choices of the interface language, as links to the current page. */

/** One link per language to the current page, and the name of the language in use. */
export function useLocaleLinks() {
  const { locale, locales } = useI18n()
  const switchLocalePath = useSwitchLocalePath()

  const links = computed(() =>
    locales.value.map((entry) => ({
      code: entry.code,
      name: entry.name ?? entry.code,
      language: entry.language ?? entry.code,
      to: switchLocalePath(entry.code) || '/',
      isCurrent: entry.code === locale.value,
    })),
  )
  const currentName = computed(() => links.value.find((link) => link.isCurrent)?.name ?? '')

  return { links, currentName }
}
