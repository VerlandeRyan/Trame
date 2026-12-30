/** Shared count of the writes the server has accepted, watched by whatever they make stale. */
export function useSavedWrites() {
  return useState<number>('saved-writes', () => 0)
}
