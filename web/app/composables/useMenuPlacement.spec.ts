import { afterEach, describe, expect, it, vi } from 'vitest'
import { useMenuPlacement } from './useMenuPlacement'

describe('useMenuPlacement', () => {
  afterEach(() => {
    document.body.innerHTML = ''
    vi.restoreAllMocks()
  })

  it('place le menu sous le bouton quand rien ne le gêne', () => {
    const trigger = { top: 100, bottom: 140 }

    expect(useMenuPlacement()(trigger).isAbove).toBe(false)
  })

  it('ne compte pas la barre d’onglets flottante dans la place au-dessous', () => {
    const tabBar = document.createElement('nav')
    tabBar.className = 'layout-tab-bar'
    document.body.append(tabBar)
    vi.spyOn(tabBar, 'getBoundingClientRect').mockReturnValue({
      top: 200,
      height: 64,
    } as DOMRect)
    const trigger = { top: 150, bottom: 190 }

    expect(useMenuPlacement()(trigger, 120).isAbove).toBe(true)
  })

  it('ignore la barre d’onglets quand elle est masquée', () => {
    const tabBar = document.createElement('nav')
    tabBar.className = 'layout-tab-bar'
    document.body.append(tabBar)
    vi.spyOn(tabBar, 'getBoundingClientRect').mockReturnValue({ top: 0, height: 0 } as DOMRect)

    expect(useMenuPlacement()({ top: 100, bottom: 140 }).isAbove).toBe(false)
  })

  it('ne compte pas la barre du haut collante dans la place au-dessus', () => {
    const header = document.createElement('header')
    header.className = 'layout-top-bar'
    document.body.append(header)
    vi.spyOn(header, 'getBoundingClientRect').mockReturnValue({
      bottom: window.innerHeight,
    } as DOMRect)
    const trigger = { top: window.innerHeight - 50, bottom: window.innerHeight - 10 }

    expect(useMenuPlacement()(trigger).isAbove).toBe(false)
  })

  it('ouvre au-dessus quand le bas de la fenêtre est trop court', () => {
    const trigger = { top: window.innerHeight - 50, bottom: window.innerHeight - 10 }

    expect(useMenuPlacement()(trigger).isAbove).toBe(true)
  })
})
