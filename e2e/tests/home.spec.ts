import { expect, test, type Locator } from '@playwright/test'
import { waitForHydration } from '../support/hydration.js'

// Données de démo (db/demo-data.sql) : À la une = Hollow Tide, Crépuscule, Aube ; mieux notées = 3 œuvres.
// Hollow Tide (12 ajouts) et Crépuscule (9) gardent leur place quoi que fassent les autres specs.
const FIRST_FEATURED = 'Marée creuse'
const SECOND_FEATURED = 'Étoile Vagabonde – Crépuscule'

/**
 * Attend la troisième œuvre de « À la une » et renvoie son titre. Aube (5 ajouts) peut y être
 * dépassée par une œuvre à laquelle d'autres specs ajoutent des entrées au même moment.
 */
async function readThirdFeatured(title: Locator): Promise<string> {
  await expect(title).toHaveText(new RegExp(`^(?!(${FIRST_FEATURED}|${SECOND_FEATURED})$).+`))
  return (await title.textContent()) ?? ''
}
test("accueil en français, sans préfixe d'URL", async ({ page }) => {
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr-FR')
  await expect(page.getByTestId('home-title')).toHaveText(
    'La création européenne, à suivre en un seul endroit',
  )
  await expect(page.getByTestId('home-intro')).toContainText(
    'Manga, BD, webtoons et webcomics : note où tu en es',
  )
})

test('accueil en anglais sous /en', async ({ page }) => {
  await page.goto('/en')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB')
  await expect(page.getByTestId('home-intro')).toContainText('track where you are')
})

test('le sélecteur de langue bascule vers /en', async ({ page }) => {
  // Le bouton de langue d'un visiteur est dans le menu latéral ; au mobile, sur la page Connexion.
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/')
  // Attendre l'hydratation : sinon le clic peut précéder les écouteurs.
  await waitForHydration(page)
  await page.getByRole('button', { name: "Langue de l'interface" }).click()
  await page.getByRole('link', { name: /English/ }).click()
  await expect(page).toHaveURL(/\/en\/?$/)
  await expect(page.getByTestId('home-intro')).toContainText('track where you are')
})

test('les blocs de données et le bouton inactif sont présents, sans bloc Explorer', async ({
  page,
}) => {
  await page.goto('/')

  for (const id of ['home-featured', 'home-recent', 'home-top-rated', 'home-missing']) {
    await expect(page.getByTestId(id)).toBeVisible()
  }
  await expect(page.getByTestId('home-explore')).toHaveCount(0)
  await expect(page.getByTestId('home-propose')).toBeDisabled()
  await expect(page.getByTestId('home-create-list')).toBeEnabled()
})

test('plaque d’accueil : recherche et bouton côte à côte au bureau, l’un sous l’autre au mobile', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/')
  const search = page.getByRole('main').getByRole('combobox')
  const create = page.getByTestId('home-create-list')
  const wideSearch = (await search.boundingBox())!
  expect((await create.boundingBox())!.x).toBeGreaterThan(wideSearch.x + wideSearch.width)

  await page.setViewportSize({ width: 390, height: 844 })
  const narrowSearch = (await search.boundingBox())!
  expect((await create.boundingBox())!.y).toBeGreaterThan(narrowSearch.y + narrowSearch.height)
})

test('visiteur : « + » sur une couverture demande la connexion', async ({ page }) => {
  await page.goto('/')
  await waitForHydration(page)

  await page.getByTestId('home-recent').getByTestId('work-card-add').first().click()

  await expect(page.getByRole('dialog')).toBeVisible()
})

test('l’accueil tient à 360 px, sans défilement horizontal de la page', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 })
  await page.goto('/')
  await expect(page.getByTestId('home-recent')).toBeVisible()

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
})

test('le titre est en Big Shoulders Display auto-hébergée, sans appel à un CDN', async ({
  page,
}) => {
  const outside: string[] = []
  await page.goto('/')
  const ownHost = new URL(page.url()).host
  page.on('request', (request) => {
    const { protocol, host } = new URL(request.url())
    if (protocol.startsWith('http') && host !== ownHost) outside.push(request.url())
  })
  await page.reload()
  await waitForHydration(page)

  await expect(page.getByTestId('home-title')).toHaveCSS('font-family', /Big Shoulders Display/)
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready
    return document.fonts.check("700 1em 'Big Shoulders Display'")
  })
  expect(loaded).toBe(true)
  expect(outside).toEqual([])
})

test('les deux polices sont préchargées par le HTML du serveur, et téléchargées une fois', async ({
  page,
  request,
}) => {
  const html = await (await request.get('/')).text()
  const preloaded = [...html.matchAll(/<link[^>]*rel="preload"[^>]*>/g)]
    .map(([link]) => link)
    .filter((link) => link.includes('as="font"'))
  expect(preloaded).toHaveLength(2)
  for (const link of preloaded) expect(link).toContain('crossorigin')

  const fonts: string[] = []
  page.on('request', (sent) => {
    if (sent.resourceType() === 'font') fonts.push(new URL(sent.url()).pathname)
  })
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)

  // The preloaded files are the ones the style sheet uses: no second download.
  const expected = preloaded.map((link) => /href="([^"]+)"/.exec(link)![1]!)
  const byName = (first: string, second: string) => first.localeCompare(second)
  expect(fonts.toSorted(byName)).toEqual(expected.toSorted(byName))
})

test('le badge « Populaire cette semaine » est jaune doré', async ({ page }) => {
  await page.goto('/')

  await expect(page.locator('.featured__badge').first()).toHaveCSS(
    'background-color',
    'rgb(255, 210, 63)',
  )
})

test("l'accueil ne propose aucun lien vers la galerie, même activée", async ({ page }) => {
  await page.goto('/')

  await expect(page.getByTestId('home-title')).toBeVisible()
  await expect(page.locator('a[href="/components"]')).toHaveCount(0)
})

test('les titres de l’accueil et des rayons sont à l’encre', async ({ page }) => {
  await page.goto('/')

  const ink = 'rgb(26, 30, 33)'
  await expect(page.getByTestId('home-title')).toHaveCSS('color', ink)
  await expect(page.getByRole('heading', { level: 2, name: 'À la une' })).toHaveCSS('color', ink)
  await expect(page.getByRole('heading', { level: 2, name: 'Mieux notées' })).toHaveCSS(
    'color',
    ink,
  )
})

test('au bureau, les flèches d’un rayon qui déborde le font défiler', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/')
  await waitForHydration(page)
  const row = page.getByTestId('home-recent')
  const offset = () => row.locator('ul').evaluate((list) => list.scrollLeft)
  // « Tout voir » précède les flèches.
  const seeAll = (await row.getByRole('link', { name: /Tout voir/ }).boundingBox())!
  const previous = row.getByRole('button', { name: 'Précédent : Ajoutées au catalogue' })
  expect(seeAll.x + seeAll.width).toBeLessThan((await previous.boundingBox())!.x)

  // Au début du rayon, rien avant : « Précédent » est grisée.
  const next = row.getByRole('button', { name: 'Suivant : Ajoutées au catalogue' })
  await expect(previous).toBeDisabled()
  await next.click()
  await expect.poll(offset).toBeGreaterThan(0)
  await expect(previous).toBeEnabled()

  await previous.click()
  await expect.poll(offset).toBe(0)

  // Au bout, « Suivant » l'est à son tour, et garde le focus du clavier.
  await next.focus()
  await row.locator('ul').evaluate((list) => (list.scrollLeft = list.scrollWidth))
  await expect(next).toBeDisabled()
  await expect(next).toBeFocused()

  // Trois œuvres tiennent dans la rangée : flèches grisées, et « Tout voir » au même endroit.
  const short = page.getByTestId('home-top-rated')
  await expect(short.getByRole('button', { name: 'Suivant : Les mieux notées' })).toBeDisabled()
  const shortSeeAll = (await short.getByRole('link', { name: /Tout voir/ }).boundingBox())!
  expect(shortSeeAll.x).toBeCloseTo(seeAll.x, 0)
})

test('« À la une » : les œuvres populaires de la semaine, avec précédent et suivant', async ({
  page,
}) => {
  // Les flèches n'existent qu'à partir de 1024 px ; au-dessous, on glisse.
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/')
  await waitForHydration(page)
  const title = page.getByTestId('featured-title')

  await expect(title).toHaveText(FIRST_FEATURED)
  await page.getByTestId('featured-next').click()
  await expect(title).toHaveText(SECOND_FEATURED)
  await page.getByTestId('featured-dot').nth(2).click()
  const third = await readThirdFeatured(title)

  await page.getByTestId('featured-open').click()
  await expect(page).toHaveURL(/\/work\/\d+-[a-z-]+$/)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(third)
})

test('« À la une » : le changement d’œuvre est animé, sans mouvement si l’animation est réduite', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/')
  await waitForHydration(page)
  const next = page.getByTestId('featured-next')
  const title = page.getByTestId('featured-title')

  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect(next).toHaveCSS('transition-duration', /^0\.15s/)
  await next.click()
  await expect(title).toHaveText(SECOND_FEATURED)

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(next).toHaveCSS('transition-duration', '0s')
  await page.getByTestId('featured-next').click()
  await readThirdFeatured(title)
})

test('« À la une » : chaque pastille mène à son œuvre, y compris celle du milieu', async ({
  page,
}) => {
  await page.goto('/')
  await waitForHydration(page)
  const title = page.getByTestId('featured-title')
  const dots = page.getByTestId('featured-dot')

  await dots.nth(1).click()
  await expect(title).toHaveText(SECOND_FEATURED)
  await dots.nth(2).click()
  await readThirdFeatured(title)
  await dots.nth(0).click()
  await expect(title).toHaveText(FIRST_FEATURED)
})

// Régression : des zones tactiles invisibles qui se recouvraient faisaient capter le clic de la
// pastille du milieu par sa voisine. Le point visé est celui qu'atteint un doigt ou une souris.
test('les commandes de « À la une » reçoivent leurs propres clics', async ({ page }) => {
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await waitForHydration(page)

    const stolen = await page.evaluate(() => {
      const selector =
        '[data-testid="featured-dot"], [data-testid="featured-prev"], [data-testid="featured-next"]'
      const shown = [...document.querySelectorAll(selector)].filter(
        (target) => target.getClientRects().length > 0,
      )
      return shown.flatMap((target) => {
        target.scrollIntoView({ block: 'center' })
        const box = target.getBoundingClientRect()
        const middle = box.top + box.height / 2
        // Centre, puis 6 px à l'intérieur des bords gauche et droit.
        return [box.left + box.width / 2, box.left + 6, box.right - 6].flatMap((x) => {
          const hit = document.elementFromPoint(x, middle)
          const owned = hit !== null && (hit === target || target.contains(hit))
          return owned ? [] : [`${target.textContent?.trim() || target.getAttribute('aria-label')}`]
        })
      })
    })

    expect(stolen, `${width} px`).toEqual([])
  }
})

test('« À la une » se fait glisser au doigt : à gauche la suite, à droite le retour', async ({
  page,
}) => {
  await page.goto('/')
  await waitForHydration(page)
  const title = page.getByTestId('featured-title')
  const swipe = (from: number, to: number) =>
    page.getByTestId('featured-stage').evaluate(
      (stage, [start, end]) => {
        const send = (type: string, x: number) =>
          stage.dispatchEvent(
            new PointerEvent(type, {
              bubbles: true,
              pointerType: 'touch',
              clientX: x,
              clientY: 200,
            }),
          )
        send('pointerdown', start!)
        send('pointerup', end!)
      },
      [from, to],
    )

  await swipe(300, 120)
  await expect(title).toHaveText('Étoile Vagabonde – Crépuscule')
  await swipe(100, 280)
  await expect(title).toHaveText('Marée creuse')
})

test('à la souris, la zone de clic d’une pastille ne déborde pas loin du rond ; au doigt elle fait 44 px', async ({
  page,
  hasTouch,
}) => {
  await page.goto('/')
  const dot = await page.getByTestId('featured-dot').nth(1).boundingBox()
  // Souris : 28 px de haut (le rond en fait 14) ; écran tactile : 44 px.
  expect(dot!.height).toBe(hasTouch ? 44 : 28)
})

test('le bouton « Proposer une œuvre » est visiblement inactif', async ({ page }) => {
  await page.goto('/')
  const propose = page.getByTestId('home-propose')

  await expect(propose).toBeDisabled()
  await expect(propose).toHaveCSS('opacity', '0.5')
  await expect(propose).toHaveCSS('cursor', 'not-allowed')
})

test('survol à la souris : rose pour les formats, rose soutenu pour les genres, bleu pour « Tous les… »', async ({
  page,
  hasTouch,
}) => {
  test.skip(hasTouch, 'Pas de survol sur écran tactile')
  await page.setViewportSize({ width: 1280, height: 900 })
  // Le bloc Explorer n'est plus sur l'accueil (il rejoint l'en-tête, #97) : la galerie le montre.
  await page.goto('/components')
  await waitForHydration(page)

  await page.getByTestId('explore-format-manga').hover()
  await expect(page.getByTestId('explore-format-manga')).toHaveCSS(
    'background-color',
    'rgb(214, 218, 222)',
  )
  await page.getByTestId('explore-genre-fantasy').hover()
  await expect(page.getByTestId('explore-genre-fantasy')).toHaveCSS(
    'background-color',
    'rgb(214, 218, 222)',
  )
  await page.getByTestId('explore-all-formats').hover()
  await expect(page.getByTestId('explore-all-formats')).toHaveCSS(
    'background-color',
    'rgb(225, 228, 231)',
  )
})

test('survol à la souris : la pastille sélectionnée du carrousel reste anthracite', async ({
  page,
  hasTouch,
}) => {
  test.skip(hasTouch, 'Pas de survol sur écran tactile')
  await page.goto('/')
  await waitForHydration(page)
  const dots = page.getByTestId('featured-dot')
  const line = (index: number, part: '::before' | '::after') =>
    dots.nth(index).evaluate((dot, pseudo) => getComputedStyle(dot, pseudo).backgroundColor, part)

  await dots.nth(0).hover()
  await expect.poll(() => line(0, '::after')).toBe('rgb(47, 53, 57)')
  await dots.nth(1).hover()
  await expect.poll(() => line(1, '::before')).toBe('rgb(131, 137, 143)')
})

test('« À la une » défile tout seul, et le bouton pause l’arrête', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await waitForHydration(page)
  const title = page.getByTestId('featured-title')
  const filling = () =>
    page
      .getByTestId('featured-dot')
      .and(page.locator('[aria-current="true"]'))
      .evaluate((dot) => getComputedStyle(dot, '::after').animationName)

  // 6 s per work.
  await expect(title).toHaveText(SECOND_FEATURED, { timeout: 10_000 })
  await page.getByTestId('featured-pause').click()
  await expect.poll(filling).toBe('none')
})

test('survol à la souris : seule la carte retient « À la une », pas son titre', async ({
  page,
  hasTouch,
}) => {
  test.skip(hasTouch, 'Pas de survol sur écran tactile')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/')
  await waitForHydration(page)
  const filling = () =>
    page
      .getByTestId('featured-dot')
      .and(page.locator('[aria-current="true"]'))
      .evaluate((dot) => getComputedStyle(dot, '::after').animationPlayState)

  await page.getByRole('heading', { name: 'À la une' }).hover()
  await expect.poll(filling).toBe('running')
  await page.getByTestId('featured-slide').hover()
  await expect.poll(filling).toBe('paused')
})

test('« À la une » reste immobile quand l’animation est réduite', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await waitForHydration(page)

  await expect(page.getByTestId('featured-pause')).toBeHidden()
  const name = await page
    .getByTestId('featured-dot')
    .first()
    .evaluate((dot) => getComputedStyle(dot, '::after').animationName)
  expect(name).toBe('none')
})

test('survol à la souris : « Tout voir » se souligne', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Pas de survol sur écran tactile')
  await page.goto('/')
  await waitForHydration(page)

  const seeAll = page.getByTestId('home-recent').getByRole('link', { name: /Tout voir/ })
  await expect(seeAll).toHaveCSS('text-decoration-line', 'none')
  await seeAll.hover()
  await expect(seeAll).toHaveCSS('text-decoration-line', 'underline')
})

test('écran tactile : aucun état de survol ne reste collé après un toucher', async ({ page }) => {
  // Une tablette large : tactile, et les flèches y sont.
  await page.setViewportSize({ width: 1180, height: 820 })
  await page.goto('/')
  await waitForHydration(page)
  const hoverNone = await page.evaluate(() => matchMedia('(hover: none)').matches)
  test.skip(!hoverNone, 'Appareil à souris')

  const next = page.getByTestId('featured-next')
  await next.tap()
  await expect(page.getByTestId('featured-title')).toHaveText('Étoile Vagabonde – Crépuscule')
  await expect(next).toHaveCSS('transform', 'none')
  await expect(next).toHaveCSS('background-color', 'rgb(253, 253, 253)')
})

test('Explorer : chaque rangée de pastilles occupe toute la largeur', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/components')

  const lists = page.getByTestId('home-explore').locator('.explore__list')
  const section = await page.getByTestId('home-explore').boundingBox()
  for (const index of [0, 1]) {
    const rights = await lists
      .nth(index)
      .locator('li')
      .evaluateAll((items) => items.map((item) => item.getBoundingClientRect().right))
    expect(Math.abs(Math.max(...rights) - (section!.x + section!.width))).toBeLessThan(2)
  }
})

test('« Mieux notées » : seulement les œuvres de 10 notes ou plus, avec la moyenne', async ({
  page,
}) => {
  await page.goto('/')
  const shelf = page.getByTestId('home-top-rated')

  await expect(shelf.getByTestId('shelf-work').locator('h3')).toHaveText([
    'Étoile Vagabonde',
    'Basalte – Le Recueil des Braises',
    'Marée creuse',
  ])
  const first = shelf.getByTestId('shelf-work').first()
  await expect(first).toContainText('9,0/10')
  await expect(first).not.toContainText('notes')
})

test('un clic sur la note posée sur la couverture ouvre la fiche', async ({ page }) => {
  await page.goto('/')
  await waitForHydration(page)
  const score = page.getByTestId('home-top-rated').locator('.work-card__score').first()
  await score.scrollIntoViewIfNeeded()
  const box = (await score.boundingBox())!

  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2)

  await expect(page).toHaveURL(/\/work\/\d+-[a-z-]+$/)
})

test('« À la une » ne commence à tourner qu’une fois la page active', async ({ request }) => {
  // A fill already running in the server's HTML could end before anything listens to its end.
  const html = await (await request.get('/')).text()

  expect(html).not.toMatch(/class="[^"]*featured--playing/)
})

test('« À la une » : au clavier, le bouton pause relance le défilement', async ({
  page,
  hasTouch,
}) => {
  test.skip(hasTouch, 'Parcours au clavier')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await waitForHydration(page)
  await page.getByTestId('featured-dot').first().focus()
  await page.keyboard.press('Shift+Tab')
  await expect(page.getByTestId('featured-pause')).toBeFocused()

  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')

  await expect
    .poll(() =>
      page
        .getByTestId('featured-dot')
        .and(page.locator('[aria-current="true"]'))
        .evaluate((dot) => getComputedStyle(dot, '::after').animationPlayState),
    )
    .toBe('running')
})

test('« Populaire en ce moment » : les plus ajoutées depuis 30 jours, avec leur rang', async ({
  page,
}) => {
  await page.goto('/')

  const shelf = page.getByTestId('home-popular')
  await expect(shelf.getByRole('heading', { level: 2 })).toHaveText('Populaire en ce moment')
  const first = shelf.getByTestId('shelf-work').first()
  await expect(first.locator('h3')).toHaveText('Marée creuse')
  await expect(first).toContainText('+12 ce mois-ci')
  await expect(first.getByText('1', { exact: true })).toBeVisible()
  // Added by 12 readers, but 30 days ago.
  await expect(shelf.getByText('Étoile Vagabonde', { exact: true })).toHaveCount(0)
})

for (const { rayon, row, sort, label, first } of [
  {
    rayon: 'Ajoutées au catalogue',
    row: 'home-recent',
    sort: 'recent',
    label: 'Ajoutées récemment',
    // Les autres specs créent des œuvres : n'importe quel titre.
    first: /\S/,
  },
  {
    rayon: 'Populaire',
    row: 'home-popular',
    sort: 'popular',
    label: 'Les plus suivies',
    first: 'Marée creuse',
  },
  {
    rayon: 'Les mieux notées',
    row: 'home-top-rated',
    sort: 'rating',
    label: 'Les mieux notées',
    first: 'Étoile Vagabonde',
  },
]) {
  test(`« Tout voir » du rayon « ${rayon} » mène au catalogue trié « ${label} »`, async ({
    page,
  }) => {
    await page.goto('/')
    await waitForHydration(page)

    await page
      .getByTestId(row)
      .getByRole('link', { name: /Tout voir/ })
      .click()

    await expect(page).toHaveURL(new RegExp(`/search\\?sort=${sort}$`))
    await expect(page.getByTestId('search-sort')).toHaveText(label)
    await expect(page.getByTestId('search-result').locator('h3').first()).toContainText(first)
  })
}

test('Explorer mène à la recherche filtrée', async ({ page }) => {
  // Explorer : bloc de la galerie `/components` (voir plus haut).
  await page.goto('/components')
  await waitForHydration(page)
  await page.getByTestId('explore-format-manga').click()
  await expect(page).toHaveURL(/\/search\?format=manga$/)
  await expect(page.locator('.search-page__chip')).toHaveText('Manga')
})

test('la recherche de l’accueil mène aux résultats', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/')
  await waitForHydration(page)

  await page.getByTestId('search-input').fill('basalte')
  await page.getByTestId('search-input').press('Enter')

  await expect(page).toHaveURL(/\/search\?q=basalte$/)
  await expect(page.getByTestId('search-count')).toHaveText('3 œuvres')
})

test("pas de champ de recherche dans la coque de l'accueil, seul celui de la page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('/')

  await expect(page.getByRole('banner').getByRole('combobox')).toHaveCount(0)
  await expect(page.getByRole('main').getByRole('combobox')).toHaveCount(1)
})

test('mobile : un rayon se fait défiler, sans flèches ni défilement de la page', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await waitForHydration(page)
  const row = page.getByTestId('home-recent')

  const hidden = await row.locator('ul').evaluate((list) => list.scrollWidth - list.clientWidth)
  expect(hidden).toBeGreaterThan(0)
  await expect(row.getByRole('button', { name: /Suivant/ })).toBeHidden()
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(overflow).toBeLessThanOrEqual(0)
})

test('« À la une » : œuvre populaire, pastille et nombre de lecteurs de la semaine', async ({
  page,
}) => {
  await page.goto('/')

  await expect(page.locator('.featured__badge')).toHaveText('Populaire cette semaine')
  await expect(page.getByTestId('featured-readers')).toHaveText(
    /^\d+ lecteurs? l’(a|ont) ajoutée cette semaine$/,
  )
})

test('survol à la souris : la couverture d’un rayon grossit dans son cadre, aussi sur le « + »', async ({
  page,
  hasTouch,
}) => {
  test.skip(hasTouch, 'Survol à la souris seulement.')
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('/')
  await waitForHydration(page)

  const card = page.getByTestId('home-recent').locator('.work-card').first()
  const picture = card.locator('.cover__pad')
  await expect(picture).toHaveCSS('scale', '1')

  await card.locator('.work-card__visual a').hover()
  await expect(picture).toHaveCSS('scale', '1.07')

  await card.getByTestId('work-card-add').hover()
  await expect(picture).toHaveCSS('scale', '1.07')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(picture).toHaveCSS('scale', '1')
})

test('« À la une » au bureau : couverture à gauche, texte en haut et bouton en bas', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 900 })
  await page.goto('/')

  const slide = page.getByTestId('featured-slide')
  const cover = (await slide.locator('.cover').boundingBox())!
  const badge = (await slide.locator('.featured__badge').boundingBox())!
  const meta = (await slide.locator('.featured__meta').boundingBox())!
  const synopsis = (await slide.locator('.featured__synopsis').boundingBox())!
  const open = (await page.getByTestId('featured-open').boundingBox())!

  expect(cover.width).toBe(180)
  expect(Math.abs(badge.y - cover.y)).toBeLessThanOrEqual(2)
  expect(badge.x).toBeGreaterThan(cover.x + cover.width)
  expect(synopsis.y).toBeGreaterThan(meta.y + meta.height)
  expect(open.y).toBeGreaterThan(synopsis.y + synopsis.height)
  expect(Math.abs(open.y + open.height - (cover.y + cover.height))).toBeLessThanOrEqual(1)
  expect(Math.abs(open.x - badge.x)).toBeLessThanOrEqual(1)
})

test('« À la une » mobile : badge, titre et auteur à côté de la couverture, le reste dessous', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')

  const slide = page.getByTestId('featured-slide')
  const cover = (await slide.locator('.cover').boundingBox())!
  const badge = (await slide.locator('.featured__badge').boundingBox())!
  const title = (await page.getByTestId('featured-title').boundingBox())!
  const meta = (await slide.locator('.featured__meta').boundingBox())!

  expect(badge.x).toBeGreaterThanOrEqual(cover.x + cover.width)
  expect(title.x).toBeGreaterThanOrEqual(cover.x + cover.width)
  expect(title.y).toBeGreaterThan(badge.y)
  // Le haut du badge est aligné sur le haut de la couverture ; l'auteur est sous le titre.
  expect(Math.abs(badge.y - cover.y)).toBeLessThanOrEqual(1)
  expect(meta.x).toBeGreaterThanOrEqual(cover.x + cover.width)
  expect(meta.y).toBeGreaterThanOrEqual(title.y + title.height)

  // Le reste prend la place libérée : il commence sous la couverture, à gauche de la carte.
  const synopsis = (await slide.locator('.featured__synopsis').boundingBox())!
  expect(synopsis.y).toBeGreaterThanOrEqual(cover.y + cover.height)
  expect(synopsis.x).toBeLessThan(cover.x + cover.width)

  // Le bouton garde sa largeur naturelle, il ne remplit pas la carte.
  const open = (await page.getByTestId('featured-open').boundingBox())!
  const card = (await slide.boundingBox())!
  expect(open.width).toBeLessThan(card.width / 2)
})
