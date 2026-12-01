/** An element, or a component instance that has one (`$el`). */
type MeasuredTarget = { offsetHeight: number } | { $el: { offsetHeight: number } } | null

/**
 * Keeps a list at the height it had while it is replaced by placeholders, so the page below it
 * does not jump and the scroll position holds. Returns the `min-height` to bind (nothing at rest).
 */
export function useKeepHeightWhileLoading(
  target: Readonly<Ref<MeasuredTarget | undefined>>,
  isLoading: Readonly<Ref<boolean>>,
) {
  const minHeight = ref<string>()
  // Synchronous: the height is read before the placeholders replace the rows.
  watch(
    isLoading,
    (loading) => {
      const element = target.value && '$el' in target.value ? target.value.$el : target.value
      minHeight.value = loading && element ? `${element.offsetHeight}px` : undefined
    },
    { flush: 'sync' },
  )
  return minHeight
}
