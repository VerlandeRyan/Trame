import { expect, test, type Locator } from '@playwright/test'
import { waitForHydration } from '../support/hydration.js'

test.beforeEach(async ({ page }) => {
  await page.goto('/components')
  // Attendre l'hydratation : sinon un clic peut précéder les écouteurs d'événements.
  await waitForHydration(page)
})

test('le compteur est borné et saisissable', async ({ page }) => {
  const chapters = page.getByRole('textbox', { name: 'Chapitres lus' })
  await expect(chapters).toHaveValue('12')

  await page.getByRole('button', { name: 'Augmenter : Chapitres lus' }).click()
  await expect(chapters).toHaveValue('13')

  await chapters.fill('abc')
  await chapters.press('Tab')
  await expect(chapters).toHaveValue('0')
  await expect(page.getByRole('button', { name: 'Diminuer : Chapitres lus' })).toBeDisabled()

  const volumes = page.getByRole('textbox', { name: 'Tomes lus' })
  await volumes.fill('500')
  await volumes.press('Tab')
  await expect(volumes).toHaveValue('99')
})

// Norme #160 : cinq largeurs de couverture, pas une de plus.
test('les couvertures de la galerie ont les cinq largeurs normalisées', async ({ page }) => {
  const widths = await page
    .locator('.gallery__progress .cover')
    .evaluateAll((covers) => covers.map((cover) => Math.round(cover.getBoundingClientRect().width)))

  expect(widths).toEqual([64, 72, 96, 112, 210])
})

test('les onglets se parcourent au clavier', async ({ page }) => {
  const tabs = page.getByRole('tab')
  await tabs.first().focus()
  await expect(tabs.first()).toHaveAttribute('aria-selected', 'true')

  await page.keyboard.press('ArrowRight')
  await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true')

  await page.keyboard.press('End')
  await expect(tabs.nth(2)).toHaveAttribute('aria-selected', 'true')
})

/** Computed background colour of an element. */
async function backgroundOf(locator: Locator): Promise<string> {
  return locator.evaluate((element) => getComputedStyle(element).backgroundColor)
}

// Rendu plat : un contrôle clair prend `--sunk` au survol, un contrôle coloré change de fond et
// garde son texte ; l'onglet courant ne change pas.
test('survol à la souris : fonds des familles de boutons et des onglets', async ({
  page,
  hasTouch,
}) => {
  test.skip(hasTouch, 'Pas de survol sur écran tactile')
  const sunk = 'rgb(225, 228, 231)'
  const accent = 'rgb(47, 53, 57)'

  const white = page.getByRole('button', { name: 'Ajouter +' })
  await white.hover()
  await expect(white).toHaveCSS('background-color', sunk)

  const completed = page.getByRole('button', { name: 'Terminé' })
  const restingBackground = await backgroundOf(completed)
  const restingText = await completed.evaluate((element) => getComputedStyle(element).color)
  await completed.hover()
  await expect.poll(() => backgroundOf(completed)).not.toBe(restingBackground)
  await expect(completed).toHaveCSS('color', restingText)

  const hoveredTab = page.getByRole('tab', { name: /En cours/ })
  await hoveredTab.hover()
  await expect(hoveredTab).toHaveCSS('background-color', sunk)
  await page.getByRole('tab', { name: /Toutes/ }).hover()
  await expect(page.getByRole('tab', { name: /Toutes/ })).toHaveCSS('background-color', accent)

  const plus = page.getByRole('button', { name: 'Augmenter : Chapitres lus' })
  const restingPlus = await backgroundOf(plus)
  await plus.hover()
  await expect.poll(() => backgroundOf(plus)).not.toBe(restingPlus)
})

test('survol à la souris : rien ne s’incline ni ne bouge', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Pas de survol sur écran tactile')
  const button = page.getByRole('button', { name: 'Ajouter à ma liste' })
  await button.hover()
  await expect(button).toHaveCSS('transform', 'none')
})

test("la modale s'ouvre et se ferme", async ({ page }) => {
  await page.getByRole('button', { name: 'Ajouter +' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()

  await dialog.getByRole('button', { name: 'Fermer' }).click()
  await expect(dialog).toBeHidden()
})
