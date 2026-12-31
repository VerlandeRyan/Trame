import { AxeBuilder } from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { waitForAnimations } from '../support/animations.js'
import { waitForHydration } from '../support/hydration.js'

// Contrôle automatique d'accessibilité (WCAG 2 A et AA) sur chaque page existante.
const pages = [
  { name: 'accueil', path: '/' },
  { name: 'accueil en anglais', path: '/en' },
  { name: 'galerie de composants', path: '/components' },
  { name: 'fiche œuvre', path: '/work/1-les-lanternes-de-brume' },
  { name: 'fiche œuvre en anglais', path: '/en/work/1-the-fog-lanterns' },
  { name: 'page introuvable', path: '/cette-page-n-existe-pas' },
  { name: 'résultats de recherche', path: '/search?q=basalte&type=series' },
  { name: 'recherche sans résultat', path: '/search?q=xyzqw' },
]

// États ouverts de la recherche : menu de suggestions, menu de tri, feuille de filtres mobile.
// Ils ne sont pas dans le DOM initial, donc un contrôle de la page chargée ne les voit pas.
async function expectNoViolation(page: import('@playwright/test').Page) {
  await waitForAnimations(page)
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(results.violations.map((violation) => violation.id)).toEqual([])
}

test("aucune violation d'accessibilité : suggestions ouvertes", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/search?q=basalte')
  await waitForHydration(page)
  await page.getByTestId('search-input').first().fill('lanternes')
  await expect(page.getByTestId('search-suggestions').first()).toBeVisible()

  await expectNoViolation(page)
})

test("aucune violation d'accessibilité : menu de tri ouvert", async ({ page }) => {
  await page.goto('/search?q=basalte')
  await waitForHydration(page)
  await page.getByTestId('search-sort').click()
  await expect(page.getByRole('option', { name: 'Pertinence' })).toBeVisible()

  await expectNoViolation(page)
})

test("aucune violation d'accessibilité : menu de filtre ouvert", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/search?q=basalte&type=series')
  await waitForHydration(page)
  await page.getByTestId('menu-type').click()
  await expect(page.getByTestId('menu-type-series')).toBeVisible()

  await expectNoViolation(page)
})

test("aucune violation d'accessibilité : feuille de filtres mobile ouverte", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/search?q=basalte&type=series')
  await waitForHydration(page)
  await page.getByRole('button', { name: /^Filtres/ }).click()
  await expect(page.getByRole('dialog')).toBeVisible()

  await expectNoViolation(page)
})

for (const { name, path } of pages) {
  test(`aucune violation d'accessibilité : ${name}`, async ({ page }) => {
    await page.goto(path)
    await waitForHydration(page)

    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()

    expect(results.violations.map((violation) => violation.id)).toEqual([])
  })
}

test.describe('en sombre', () => {
  test.use({ colorScheme: 'dark' })

  test("aucune violation d'accessibilité : fiche œuvre et son en-tête", async ({ page }) => {
    await page.goto('/work/1-les-lanternes-de-brume')
    await waitForHydration(page)

    await expectNoViolation(page)
  })

  // The gallery holds every shared control: its colour mixes are checked as the browser draws them.
  test("aucune violation d'accessibilité : galerie de composants", async ({ page }) => {
    await page.goto('/components')
    await waitForHydration(page)

    await expectNoViolation(page)
  })
})
