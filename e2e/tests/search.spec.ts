import { expect, test } from '@playwright/test'
import { waitForHydration } from '../support/hydration.js'

// Bureau par défaut, y compris dans le projet iPhone ; les tests mobiles fixent leur largeur.
test.use({ viewport: { width: 1280, height: 800 } })

// US-01 : suggestions, page de résultats, filtres.
test.describe('suggestions', () => {
  test('apparaissent dès 2 caractères et mènent à la fiche', async ({ page }) => {
    await page.goto('/')
    await waitForHydration(page)
    const input = page.getByTestId('search-input').first()

    await input.fill('l')
    await expect(page.getByTestId('search-suggestions').first()).toBeHidden()

    await input.fill('lanternes')
    const menu = page.getByTestId('search-suggestions').first()
    await expect(menu).toBeVisible()
    await expect(menu.getByRole('option').first()).toContainText('Les Lanternes de Brume')
    await expect(menu.getByRole('option').first()).toContainText(
      'Manhwa · Webtoon · Mélodie Vasseur',
    )

    await menu.getByRole('option').first().click()
    await expect(page).toHaveURL(/\/work\/1-les-lanternes-de-brume$/)
  })

  test('mettent en gras les mots saisis et disent quand rien ne correspond', async ({ page }) => {
    await page.goto('/')
    await waitForHydration(page)
    const input = page.getByTestId('search-input').first()
    const menu = page.getByTestId('search-suggestions').first()

    await input.fill('lanternes')
    await expect(menu.getByRole('option').first().locator('strong')).toHaveText('Lanternes')

    await input.fill('zzzz')
    await expect(menu).toHaveText('Aucune œuvre ne correspond à « zzzz ».')
    await expect(menu.getByRole('option')).toHaveCount(0)
  })

  test('se rouvrent au clic dans le champ', async ({ page }) => {
    await page.goto('/search?q=basalte')
    await waitForHydration(page)
    const input = page.getByTestId('search-input').first()
    const menu = page.getByTestId('search-suggestions').first()
    await expect(menu).toBeHidden()

    await input.click()
    await expect(menu).toBeVisible()
    await input.press('Escape')
    await expect(menu).toBeHidden()
    await input.click()
    await expect(menu).toBeVisible()
  })

  test('la croix du champ efface la saisie, ferme les suggestions et rend le focus', async ({
    page,
  }) => {
    await page.goto('/')
    await waitForHydration(page)
    const input = page.getByTestId('search-input').first()
    await expect(page.getByTestId('search-clear').first()).toBeHidden()

    await input.fill('lanternes')
    await expect(page.getByTestId('search-suggestions').first()).toBeVisible()
    await page.getByTestId('search-clear').first().click()

    await expect(input).toHaveValue('')
    await expect(input).toBeFocused()
    await expect(page.getByTestId('search-suggestions').first()).toBeHidden()
    await expect(page.getByTestId('search-clear').first()).toBeHidden()
  })

  test('se ferment avec Échap et Entrée ouvre la page de résultats', async ({ page }) => {
    await page.goto('/')
    await waitForHydration(page)
    const input = page.getByTestId('search-input').first()

    await input.fill('basalte')
    await expect(page.getByTestId('search-suggestions').first()).toBeVisible()
    await input.press('Escape')
    await expect(page.getByTestId('search-suggestions').first()).toBeHidden()

    await input.press('Enter')
    await expect(page).toHaveURL(/\/search\?q=basalte$/)
    await expect(page.getByTestId('search-count')).toHaveText('3 œuvres')
  })
})

test.describe('page de résultats', () => {
  test('seule la croix d’une pastille retire son filtre', async ({ page }) => {
    await page.goto('/search?q=basalte&type=series')
    await waitForHydration(page)
    await expect(page.getByTestId('search-result')).toHaveCount(1)

    await page.locator('.search-page__chip').getByText('Série').click()
    await expect(page).toHaveURL(/type=series/)

    await page.getByRole('button', { name: 'Retirer le filtre Série' }).click()
    await expect(page).not.toHaveURL(/type=/)
    await expect(page.getByTestId('search-result')).toHaveCount(3)
  })

  test('la pastille du texte cherché le retire et garde les filtres', async ({ page }) => {
    await page.goto('/search?q=basalte&type=series')
    await waitForHydration(page)
    await expect(page.getByTestId('search-result')).toHaveCount(1)

    await page.getByRole('button', { name: 'Retirer la recherche basalte' }).click()

    await expect(page).toHaveURL(/\/search\?type=series$/)
    await expect(page.locator('.search-page__query-chip')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Retirer le filtre Série' })).toBeVisible()
  })

  test('la croix du champ retire aussi la recherche et garde les filtres', async ({ page }) => {
    await page.goto('/search?q=basalte&type=series')
    await waitForHydration(page)

    await page.getByTestId('search-clear').first().click()

    await expect(page).toHaveURL(/\/search\?type=series$/)
    await expect(page.getByTestId('search-input').first()).toHaveValue('')
  })

  test('liste les résultats, filtre par type et retire le filtre', async ({ page }) => {
    await page.goto('/search?q=basalte')
    // Hydratation terminée : sinon la case cochée trop tôt n'est pas prise en compte.
    await waitForHydration(page)
    await expect(page.getByTestId('search-result')).toHaveCount(3)

    await page.getByTestId('menu-type').click()
    await page.getByTestId('menu-type-oneshot').check()
    await expect(page).toHaveURL(/type=oneshot/)
    await expect(page.getByTestId('search-result')).toHaveCount(1)
    await expect(page.getByTestId('search-result')).toContainText('Basalte – Histoires de Cendre')
    await expect(page.getByTestId('menu-type-series')).toBeVisible()

    await page.getByTestId('filters-clear').click()
    await expect(page.getByTestId('search-result')).toHaveCount(3)
    await expect(page).not.toHaveURL(/type=/)
  })

  test('« Retour » saute les filtres cochés et ramène à la page d’avant la recherche', async ({
    page,
  }) => {
    await page.goto('/')
    await page.goto('/search?q=basalte')
    await waitForHydration(page)

    await page.getByTestId('menu-type').click()
    await page.getByTestId('menu-type-series').check()
    await expect(page).toHaveURL(/type=series/)
    await page.getByTestId('menu-format').click()
    await page.getByTestId('menu-format-manga').check()
    await expect(page).toHaveURL(/format=manga/)

    await page.goBack()

    await expect(page).toHaveURL(/127\.0\.0\.1:\d+\/$/)
  })

  test('trie par titre ou par date d’ajout et garde le choix dans l’adresse', async ({ page }) => {
    await page.goto('/search?q=basalte')
    await waitForHydration(page)
    const titles = page.getByTestId('search-result').locator('h3')
    await expect(titles).toHaveCount(3)

    const sort = page.getByTestId('search-sort')
    await sort.click()
    await expect(page.getByRole('option', { name: 'Pertinence' })).toBeVisible()
    await page.getByRole('option', { name: 'Titre (A → Z)' }).click()
    await expect(page).toHaveURL(/sort=title/)
    await expect(sort).toHaveText('Titre (A → Z)')
    await expect(titles).toHaveText([
      'Basalte – Histoires de Cendre',
      'Basalte – Le Recueil des Braises',
      'Chroniques de Basalte',
    ])

    // Le jeu de démo est chargé d'un coup (même date d'ajout) : l'ordre exact est couvert côté API.
    await sort.click()
    await page.getByRole('option', { name: 'Ajoutées récemment' }).click()
    await expect(page).toHaveURL(/sort=recent/)
    await expect(sort).toHaveText('Ajoutées récemment')
    await expect(titles).toHaveCount(3)
  })

  test('au mobile, le bouton de tri montre le tri choisi à la place de « Trier par »', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 320, height: 700 })
    await page.goto('/search?sort=recent&type=series')
    await waitForHydration(page)

    const sort = page.getByTestId('search-sort')
    await expect(sort).toHaveText('Ajoutées récemment')
    // Une valeur masquée pour l'œil garde une boîte d'un pixel : on mesure sa largeur.
    const value = await sort.locator('.select__value').boundingBox()
    expect(value!.width).toBeGreaterThan(100)
    await expect(page.locator('.search-page__sort .select__prefix')).toBeHidden()
    // Le nom le plus long tient à côté de « Filtres » sur l'écran le plus étroit.
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      ),
    ).toBe(0)
  })

  test('la moyenne n’apparaît qu’avec le tri « Les mieux notées », les œuvres notées en tête', async ({
    page,
  }) => {
    await page.goto('/search?sort=rating')
    await waitForHydration(page)
    const results = page.getByTestId('search-result')
    const scores = results.locator('.work-card__score')

    await expect(results.nth(0)).toContainText('Étoile Vagabonde')
    await expect(results.nth(1)).toContainText('Basalte – Le Recueil des Braises')
    await expect(results.nth(2)).toContainText('Marée creuse')
    // Les seules œuvres de démo à 10 notes.
    await expect(scores).toHaveText([/9,0\/10/, /8,0\/10/, /7,0\/10/])

    await page.getByTestId('search-sort').click()
    await page.getByRole('option', { name: 'Les plus suivies' }).click()

    await expect(page).toHaveURL(/sort=popular/)
    // Hollow Tide (12 ajouts) garde la tête quoi que fassent les autres specs.
    await expect(results.nth(0)).toContainText('Marée creuse')
    await expect(scores).toHaveCount(0)
  })

  test('le menu d’un filtre n’a pas la bordure par défaut du navigateur', async ({ page }) => {
    await page.goto('/search?q=basalte')
    await waitForHydration(page)

    await page.getByTestId('menu-type').click()
    await expect(page.getByTestId('menu-type-series')).toBeVisible()

    await expect(page.locator('.multi-select__panel:visible')).toHaveCSS('border-top-width', '0px')
  })

  test('plusieurs valeurs par catégorie : elles s’additionnent', async ({ page }) => {
    await page.goto('/search?q=basalte&type=series')
    await waitForHydration(page)
    await expect(page.getByTestId('search-result')).toHaveCount(1)

    await page.getByTestId('menu-type').click()
    await page.getByTestId('menu-type-oneshot').check()

    await expect(page).toHaveURL(/type=series%2Coneshot|type=series,oneshot/)
    await expect(page.getByTestId('search-result')).toHaveCount(2)
    await expect(page.getByTestId('menu-type-series')).toBeChecked()
    await expect(page.getByTestId('menu-type-oneshot')).toBeChecked()
    await expect(page.getByTestId('menu-type')).toContainText('2')
  })

  test('la langue d’origine est signalée devant le titre quand elle diffère', async ({ page }) => {
    await page.goto('/search?q=hollow')
    await expect(page.getByTestId('search-result').locator('h3')).toContainText('EN : Marée creuse')

    await page.goto('/en/search?q=hollow')
    await expect(page.getByTestId('search-result').locator('h3')).toHaveText('Hollow Tide')
  })

  test('changer de langue garde la recherche et les filtres dans l’adresse', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/search?q=basalte&type=series,oneshot&sort=title')
    await waitForHydration(page)

    await page.getByRole('button', { name: "Langue de l'interface" }).click()
    await page.getByRole('link', { name: /English/ }).click()

    await expect(page).toHaveURL(/\/en\/search\?/)
    const url = new URL(page.url())
    expect(url.searchParams.get('q')).toBe('basalte')
    expect(url.searchParams.get('type')).toBe('series,oneshot')
    expect(url.searchParams.get('sort')).toBe('title')
    await expect(page.getByTestId('search-count')).toHaveText('2 works')
  })

  test('sans texte de recherche : le catalogue, du plus récemment ajouté', async ({ page }) => {
    await page.goto('/search')
    await waitForHydration(page)

    // Les 11 œuvres de démo, plus celles que les autres parcours (administration) créent en parallèle.
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Catalogue')
    const count = page.getByTestId('search-count')
    await expect(count).toHaveText(/^\d+ œuvres$/)
    expect(Number.parseInt((await count.textContent()) ?? '', 10)).toBeGreaterThanOrEqual(11)
    await expect(page.getByTestId('search-result').first()).toBeVisible()
    await page.getByTestId('search-sort').click()
    await expect(page.getByRole('option', { name: 'Pertinence' })).toHaveCount(0)
  })

  test('lancer une recherche après avoir fait défiler remonte en haut de la page', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 360 })
    await page.goto('/search')
    await waitForHydration(page)
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight))
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0)

    const input = page.getByTestId('search-input').first()
    await input.fill('basalte')
    await input.press('Enter')

    await expect(page).toHaveURL(/q=basalte/)
    await expect(page.getByTestId('search-count')).toHaveText('3 œuvres')
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0)
  })

  test('lancer une recherche après un changement de langue met la liste à jour', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/search')
    await waitForHydration(page)
    await page.getByRole('button', { name: "Langue de l'interface" }).click()
    await page.getByRole('link', { name: /English/ }).click()
    await expect(page).toHaveURL(/\/en\/search/)
    await waitForHydration(page)

    // Sous charge, la page anglaise peut ne pas être hydratée : on recommence la saisie jusqu'à
    // ce que le champ réagisse.
    const input = page.getByTestId('search-input').first()
    await expect(async () => {
      await input.fill('basalte')
      await input.press('Enter')
      await expect(page).toHaveURL(/\/en\/search\?q=basalte/, { timeout: 1500 })
    }).toPass()

    await expect(page.getByTestId('search-count')).toHaveText('3 works')
  })

  test('aucun résultat : carte centrée, sans menus de filtres', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 800 })
    await page.goto('/search?q=xyzqw')
    await waitForHydration(page)

    const card = await page.getByTestId('search-empty').boundingBox()
    expect(card).toBeTruthy()
    // Au centre du contenu, à droite du menu latéral.
    const main = (await page.locator('main').boundingBox())!
    const center = card!.x + card!.width / 2
    expect(Math.abs(center - (main.x + main.width / 2))).toBeLessThan(40)
    expect(card!.width).toBeGreaterThan(400)
    await expect(page.getByTestId('menu-type')).toHaveCount(0)
  })

  test('sans résultat : message et bouton de proposition inactif', async ({ page }) => {
    await page.goto('/search?q=xyzqw')

    await expect(page.getByTestId('search-count')).toHaveText('0 œuvre')
    await expect(page.getByTestId('search-empty')).toContainText(
      "Cette œuvre n'est pas encore dans Trame",
    )
    await expect(page.getByTestId('search-propose')).toBeDisabled()
  })

  test('mobile : le champ est dans la page et les filtres dans une fenêtre', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/search?q=xyzqw')
    await waitForHydration(page)
    await expect(page.getByRole('button', { name: /^Filtres/ })).toHaveCount(0)

    await page.goto('/search?q=basalte')
    await waitForHydration(page)

    // Le bouton et le tri, côte à côte, ont la même hauteur.
    const filtersButton = page.getByRole('button', { name: /^Filtres/ })
    const buttonBox = (await filtersButton.boundingBox())!
    const sortBox = (await page.locator('.search-page__sort').boundingBox())!
    expect(Math.round(buttonBox.height)).toBe(Math.round(sortBox.height))

    await filtersButton.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    const box = await dialog.boundingBox()
    expect(Math.round(box!.y + box!.height)).toBe(844)
    await expect(dialog.getByTestId('sheet-reset')).toBeVisible()
    expect(await page.evaluate(() => getComputedStyle(document.documentElement).overflow)).toBe(
      'hidden',
    )
    // Complément de la page figée : vérifié là où la propriété existe.
    const overscroll = await dialog.locator('.modal__body').evaluate((element) => ({
      supported: CSS.supports('overscroll-behavior', 'contain'),
      value: getComputedStyle(element).getPropertyValue('overscroll-behavior-y'),
    }))
    if (overscroll.supported) expect(overscroll.value).toBe('contain')
    await dialog.getByRole('button', { name: 'Type' }).click()
    await dialog.getByTestId('filter-type-oneshot').click()
    await expect(dialog.getByTestId('filter-type-oneshot')).toHaveAttribute('aria-pressed', 'true')
    await expect(dialog.getByTestId('sheet-apply')).toHaveText('Voir 1 œuvre')
    await dialog.getByTestId('sheet-apply').click()

    await expect(page.getByTestId('search-result')).toHaveCount(1)
    await expect(page.getByRole('button', { name: 'Filtres 1' })).toBeVisible()
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })

  test('mobile : une recherche vidée au clavier puis validée est retirée', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/search?q=basalte')
    await waitForHydration(page)

    const input = page.getByTestId('search-input').first()
    await input.fill('')
    await input.press('Enter')

    await expect(page).toHaveURL(/\/search$/)
  })

  test('mobile : la feuille de filtres arrive avec l’animation des menus', async ({ page }) => {
    // Les E2E réduisent les animations par défaut.
    await page.emulateMedia({ reducedMotion: 'no-preference' })
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/search?q=basalte')
    await waitForHydration(page)

    await page.getByRole('button', { name: /^Filtres/ }).click()

    await expect(page.getByRole('dialog')).toHaveCSS('animation-duration', '0.12s')
  })

  test('les cartes nomment un duo et disent « Collectif » à partir de trois', async ({ page }) => {
    await page.goto('/search?q=basalte')
    await waitForHydration(page)
    const anthology = page.getByTestId('search-result').filter({ hasText: 'Recueil des Braises' })
    await expect(anthology).toContainText('Collectif')

    await page.goto('/search?q=archipels')
    await waitForHydration(page)
    await expect(page.getByTestId('search-result').first()).toContainText('Inès Calvet, Yanis Roux')
  })

  test('une suggestion nomme l’auteur cherché à la place de « Collectif »', async ({ page }) => {
    await page.goto('/')
    await waitForHydration(page)
    await page.getByTestId('search-input').first().fill('Ambre Duval')
    const anthology = page.getByRole('option').filter({ hasText: 'Recueil des Braises' })
    await expect(anthology).toContainText('Ambre Duval')
    await expect(anthology).not.toContainText('Collectif')
  })

  test('mobile : un genre introuvable le dit dans la feuille de filtres', async ({ page }) => {
    // Le jeu de démo n'a pas les sept genres qui font apparaître la recherche : ils sont simulés.
    const genres = [
      'fantasy',
      'humor',
      'science_fiction',
      'adventure',
      'romance',
      'horror',
      'sport',
    ]
    await page.route('**/api/v1/works/facets*', (route) =>
      route.fulfill({
        json: {
          type: [],
          format: [{ code: 'bd', count: 2 }],
          genre: genres.map((code) => ({ code, count: 1 })),
          status: [],
          originalLanguage: [],
        },
      }),
    )
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/search')
    await waitForHydration(page)
    await page.getByRole('button', { name: /^Filtres/ }).click()
    const sheet = page.getByRole('dialog')
    // Un choix relance les compteurs depuis le navigateur.
    await sheet.getByTestId('filter-format-bd').click()
    await sheet.getByRole('searchbox').fill('zzz')
    await expect(sheet.getByRole('status')).toHaveText('Aucun genre trouvé')
  })

  test('une carte n’écrit pas deux fois le même titre', async ({ page }) => {
    // La démo n’a pas d’œuvre étrangère sans titre traduit : la liste est simulée.
    const item = {
      originalLanguage: 'en',
      type: 'oneshot',
      status: 'completed',
      formats: [],
      coverPath: null,
      authors: [],
    }
    const items = [
      { ...item, id: 1, title: 'Paper Lantern', originalTitle: 'Paper Lantern' },
      { ...item, id: 2, title: 'Marée basse', originalTitle: 'Low Tide' },
    ]
    await page.route(
      (url) => url.pathname === '/api/v1/works',
      (route) =>
        route.fulfill({ json: { items, page: 1, pageSize: 20, total: 2, approximate: false } }),
    )
    // Parti de l’accueil, la page de résultats charge sa liste depuis le navigateur.
    await page.goto('/')
    await waitForHydration(page)
    const input = page.getByTestId('search-input').first()
    await input.fill('lantern')
    await input.press('Enter')

    const cards = page.getByTestId('search-result')
    await expect(cards.nth(1).locator('.work-card__original')).toContainText('Low Tide')
    await expect(cards.first().locator('.work-card__original')).toHaveCount(0)
  })

  test('le titre original d’une carte est écrit avec la vraie italique', async ({ page }) => {
    await page.goto('/search?originalLanguage=en')
    await waitForHydration(page)
    const title = page.locator('.work-card__original [lang="en"]').first()
    await expect(title).toHaveCSS('font-style', 'italic')

    // La police italique est servie : sans elle, le navigateur penche les lettres droites.
    const italicLoaded = () =>
      page.evaluate(() =>
        [...document.fonts].some(
          (font) =>
            font.family.includes('Sofia') && font.style === 'italic' && font.status === 'loaded',
        ),
      )
    await expect.poll(italicLoaded).toBe(true)
  })

  test('mobile : les groupes de la feuille se replient, en disant ce qui est choisi', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/search?format=bd')
    await waitForHydration(page)
    await page.getByRole('button', { name: /^Filtres/ }).click()
    const sheet = page.getByRole('dialog')
    const format = sheet.getByRole('button', { name: /^Format/ })
    await expect(format).toHaveAttribute('aria-expanded', 'true')

    await page.getByTestId('sheet-collapse').click()

    await expect(format).toHaveAttribute('aria-expanded', 'false')
    await expect(format).toHaveText(/BD/)
    await expect(sheet.getByTestId('filter-format-bd')).toBeHidden()
    await expect(page.getByTestId('sheet-collapse')).toHaveText('Tout déplier')
  })

  test('la feuille de filtres se referme quand la fenêtre passe au format bureau', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/search?q=basalte&type=series')
    await waitForHydration(page)
    await page.getByRole('button', { name: /^Filtres/ }).click()
    await expect(page.getByRole('dialog')).toBeVisible()

    await page.setViewportSize({ width: 1280, height: 800 })

    await expect(page.getByRole('dialog')).toBeHidden()
    await expect(page.getByTestId('menu-type')).toBeVisible()
  })
})

// La démo n'a que 11 œuvres (une page de 20) : la liste est simulée côté navigateur pour obtenir
// 45 résultats, sans toucher aux données partagées par les autres tests. La recherche part de
// l'accueil, pour que la page de résultats charge sa liste depuis le navigateur.
test('pagination : les pages prennent le fond creux au survol, sans bouger, la page courante ne change pas', async ({
  page,
  hasTouch,
}) => {
  test.skip(hasTouch, 'Pas de survol sur écran tactile')
  await page.route(
    (url) => url.pathname === '/api/v1/works',
    async (route) => {
      const items = Array.from({ length: 20 }, (_, index) => ({
        id: index + 1,
        title: `Œuvre ${index + 1}`,
        originalTitle: `Œuvre ${index + 1}`,
        originalLanguage: 'fr',
        type: 'oneshot',
        status: 'completed',
        formats: [],
        coverPath: null,
        authors: [],
      }))
      await route.fulfill({ json: { items, page: 1, pageSize: 20, total: 45, approximate: false } })
    },
  )
  await page.goto('/')
  await waitForHydration(page)
  const input = page.getByTestId('search-input').first()
  await input.fill('œuvre')
  await input.press('Enter')

  const secondPage = page.locator('.pagination__item', { hasText: /^2$/ })
  await secondPage.hover()
  await expect(secondPage).toHaveCSS('background-color', 'rgb(225, 228, 231)')
  await expect(secondPage).toHaveCSS('transform', 'none')

  const currentPage = page.locator('.pagination__item--current')
  await currentPage.hover()
  await expect(currentPage).toHaveCSS('background-color', 'rgb(47, 53, 57)')
  await expect(currentPage).toHaveCSS('transform', 'none')
})

test('la page occupe toute la hauteur de la fenêtre', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/search?q=xyzqw')
  const main = await page.locator('main').boundingBox()
  expect(Math.round(main!.y + main!.height)).toBe(900)
})
