/** Keeps a keyboard reader on a card whose button disappears once used. */

/**
 * When `isButtonRemoved` turns true while the card's button has the focus, moves it to the title
 * link of `heading`; the card is the closest `article`.
 */
export function useFocusTitleOnRemoval(
  isButtonRemoved: () => boolean,
  heading: Readonly<Ref<HTMLElement | null>>,
) {
  // Runs before the update of the page: the button is still there.
  watch(isButtonRemoved, (isRemoved) => {
    const focused = document.activeElement
    const card = heading.value?.closest('article')
    if (!isRemoved || focused?.tagName !== 'BUTTON' || !card?.contains(focused)) return
    heading.value?.querySelector('a')?.focus({ preventScroll: true })
  })
}
