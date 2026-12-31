/** Size of the member's reading list, shown in the side menu. */
import { countEntriesOfAllStatuses, type ListPage } from '~/utils/reading-list'

/**
 * Number of works in the member's reading list, every status together; `null` for a visitor, on a
 * screen without the side menu, or when it cannot be read. Read with the server page, so it is there
 * from the first paint, then in the browser after each page change and each write.
 */
export function useListCount() {
  const api = useApi()
  const { state: auth } = useAuth()
  const route = useRoute()
  const savedWrites = useSavedWrites()
  const isNarrow = useNarrowScreen(1023)
  const count = useState<number | null>('list-count', () => null)
  let latestRead = 0

  /** Reads the count; a failure hides it rather than showing a stale figure. */
  async function load() {
    const read = ++latestRead
    if (auth.value.status !== 'authenticated' || isNarrow.value) {
      count.value = null
      return
    }
    let answer: number | null = null
    try {
      const page = await api.request<ListPage>('/me/entries', { query: { pageSize: 1 } })
      answer = countEntriesOfAllStatuses(page.statusCounts)
    } catch {
      // The count stays hidden.
    }
    // Answers can come back out of order: only the last read asked for counts.
    if (read === latestRead) count.value = answer
  }

  onServerPrefetch(load)
  onMounted(() => {
    void load()
    watch([() => route.path, savedWrites, isNarrow, () => auth.value.status], () => void load())
  })

  return count
}
