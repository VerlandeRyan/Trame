/** The key of the query whose list is on screen: the last one that loaded. */
function useShownKey(status: Readonly<Ref<string>>, key: Readonly<Ref<string>>) {
  const shownKey = ref(key.value)
  watch(status, (next) => {
    if (next === 'success') shownKey.value = key.value
  })
  return shownKey
}

/**
 * Whether the load of a different query than the one on screen has failed: the rows still shown
 * belong to the previous query and must give way to an error with a retry.
 */
export function useHasFailedNewQuery(status: Readonly<Ref<string>>, key: Readonly<Ref<string>>) {
  const shownKey = useShownKey(status, key)
  return computed(() => status.value === 'error' && shownKey.value !== key.value)
}

/**
 * Whether a list is loading a different query than the one on screen (new tab, search, sort,
 * page or language). A reload of the same query (retry, resync after a failed write) is not: the
 * rows stay in place instead of giving way to placeholders. With `delayMs`, a load that ends
 * sooner never shows them (no flash on a fast answer).
 */
export function useIsLoadingNewQuery(
  status: Readonly<Ref<string>>,
  key: Readonly<Ref<string>>,
  delayMs = 0,
): Readonly<Ref<boolean>> {
  const shownKey = useShownKey(status, key)
  const isLoadingOtherQuery = computed(
    () => status.value === 'pending' && shownKey.value !== key.value,
  )
  if (delayMs <= 0) return isLoadingOtherQuery

  const isShown = ref(false)
  let timer: ReturnType<typeof setTimeout> | undefined
  watch(
    isLoadingOtherQuery,
    (loading) => {
      clearTimeout(timer)
      if (loading) timer = setTimeout(() => (isShown.value = true), delayMs)
      else isShown.value = false
    },
    { flush: 'sync' },
  )
  if (getCurrentScope()) onScopeDispose(() => clearTimeout(timer))
  return isShown
}
