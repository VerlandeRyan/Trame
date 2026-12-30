/** Placement of dropdown menus relative to the window, the sticky top bar and the tab bar. */
import { menuPlacement } from '~/utils/menu'

/**
 * Places a dropdown menu in the window: under its button, or above it when room is short.
 * The sticky top bar hides the top of the window and the floating tab bar its bottom: both are
 * taken out of the room available. A hidden bar has no height and counts for nothing.
 */
export function useMenuPlacement() {
  return (trigger: { top: number; bottom: number }, contentHeight?: number) => {
    const topBar = document.querySelector('.layout-top-bar')
    const topInset = Math.max(0, topBar?.getBoundingClientRect().bottom ?? 0)
    const tabBar = document.querySelector('.layout-tab-bar')?.getBoundingClientRect()
    const visibleBottom = tabBar?.height ? tabBar.top : window.innerHeight
    return menuPlacement(trigger, visibleBottom, contentHeight, topInset)
  }
}
