/** A promise held back until `release` is called: a test uses it to see a loading state. */
export function createGate() {
  let release!: () => void
  const promise = new Promise<void>((resolve) => {
    release = resolve
  })
  return { promise, release }
}
