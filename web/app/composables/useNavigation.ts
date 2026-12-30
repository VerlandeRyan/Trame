/** What the side menu and the tab bar share: the reader and the section of the displayed page. */
import { isTabCurrent, navSectionOf, type NavSection } from '~/utils/navigation'

/** The signed-in member (or `null`) and whether a navigation entry is the current one. */
export function useNavigation() {
  const { state: auth } = useAuth()
  const route = useRoute()
  const routeBaseName = useRouteBaseName()
  const error = useError()

  // A pending sign-up (handle not chosen yet) browses as a visitor.
  const member = computed(() => (auth.value.status === 'authenticated' ? auth.value.user : null))
  const isAdmin = computed(() => member.value?.role === 'admin')

  // The error page belongs to no section, whatever address raised it.
  const section = computed(() =>
    error.value
      ? null
      : navSectionOf(
          routeBaseName(route)?.toString(),
          route.params.handle?.toString(),
          member.value?.handle ?? null,
        ),
  )

  /** Whether the entry of this section is the current one. */
  const isCurrent = (entry: NavSection) => section.value === entry
  /** Whether the tab of this section is the current one: the profile tab covers more than it. */
  const isCurrentTab = (tab: NavSection) => isTabCurrent(tab, section.value)

  return { member, isAdmin, isCurrent, isCurrentTab }
}
