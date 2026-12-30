import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { waitForHydration } from '../support/hydration.js'
import { signUp } from '../support/session.js'

// Accueil d'un membre connecté (US-15, #96) : l'API, la base, la session et le relais Nuxt sont
// réels. Œuvre de démo sans lecteur ni ajout récent (n° 2) : une entrée de plus n'y change ni
// « À la une » ni « Mieux notées ». Chaque test crée son lecteur.
const CHRONIQUES = 2
// Seule œuvre de démo à total de chapitres connu (120) : sert au « Terminé » du +1.
const LANTERNES = 1

test.describe.configure({ mode: 'serial' })

test.afterEach(async ({ context }) => {
  await context.request.delete(`/api/v1/works/${CHRONIQUES}/entry`)
  await context.request.delete(`/api/v1/works/${LANTERNES}/entry`)
})

async function openHome(page: Page): Promise<void> {
  await page.goto('/')
  // Le +1 et les liens ne répondent qu'une fois la page hydratée.
  await waitForHydration(page)
}

async function expectNoAccessibilityViolation(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(results.violations.map((violation) => violation.id)).toEqual([])
}

test('« Reprendre » au mobile : titre, puis le compteur, puis le +1 sous la couverture', async ({
  page,
  context,
}) => {
  await signUp(context)
  await context.request.put(`/api/v1/works/${CHRONIQUES}/entry`, {
    data: { status: 'reading', chaptersRead: 5 },
  })
  await page.setViewportSize({ width: 390, height: 844 })
  await openHome(page)

  const item = page.getByTestId('continue-reading-work')
  const title = (await item.getByRole('heading', { level: 3 }).boundingBox())!
  const progress = (await item.getByTestId('continue-reading-progress').boundingBox())!
  const addOne = (await item.getByTestId('continue-reading-add-one').boundingBox())!

  expect(progress.y).toBeGreaterThanOrEqual(title.y + title.height)
  expect(addOne.y).toBeGreaterThanOrEqual(progress.y + progress.height)
})

test('les blocs de l’accueil se suivent au même écart, « Reprendre » et « À la une » compris', async ({
  page,
  context,
}) => {
  await signUp(context)
  await context.request.put('/api/v1/works/1/entry', {
    data: { status: 'reading', chaptersRead: 5 },
  })
  // With animations the carousel has its pause button, which is absent when they are reduced.
  for (const reducedMotion of ['reduce', 'no-preference'] as const) {
    await page.emulateMedia({ reducedMotion })
    await page.goto('/')
    await expect(page.getByTestId('continue-reading-work')).toBeVisible()
    await expect(page.locator('.featured__dot').first()).toBeAttached()

    const gaps = await page.evaluate(() => {
      const sections = Array.from(document.querySelectorAll('.home__body section'))
      // The last block is the framed « Une œuvre manque » card, not a titled row.
      return sections.slice(1, -1).map((section, index) => {
        const before = sections[index]!
        // The carousel ends on its 4 px line, in the middle of a taller button.
        const line = before.querySelector('.featured__dot')?.getBoundingClientRect()
        const cards = Array.from(before.querySelectorAll('.resume-card, .work-card'))
        const end = line
          ? (line.top + line.bottom) / 2 + 2
          : Math.max(...cards.map((card) => card.getBoundingClientRect().bottom))
        return Math.round(section.firstElementChild!.getBoundingClientRect().top - end)
      })
    })

    expect(gaps.length).toBeGreaterThan(2)
    expect(new Set(gaps).size, `écarts (${reducedMotion}) : ${gaps.join(', ')}`).toBe(1)
  }
})

test('au rafraîchissement, rien ne bouge : la page du serveur a déjà sa forme', async ({
  page,
  context,
  browser,
  baseURL,
  hasTouch,
}) => {
  test.skip(hasTouch, 'Menu latéral et flèches des rayons : au bureau seulement.')
  await signUp(context)
  const viewport = { width: 1280, height: 900 }
  const withoutScript = await browser.newContext({
    baseURL,
    viewport,
    javaScriptEnabled: false,
    storageState: await context.storageState(),
  })
  const served = await withoutScript.newPage()
  await page.setViewportSize(viewport)

  const places = (target: Page) =>
    target.evaluate(() => {
      const row = document.querySelector('.home__body section')!
      return ['h2', 'a[href="/list"]', '.resume-card'].map((selector) => {
        const { x, y } = row.querySelector(selector)!.getBoundingClientRect()
        return `${selector} ${Math.round(x)},${Math.round(y)}`
      })
    })

  // A row too short for arrows, then one that overflows and gets them.
  let listed = 0
  for (const ids of [
    [2, 3],
    [4, 5, 6],
  ]) {
    for (const id of ids) {
      await context.request.put(`/api/v1/works/${id}/entry`, {
        data: { status: 'reading', chaptersRead: 5 },
      })
    }
    listed += ids.length
    await served.goto('/')
    await page.goto('/')
    await waitForHydration(page)
    await expect(page.locator('.section-head__arrows--pending')).toHaveCount(0)

    expect(await places(served), `${listed} lectures`).toEqual(await places(page))
    await expect(served.getByRole('link', { name: new RegExp(`Ma liste ${listed}`) })).toBeVisible()
  }
  await withoutScript.close()
})

test('« Reprendre » : le nombre lu et son mot sont à 4 px l’un de l’autre', async ({
  page,
  context,
}) => {
  await signUp(context)
  await context.request.put('/api/v1/works/1/entry', {
    data: { status: 'reading', chaptersRead: 15 },
  })
  await page.goto('/')

  const gap = await page.getByTestId('continue-reading-progress').evaluate((line) => {
    const figure = document.createRange()
    figure.selectNodeContents(line.firstChild!)
    const word = line.querySelector('small')!.getBoundingClientRect()
    return Math.round(word.left - figure.getClientRects()[0]!.right)
  })

  expect(gap).toBe(4)
})

test('un membre avec une lecture en cours la reprend d’un +1, sans rien du visiteur', async ({
  page,
  context,
}) => {
  const handle = await signUp(context)
  const added = await context.request.put(`/api/v1/works/${CHRONIQUES}/entry`, {
    data: { status: 'reading', chaptersRead: 5 },
  })
  expect(added.status()).toBe(200)

  await openHome(page)

  await expect(page.getByTestId('home-title')).toHaveText(`Bon retour, ${handle}`)
  await expect(page.getByTestId('home-intro')).toHaveText('1 lecture en cours.')
  await expect(page.getByTestId('home-create-list')).toHaveCount(0)
  const continued = page.getByTestId('continue-reading-work')
  await expect(continued).toHaveCount(1)
  await expect(continued.getByTestId('continue-reading-progress')).toHaveText('5 chapitres')
  await expectNoAccessibilityViolation(page)

  const saved = page.waitForResponse(
    (response) => response.url().includes('/entry') && response.request().method() === 'PUT',
  )
  await continued.getByTestId('continue-reading-add-one').click()
  await saved
  await expect(continued.getByTestId('continue-reading-progress')).toHaveText('6 chapitres')
  await page.reload()
  await waitForHydration(page)
  await expect(page.getByTestId('continue-reading-progress')).toHaveText('6 chapitres')

  await page.getByTestId('home-continue-reading-list-link').click()
  await expect(page).toHaveURL('/list')
})

// Les Lanternes de Brume : 120 chapitres parus, le +1 depuis le 119e atteint le total connu.
test('le +1 qui atteint le total propose « Terminé » ; confirmer annonce la fin et retire l’œuvre', async ({
  page,
  context,
}) => {
  await signUp(context)
  const added = await context.request.put(`/api/v1/works/${LANTERNES}/entry`, {
    data: { status: 'reading', chaptersRead: 119 },
  })
  expect(added.status()).toBe(200)
  await openHome(page)

  await page.getByTestId('continue-reading-add-one').click()
  await expect(page.getByRole('dialog')).toContainText('Tu as fini cette œuvre ?')
  await page.getByRole('dialog').getByTestId('confirm-accept').click()

  await expect(page.getByTestId('toast')).toContainText('Tu as terminé cette œuvre.')
  await expect(page.getByTestId('continue-reading-work')).toHaveCount(0)
  const stored = await context.request.get(`/api/v1/works/${LANTERNES}/entry`)
  expect((await stored.json()).entry.status).toBe('completed')
})

// Rendu plat : le « +1 » ne bouge ni au survol ni à l'appui.
test('le +1 ne bouge ni au survol ni à l’appui', async ({ page, context, hasTouch }) => {
  test.skip(hasTouch, 'Pas de survol sur écran tactile')
  await signUp(context)
  await context.request.put(`/api/v1/works/${CHRONIQUES}/entry`, {
    data: { status: 'reading', chaptersRead: 5 },
  })
  await openHome(page)

  const addOne = page.getByTestId('continue-reading-add-one')
  await addOne.hover()
  await expect(addOne).toHaveCSS('transform', 'none')

  await page.mouse.down()
  await expect(addOne).toHaveCSS('transform', 'none')
  await page.mouse.up()
})

test('un +1 perdu par une panne réseau revient à la valeur d’avant et prévient le membre', async ({
  page,
  context,
}) => {
  await signUp(context)
  const added = await context.request.put(`/api/v1/works/${CHRONIQUES}/entry`, {
    data: { status: 'reading', chaptersRead: 5 },
  })
  expect(added.status()).toBe(200)
  await openHome(page)
  const progress = page.getByTestId('continue-reading-progress')
  await expect(progress).toHaveText('5 chapitres')

  await page.route('**/api/v1/works/*/entry', (route) =>
    route.request().method() === 'PUT' ? route.abort('connectionfailed') : route.continue(),
  )
  await page.getByTestId('continue-reading-add-one').click()

  await expect(page.getByTestId('toast')).toContainText("Impossible d'enregistrer")
  await expect(progress).toHaveText('5 chapitres')
  await page.unroute('**/api/v1/works/*/entry')
  const stored = await context.request.get(`/api/v1/works/${CHRONIQUES}/entry`)
  expect((await stored.json()).entry.chaptersRead).toBe(5)
})

test('« Réessayer » rejoue le +1 perdu une fois le réseau revenu', async ({ page, context }) => {
  await signUp(context)
  const added = await context.request.put(`/api/v1/works/${CHRONIQUES}/entry`, {
    data: { status: 'reading', chaptersRead: 5 },
  })
  expect(added.status()).toBe(200)
  await openHome(page)
  const progress = page.getByTestId('continue-reading-progress')
  await page.route('**/api/v1/works/*/entry', (route) =>
    route.request().method() === 'PUT' ? route.abort('connectionfailed') : route.continue(),
  )
  await page.getByTestId('continue-reading-add-one').click()
  await expect(page.getByTestId('toast')).toBeVisible()
  await page.unroute('**/api/v1/works/*/entry')

  // L'écran affiche déjà le +1 avant la réponse : attendre le PUT avant de relire le serveur.
  const replayed = page.waitForResponse(
    (response) =>
      response.url().includes('/entry') && response.request().method() === 'PUT' && response.ok(),
  )
  await page.getByTestId('toast-retry').click()
  await replayed

  await expect(progress).toHaveText('6 chapitres')
  await expect(page.getByTestId('toast')).toHaveCount(0)
  const stored = await context.request.get(`/api/v1/works/${CHRONIQUES}/entry`)
  expect((await stored.json()).entry.chaptersRead).toBe(6)
})

test('un membre ajoute une œuvre à sa liste depuis une couverture', async ({ page, context }) => {
  await signUp(context)
  await openHome(page)
  const card = page
    .getByTestId('home-recent')
    .getByTestId('shelf-work')
    .filter({ hasText: 'Chroniques de Basalte' })

  await card.getByTestId('work-card-add').click()

  await expect(page.getByTestId('toast')).toBeVisible()
  await expect(card.getByTestId('work-card-add')).toHaveCount(0)
  const stored = await context.request.get(`/api/v1/works/${CHRONIQUES}/entry`)
  expect((await stored.json()).entry.status).toBe('plan_to_read')
})

test('un membre sans œuvre est accueilli, sans « Reprendre »', async ({ page, context }) => {
  const handle = await signUp(context)

  await openHome(page)

  await expect(page.getByTestId('home-title')).toHaveText(`Bienvenue sur Trame, ${handle}`)
  await expect(page.getByTestId('home-intro')).toContainText('Ta liste est vide')
  await expect(page.getByTestId('home-continue-reading')).toHaveCount(0)
  await expect(page.getByTestId('home-create-list')).toHaveCount(0)
  await expectNoAccessibilityViolation(page)
})
