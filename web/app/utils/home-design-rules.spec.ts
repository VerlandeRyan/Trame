import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ruleBody } from '~~/vitest.support'

// Vitest s'exécute depuis `web/`.
const readSource = (file: string) => readFileSync(join(resolve(process.cwd(), 'app'), file), 'utf8')

// Garde-fous de #314 : des rendus validés à l'œil, qu'aucun autre test ne voit (le jeu de démo n'a
// pas d'images). Les changer demande un nouvel accord visuel.
describe('rendu validé de l’accueil', () => {
  it('une couverture avec image n’a ni liseré ni contour', () => {
    const cover = readSource('components/work/Cover.vue')

    expect(ruleBody(cover, 'cover--image img')).not.toMatch(/padding|border|outline/)
    expect(ruleBody(cover, 'cover')).not.toMatch(/padding|border:|outline/)
  })

  it.each([
    [
      'la couverture sans image',
      'components/work/Cover.vue',
      '@include screentone(var(--ink-3), 7px, 150deg, 75%, $fade-start: 10%, $dot: 1.1px);',
    ],
    [
      'ses cartes',
      'assets/styles/_mixins.scss',
      '@include screentone(var(--ink), 7px, 295deg, 55%, $fade-start: 5%, $dot: 1.1px);',
    ],
    [
      'le mur du visiteur',
      'components/home/VisitorHero.vue',
      '@include screentone(var(--bg), 6px, 0deg, 80%, $fade-start: 30%, $dot: 2.1px);',
    ],
  ])('garde la trame de %s', (_, file, screentone) => {
    expect(readSource(file)).toContain(screentone)
  })

  it.each(['ResumeCard', 'Featured', 'MissingWork'])('%s porte la trame des cartes', (name) => {
    expect(readSource(`components/home/${name}.vue`)).toContain('@include card-screentone;')
  })

  it('la trame ne se voit pas à travers le bouton désactivé « Proposer une œuvre »', () => {
    const missing = readSource('components/home/MissingWork.vue')

    expect(ruleBody(missing, 'missing-work__action')).toContain('background: var(--accent-soft);')
  })

  it('la piste de la barre « Reprendre » se détache de la carte', () => {
    const bar = ruleBody(readSource('components/home/ResumeCard.vue'), 'resume-card__bar')

    expect(bar).toContain('background: color-mix(in srgb, var(--control) 45%, var(--surface));')
  })

  it.each([
    [
      'le « + » d’une couverture',
      'components/work/Card.vue',
      '@include hover-background(color-mix(in srgb, var(--on-frame) 14%, var(--frame)));',
    ],
    [
      'la pause de « À la une »',
      'components/home/Featured.vue',
      '@include hover-background(var(--sunk));',
    ],
  ])('%s change de fond au survol', (_, file, hover) => {
    expect(readSource(file)).toContain(hover)
  })
})
