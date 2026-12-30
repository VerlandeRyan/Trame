/** While a list reloads, placeholders of the same footprint stand in for it (no faded list). */
import { expect, test, type Page } from '@playwright/test'
import { signInAsAdmin } from '../support/admin.js'
import { waitForHydration } from '../support/hydration.js'
import { signInAsDemo } from '../support/session.js'

test.use({ viewport: { width: 1280, height: 800 } })

// The list tests only read the demo reader's list (reading, completed, plan to read): an entry
// written here would push a work into "À la une" while home.spec.ts reads it.
const DEMO_READER_ENTRIES = 3

/** Holds back the API calls whose path matches until the returned function is called. */
async function holdRequests(page: Page, isHeld: (pathname: string) => boolean) {
  let release = () => {}
  const released = new Promise<void>((resolve) => {
    release = resolve
  })
  await page.route(
    (url) => isHeld(url.pathname),
    async (route) => {
      await released
      await route.continue()
    },
  )
  return release
}

test('recherche : des squelettes remplacent les résultats pendant un rechargement', async ({
  page,
}) => {
  await page.goto('/search?q=basalte')
  await waitForHydration(page)
  await expect(page.getByTestId('search-result')).toHaveCount(3)
  const release = await holdRequests(page, (pathname) => pathname.startsWith('/api/v1/works'))

  await page.getByTestId('search-sort').click()
  await page.getByRole('option', { name: 'Titre (A → Z)' }).click()

  const skeletons = page.getByTestId('search-skeleton')
  await expect(skeletons).toBeVisible()
  // One placeholder per result of the list being replaced.
  await expect(skeletons.locator('.skeleton--cover')).toHaveCount(3)
  await expect(page.getByTestId('search-result')).toHaveCount(0)
  await expect(page.locator('.search-page__results')).toHaveAttribute('aria-busy', 'true')

  release()
  await expect(page.getByTestId('search-result')).toHaveCount(3)
  await expect(skeletons).toHaveCount(0)
  await expect(page.locator('.search-page__results')).toHaveAttribute('aria-busy', 'false')
})

test('Ma liste : des lignes squelettes remplacent la liste pendant un rechargement', async ({
  context,
  page,
}) => {
  await signInAsDemo(context, 'lectrice')
  await page.goto('/list')
  await waitForHydration(page)
  await expect(page.getByTestId('list-row')).toHaveCount(DEMO_READER_ENTRIES)
  const release = await holdRequests(page, (pathname) => pathname === '/api/v1/me/entries')

  await page.getByRole('tab', { name: /En cours/ }).click()

  await expect(page.locator('.row-skeleton')).toHaveCount(DEMO_READER_ENTRIES)
  await expect(page.getByTestId('list-row')).toHaveCount(0)
  await expect(page.locator('.list')).toHaveAttribute('aria-busy', 'true')

  release()
  await expect(page.getByTestId('list-row')).toHaveCount(1)
  await expect(page.locator('.row-skeleton')).toHaveCount(0)
})

test('Ma liste en grille : des couvertures squelettes pendant un rechargement', async ({
  context,
  page,
}) => {
  await signInAsDemo(context, 'lectrice')
  await page.goto('/list?view=grid')
  await waitForHydration(page)
  await expect(page.getByTestId('list-grid-item')).toHaveCount(DEMO_READER_ENTRIES)
  const release = await holdRequests(page, (pathname) => pathname === '/api/v1/me/entries')

  await page.getByRole('tab', { name: /Terminé/ }).click()

  await expect(page.locator('.grid-skeleton')).toHaveCount(DEMO_READER_ENTRIES)
  await expect(page.getByTestId('list-grid-item')).toHaveCount(0)

  release()
  await expect(page.getByTestId('list-grid-item')).toHaveCount(1)
  await expect(page.locator('.grid-skeleton')).toHaveCount(0)
})

test('catalogue admin : des lignes squelettes remplacent le tableau au changement d’onglet', async ({
  context,
  page,
}) => {
  await signInAsAdmin(context)
  await page.goto('/admin/catalogue')
  await waitForHydration(page)
  await expect(page.getByTestId('admin-rows')).toBeVisible()
  const shownRows = await page.getByTestId('admin-row').count()
  const release = await holdRequests(page, (pathname) => pathname === '/api/v1/admin/people')

  await page.getByRole('tab', { name: /Personnes/ }).click()

  const skeleton = page.getByTestId('admin-rows-skeleton')
  await expect(skeleton).toBeVisible()
  await expect(skeleton.locator('.rows-skeleton__row')).toHaveCount(shownRows)
  await expect(page.getByTestId('admin-rows')).toHaveCount(0)
  await expect(page.locator('.catalogue')).toHaveAttribute('aria-busy', 'true')

  release()
  await expect(page.getByTestId('admin-rows')).toBeVisible()
  await expect(skeleton).toHaveCount(0)
})

test('accueil : des squelettes remplacent les blocs au changement de langue', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/')
  await waitForHydration(page)
  await expect(page.getByTestId('home-featured')).toBeVisible()
  const release = await holdRequests(page, (pathname) => pathname.startsWith('/api/v1/works'))

  await page.getByRole('button', { name: "Langue de l'interface" }).click()
  await page.locator('.language-switcher__menu a', { hasText: /EN/ }).first().click()

  await expect(page.getByTestId('home-skeleton')).toBeVisible()
  await expect(page.getByTestId('home-featured')).toHaveCount(0)
  await expect(page.locator('.home__body')).toHaveAttribute('aria-busy', 'true')

  release()
  await expect(page.getByTestId('home-featured')).toBeVisible()
  await expect(page.getByTestId('home-skeleton')).toHaveCount(0)
})

test('Ma liste : un onglet qui ne charge pas affiche une erreur sans perdre les onglets', async ({
  context,
  page,
}) => {
  await signInAsDemo(context, 'lectrice')
  await page.goto('/list')
  await waitForHydration(page)
  await expect(page.getByTestId('list-row')).toHaveCount(DEMO_READER_ENTRIES)
  let isApiDown = true
  await page.route(
    (url) => url.pathname === '/api/v1/me/entries',
    (route) =>
      isApiDown
        ? route.fulfill({ status: 500, json: { code: 'INTERNAL_ERROR' } })
        : route.continue(),
  )

  await page.getByRole('tab', { name: /En cours/ }).click()

  await expect(page.getByTestId('list-query-error')).toBeVisible()
  await expect(page.getByTestId('list-row')).toHaveCount(0)
  await expect(page.getByRole('tab', { name: /Terminé/ })).toBeVisible()

  isApiDown = false
  await page.getByTestId('list-query-retry').click()
  await expect(page.getByTestId('list-row')).toHaveCount(1)
})

test('catalogue admin : un onglet qui ne charge pas affiche une erreur, puis « Réessayer »', async ({
  context,
  page,
}) => {
  await signInAsAdmin(context)
  await page.goto('/admin/catalogue')
  await waitForHydration(page)
  await expect(page.getByTestId('admin-rows')).toBeVisible()
  let isApiDown = true
  await page.route(
    (url) => url.pathname === '/api/v1/admin/people',
    (route) =>
      isApiDown
        ? route.fulfill({ status: 500, json: { code: 'INTERNAL_ERROR' } })
        : route.continue(),
  )

  await page.getByRole('tab', { name: /Personnes/ }).click()

  await expect(page.getByTestId('admin-list-error')).toBeVisible()
  await expect(page.getByTestId('admin-rows')).toHaveCount(0)
  await expect(page.getByRole('tab', { name: /Œuvres/ })).toBeVisible()

  isApiDown = false
  await page.getByTestId('admin-list-retry').click()
  await expect(page.getByTestId('admin-rows')).toBeVisible()
})
