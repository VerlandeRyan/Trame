import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { signInAsAdmin } from '../support/admin.js'
import { waitForHydration } from '../support/hydration.js'
import { signUp, uniqueHandle } from '../support/session.js'

// La coque : menu latéral dès 1024 px ; sinon barre du logo et barre de quatre onglets.
const WORK_PATH = '/work/1-les-lanternes-de-brume'
const WIDE = { width: 1280, height: 800 }
const PHONE = { width: 390, height: 844 }
const MAX_HANDLE_LENGTH = 30

const sideMenu = (page: Page) => page.locator('.layout-side')
const tabBar = (page: Page) => page.locator('.layout-tab-bar')

async function open(page: Page, path: string, viewport: { width: number; height: number }) {
  await page.setViewportSize(viewport)
  await page.goto(path)
  await waitForHydration(page)
}

async function expectNoViolation(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze()
  expect(results.violations.map((violation) => violation.id)).toEqual([])
}

const horizontalOverflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)

test("le lien d'évitement mène au contenu", async ({ page }) => {
  await page.goto('/')
  await waitForHydration(page)
  const skipLink = page.getByRole('link', { name: 'Aller au contenu' })
  await skipLink.focus()
  await expect(skipLink).toBeVisible()
  await skipLink.press('Enter')
  await expect(page).toHaveURL(/#contenu$/)
})

test('les icônes du menu sont toutes dessinées, celles de l’administration comprises', async ({
  page,
  context,
}) => {
  await signInAsAdmin(context)
  await open(page, '/', WIDE)
  await expect(sideMenu(page).getByTestId('admin-inbox')).toBeVisible()

  // Une icône absente du lot embarqué reste un carré vide, sans masque.
  const emptyIcons = () =>
    sideMenu(page)
      .locator('.iconify')
      .evaluateAll((icons) =>
        icons
          .filter((icon) => getComputedStyle(icon).maskImage === 'none')
          .map((icon) => icon.className),
      )
  await expect.poll(emptyIcons).toEqual([])
})

test('le logo a une image servie pour chaque thème', async ({ page, request }) => {
  const mark = sideMenu(page).locator('.layout-logo__mark')
  const markUrl = async (colorScheme: 'light' | 'dark') => {
    await page.emulateMedia({ colorScheme })
    const image = await mark.evaluate((element) => getComputedStyle(element).backgroundImage)
    return image.replace(/^url\("(.*)"\)$/, '$1')
  }

  await open(page, '/', WIDE)
  await expect(mark).toBeVisible()
  const urls = [await markUrl('light'), await markUrl('dark')]
  expect(new Set(urls).size).toBe(2)
  for (const url of urls) {
    const response = await request.get(url)
    expect(response.status(), url).toBe(200)
    expect(response.headers()['content-type'], url).toContain('image/svg+xml')
  }
})

test('les icônes de l’onglet du navigateur sont servies', async ({ page, request }) => {
  await page.goto('/')
  const icons = await page
    .locator('link[rel="icon"]')
    .evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''))
  expect(icons).toEqual(['/favicon.ico', '/favicon.svg'])
  for (const icon of icons) {
    const response = await request.get(icon)
    expect(response.status(), icon).toBe(200)
    expect(response.headers()['content-type'], icon).toContain('image/')
  }
})

test('bureau visiteur : menu latéral et carte de connexion, sans barre d’onglets', async ({
  page,
}) => {
  await open(page, WORK_PATH, WIDE)

  await expect(sideMenu(page)).toBeVisible()
  await expect(tabBar(page)).toBeHidden()
  const entries = sideMenu(page).getByTestId('main-nav').getByRole('link')
  await expect(entries).toHaveText(['Accueil', 'Catalogue', 'Ma liste'])
  // La fiche appartient au catalogue.
  await expect(entries.nth(1)).toHaveAttribute('aria-current', 'page')

  const signIn = sideMenu(page).getByRole('button', { name: 'Se connecter', exact: true })
  await expect(signIn).toHaveCSS('background-color', 'rgb(47, 53, 57)')
  await signIn.click()
  await expect(page.getByRole('dialog')).toBeVisible()
})

test('bureau : le menu latéral reste en place quand la page défile', async ({ page }) => {
  await open(page, '/search', { width: 1280, height: 400 })
  await page.evaluate(() => window.scrollTo(0, 300))
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0)

  expect((await sideMenu(page).boundingBox())!.y).toBe(0)
})

test('bureau visiteur : le menu des langues s’ouvre vers le haut et se ferme avec Échap', async ({
  page,
}) => {
  await open(page, '/', WIDE)
  const trigger = page.getByRole('button', { name: "Langue de l'interface" })
  await trigger.click()
  const menu = page.locator('.language-switcher__menu')
  await expect(menu).toBeVisible()

  const box = await menu.boundingBox()
  const triggerBox = await trigger.boundingBox()
  expect(box!.y + box!.height).toBeLessThanOrEqual(triggerBox!.y)
  expect(box!.x).toBeGreaterThanOrEqual(0)

  await page.keyboard.press('Escape')
  await expect(menu).toBeHidden()
  await expect(trigger).toBeFocused()
})

test('mobile visiteur : quatre onglets, et la barre du logo sur l’accueil seulement', async ({
  page,
}) => {
  await open(page, '/', PHONE)

  await expect(sideMenu(page)).toBeHidden()
  await expect(tabBar(page).getByRole('link')).toHaveText([
    'Accueil',
    'Catalogue',
    'Ma liste',
    'Connexion',
  ])
  await expect(page.getByRole('banner')).toBeVisible()
  for (const tab of await tabBar(page).getByRole('link').all()) {
    expect((await tab.boundingBox())!.height).toBeGreaterThanOrEqual(44)
  }

  await tabBar(page).getByRole('link', { name: 'Catalogue' }).click()
  await expect(page).toHaveURL(/\/search$/)
  await expect(page.locator('.layout-top-bar')).toHaveCount(0)
})

test('mobile visiteur : « Connexion » mène à sa page, qui permet de changer de langue', async ({
  page,
}) => {
  await open(page, '/', PHONE)
  await tabBar(page).getByRole('link', { name: 'Connexion' }).click()

  await expect(page).toHaveURL(/\/signin$/)
  await expect(page.getByRole('heading', { name: 'Connecte-toi à Trame' })).toBeVisible()
  await expect(page.getByTestId('signin-page-google')).toHaveAttribute(
    'href',
    '/api/v1/auth/google?returnTo=%2F',
  )
  await expectNoViolation(page)

  await page.getByTestId('language-row').click()
  await page
    .getByRole('dialog')
    .getByRole('link', { name: /English/ })
    .click()
  await expect(page).toHaveURL(/\/en\/signin$/)
  await expect(page.getByRole('heading', { name: 'Sign in to Trame' })).toBeVisible()
})

test('mobile visiteur : la connexion par l’onglet ramène à la page lue', async ({ page }) => {
  await open(page, WORK_PATH, PHONE)
  await tabBar(page).getByRole('link', { name: 'Connexion' }).click()

  await expect(page.getByTestId('signin-page-google')).toHaveAttribute(
    'href',
    `/api/v1/auth/google?returnTo=${encodeURIComponent(WORK_PATH)}`,
  )
})

test('la carte du compte suit la visibilité du profil', async ({ page, context }) => {
  const handle = await signUp(context)
  await open(page, `/u/${handle}`, WIDE)
  const card = sideMenu(page).getByTestId('account-card')
  await expect(card).toContainText('Mon profil · public')

  await page.getByTestId('profile-visibility-toggle').click()
  await expect(card).toContainText('Mon profil · privé')

  await page.reload()
  await expect(card).toContainText('Mon profil · privé')
})

test('un membre qui ouvre la page de connexion revient à l’accueil', async ({ page, context }) => {
  await signUp(context)
  await page.goto('/signin')

  await expect(page).toHaveURL('/')
})

test('bureau membre : Paramètres, carte du compte et taille de ma liste', async ({
  page,
  context,
}) => {
  const handle = await signUp(context)
  await open(page, '/settings', WIDE)

  const menu = sideMenu(page)
  await expect(menu.getByRole('link', { name: 'Paramètres' })).toHaveAttribute(
    'aria-current',
    'page',
  )
  await expect(menu.getByTestId('list-count')).toHaveText('0')
  await expect(menu.getByTestId('admin-group')).toHaveCount(0)
  await menu.getByTestId('account-card').click()
  await expect(page).toHaveURL(`/u/${handle}`)
  await expect(menu.getByTestId('account-card')).toHaveAttribute('aria-current', 'page')
  await expect(page.getByTestId('profile-settings')).toBeHidden()
})

test('mobile membre : l’onglet Profil puis l’engrenage mènent aux Paramètres', async ({
  page,
  context,
}) => {
  const handle = await signUp(context)
  await open(page, '/', PHONE)

  await tabBar(page).getByRole('link', { name: 'Profil' }).click()
  await expect(page).toHaveURL(`/u/${handle}`)
  await page.getByTestId('profile-settings').click()

  await expect(page).toHaveURL('/settings')
  await expect(tabBar(page).getByRole('link', { name: 'Profil' })).toHaveAttribute(
    'aria-current',
    'page',
  )
  for (const name of ['Proposer une œuvre', 'Mes propositions', 'Mes signalements']) {
    await expect(page.getByRole('button', { name })).toBeDisabled()
  }
  await expectNoViolation(page)
})

test('admin : le groupe Administration montre le catalogue et, grisé, ce qui arrive', async ({
  page,
  context,
}) => {
  await signInAsAdmin(context)
  await open(page, '/', WIDE)

  const group = sideMenu(page).getByTestId('admin-group')
  await expect(group.getByRole('button', { name: 'À traiter' })).toBeDisabled()
  await expect(group.getByRole('button', { name: 'Retraits' })).toBeDisabled()
  await expectNoViolation(page)
  await group.getByRole('link', { name: 'Fiches du catalogue' }).click()
  await expect(page).toHaveURL('/admin/catalogue')

  await page.setViewportSize(PHONE)
  await page.goto('/settings')
  await waitForHydration(page)
  await page.getByTestId('settings-admin').getByRole('link').click()
  await expect(page).toHaveURL('/admin/catalogue')
})

for (const width of [320, 390]) {
  test(`pseudo de 30 caractères : pas de défilement horizontal à ${width} px`, async ({
    page,
    context,
  }) => {
    const handle = await signUp(context, uniqueHandle(MAX_HANDLE_LENGTH))

    for (const path of ['/', WORK_PATH, '/settings', `/u/${handle}`]) {
      await open(page, path, { width, height: 800 })
      expect(await horizontalOverflow(page), path).toBeLessThanOrEqual(0)
    }
  })
}

/** Fond de page des deux thèmes (`--bg`). */
const LIGHT_BACKGROUND = 'rgb(236, 238, 240)'
const DARK_BACKGROUND = 'rgb(18, 20, 22)'

test.describe('choix du thème, système en clair', () => {
  test.use({ colorScheme: 'light' })

  test('le bouton du menu latéral garde le choix au rechargement', async ({ page }) => {
    await open(page, WORK_PATH, WIDE)
    const html = page.locator('html')
    const body = page.locator('body')
    const themeButton = sideMenu(page).getByTestId('theme-button')
    await expect(html).not.toHaveAttribute('data-theme')
    await expect(body).toHaveCSS('background-color', LIGHT_BACKGROUND)

    await themeButton.click()
    await expect(html).toHaveAttribute('data-theme', 'light')
    await themeButton.click()
    await expect(html).toHaveAttribute('data-theme', 'dark')
    await expect(body).toHaveCSS('background-color', DARK_BACKGROUND)

    // Le cookie est lu au rendu serveur : la page arrive déjà en sombre.
    await page.reload()
    await waitForHydration(page)
    await expect(html).toHaveAttribute('data-theme', 'dark')
    await expect(body).toHaveCSS('background-color', DARK_BACKGROUND)

    await themeButton.click()
    await expect(html).not.toHaveAttribute('data-theme')
    await expect(body).toHaveCSS('background-color', LIGHT_BACKGROUND)
  })
})

test.describe('choix du thème, système en sombre', () => {
  test.use({ colorScheme: 'dark' })

  test('dans les Paramètres, le clair forcé l’emporte sur le système', async ({
    page,
    context,
  }) => {
    await signUp(context)
    await open(page, '/settings', PHONE)
    const body = page.locator('body')
    await expect(body).toHaveCSS('background-color', DARK_BACKGROUND)

    await page.getByRole('radio', { name: 'Clair' }).check()
    await expect(body).toHaveCSS('background-color', LIGHT_BACKGROUND)
  })
})
