import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ruleBody } from '~~/vitest.support'

// Vitest s'exécute depuis `web/`.
const readSource = (file: string) => readFileSync(join(resolve(process.cwd(), 'app'), file), 'utf8')

// Garde-fous de #206 : à 768 px (iPad mini) la mise en page « bureau » s'appliquait trop tôt (titres
// écrits lettre par lettre, mots coupés, statuts sur deux lignes). Jusqu'à 1023 px, on garde la
// mise en page du téléphone là où le bureau est trop serré ; les deux tableaux, à côté du menu
// latéral, jusqu’à 1279 px.
describe('tableau de « Ma liste »', () => {
  it('une ligne reste une carte jusqu’à 1279 px', () => {
    const row = readSource('components/list/Row.vue')

    expect(row).not.toContain('(min-width: 768px)')
    expect(row).not.toContain('(max-width: 767px)')
    expect(row).toContain('(min-width: 1280px)')
    expect(row).toContain('(max-width: 1279px)')
  })

  it.each([
    ['pages/list.vue', 'list__columns'],
    ['pages/u/[handle]/list.vue', 'member-list__columns'],
  ])('l’en-tête de colonnes de %s n’apparaît qu’à partir de 1280 px', (file, className) => {
    const body = ruleBody(readSource(file), className)

    expect(body).toContain('(min-width: 1280px)')
    expect(body).not.toContain('(min-width: 768px)')
  })
})

describe('« Reprendre » de l’accueil', () => {
  it('garde des cartes de largeur fixe qui défilent, sans les serrer sur tablette', () => {
    const row = ruleBody(readSource('components/home/Row.vue'), 'home-row__list--resume')
    const mixins = readSource('assets/styles/_mixins.scss')
    const tracks = mixins.slice(mixins.indexOf('@mixin home-resume-tracks')).split('\n}')[0]!

    expect(row).toContain('@include home-resume-tracks')
    expect(tracks).toContain('grid-auto-columns: min(300px, 82vw)')
    expect(tracks).not.toContain('1fr')
  })
})

describe('suggestions de recherche du header', () => {
  it('la liste est plus large que le champ dès 768 px, pour que les titres respirent', () => {
    const menu = ruleBody(readSource('components/layout/SearchBox.vue'), 'search-box__menu')

    expect(menu).toContain('(min-width: 768px)')
    expect(menu).toContain('width: max(100%, 22rem)')
  })
})

describe('recherche du catalogue d’administration', () => {
  it('prend sa propre rangée jusqu’à 1535 px, les filtres passent dessous', () => {
    const search = ruleBody(readSource('pages/admin/catalogue/index.vue'), 'catalogue__search')

    expect(search).toContain('(max-width: 1535px)')
    expect(search).toContain('flex-basis: 100%')
  })
})

describe('catalogue d’administration', () => {
  it.each(['components/admin/ResourceRows.vue', 'components/admin/Filters.vue'])(
    '%s garde la mise en page du téléphone jusqu’à 1279 px',
    (file) => {
      const source = readSource(file)

      expect(source).not.toContain('(max-width: 767px)')
      expect(source).toContain('(max-width: 1279px)')
    },
  )
})
