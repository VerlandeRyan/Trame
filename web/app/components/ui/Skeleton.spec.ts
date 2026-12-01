import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { describe, expect, it } from 'vitest'
import UiSkeleton from './Skeleton.vue'

describe('UiSkeleton', () => {
  it('est ignoré des lecteurs d’écran et sans texte', async () => {
    const wrapper = await mountSuspended(UiSkeleton)

    expect(wrapper.attributes('aria-hidden')).toBe('true')
    expect(wrapper.text()).toBe('')
  })

  it('est une barre par défaut', async () => {
    const wrapper = await mountSuspended(UiSkeleton)

    expect(wrapper.classes()).toContain('skeleton--bar')
  })

  it.each(['bar', 'cover', 'button'] as const)('prend la forme « %s »', async (shape) => {
    const wrapper = await mountSuspended(UiSkeleton, { props: { shape } })

    expect(wrapper.classes()).toContain(`skeleton--${shape}`)
  })

  it('donne à une couverture la largeur du palier demandé', async () => {
    const wrapper = await mountSuspended(UiSkeleton, { props: { shape: 'cover', size: 'sm' } })

    expect(wrapper.attributes('style')).toContain('--skeleton-width: 64px')
  })

  it('donne une autre largeur à partir de 768 px avec « wideSize »', async () => {
    const wrapper = await mountSuspended(UiSkeleton, {
      props: { shape: 'cover', size: 'xl', wideSize: 'hero' },
    })

    expect(wrapper.attributes('style')).toContain('--skeleton-width: 112px')
    expect(wrapper.attributes('style')).toContain('--skeleton-wide-width: 210px')
  })

  it('laisse la largeur à l’appelant sans palier', async () => {
    const wrapper = await mountSuspended(UiSkeleton, { props: { shape: 'cover' } })

    expect(wrapper.attributes('style')).toBeUndefined()
  })

  it('garde les attributs de l’appelant', async () => {
    const wrapper = await mountSuspended(UiSkeleton, { attrs: { 'data-testid': 'sk' } })

    expect(wrapper.attributes('data-testid')).toBe('sk')
  })

  it('laisse l’écran masquer un squelette : son `display` de base ne pèse rien', () => {
    const source = readFileSync(resolve(process.cwd(), 'app/components/ui/Skeleton.vue'), 'utf8')

    expect(source).toMatch(/:where\(\.skeleton\)\s*\{\s*display: block;/)
  })

  it('ne fait briller que sous « prefers-reduced-motion: no-preference »', () => {
    const source = readFileSync(resolve(process.cwd(), 'app/components/ui/Skeleton.vue'), 'utf8')
    const animation = source.indexOf('animation:')

    expect(animation).toBeGreaterThan(-1)
    expect(source.lastIndexOf('prefers-reduced-motion: no-preference', animation)).toBeGreaterThan(
      -1,
    )
    expect(source).not.toMatch(/!important/)
  })
})
