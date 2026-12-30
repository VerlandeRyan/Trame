/** Which section of the navigation a page belongs to, for the side menu and the tab bar. */

/** Section of a page in the navigation. */
export type NavSection = 'home' | 'catalogue' | 'list' | 'profile' | 'settings' | 'admin' | 'signin'

/** Entries shared by the side menu and the tab bar. */
export const MAIN_ENTRIES = [
  { section: 'home', path: '/', labelKey: 'nav.home', icon: 'tabler:home' },
  { section: 'catalogue', path: '/search', labelKey: 'nav.catalogue', icon: 'tabler:layout-grid' },
  { section: 'list', path: '/list', labelKey: 'nav.myList', icon: 'tabler:list' },
] as const

/** Administration pages still to come, shown inactive in the side menu and the settings. */
export const PLANNED_ADMIN_ENTRIES = [
  { testId: 'admin-inbox', labelKey: 'nav.admin.inbox', icon: 'tabler:inbox' },
  { testId: 'admin-removals', labelKey: 'nav.admin.removals', icon: 'tabler:file-x' },
] as const

/** Section of each page, by route name without its language. */
const SECTION_OF_ROUTE: Record<string, NavSection> = {
  home: 'home',
  search: 'catalogue',
  'work-slug': 'catalogue',
  list: 'list',
  settings: 'settings',
  'admin-catalogue': 'admin',
  'admin-catalogue-kind-id': 'admin',
  signin: 'signin',
}

/**
 * Section of the displayed page, or `null` when it belongs to none: another member's profile or
 * list is not one of the reader's own entries.
 */
export function navSectionOf(
  routeName: string | undefined,
  handleParam: string | undefined,
  ownHandle: string | null,
): NavSection | null {
  if (routeName === 'u-handle') {
    const isOwnProfile = handleParam?.toLowerCase() === ownHandle?.toLowerCase()
    return ownHandle && isOwnProfile ? 'profile' : null
  }
  return SECTION_OF_ROUTE[routeName ?? ''] ?? null
}

/** Sections reached through the "Profile" tab, which has no entry of their own on a small screen. */
const PROFILE_TAB_SECTIONS = new Set<NavSection>(['profile', 'settings', 'admin'])

/** Whether a tab is the current one on a page of the given section. */
export function isTabCurrent(tab: NavSection, section: NavSection | null): boolean {
  if (section === null) return false
  return tab === 'profile' ? PROFILE_TAB_SECTIONS.has(section) : tab === section
}
