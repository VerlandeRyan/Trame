/** The server-rendered layout must not move once the page hydrates (no jump on reload). */
import { expect, test, type Page } from '@playwright/test'
import { waitForHydration } from '../support/hydration.js'

type Box = [x: number, y: number, width: number, height: number]

/**
 * Rounded box of every visible element of the header and the main area, keyed by tag, first class
 * and rank among its twins, so a moved or resized element is reported by name. Measured once the
 * web fonts are loaded: a late font resizes the text without any hydration at fault.
 */
async function measureLayout(page: Page): Promise<Record<string, Box>> {
  return page.evaluate(async () => {
    await document.fonts.ready
    const seen: Record<string, number> = {}
    const boxes: Record<string, Box> = {}
    for (const element of document.querySelectorAll('header *, main *')) {
      const rect = element.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) continue
      const firstClass =
        typeof element.className === 'string' ? element.className.split(' ')[0] : ''
      const base = `${element.tagName}.${firstClass}`
      seen[base] = (seen[base] ?? 0) + 1
      boxes[`${base}#${seen[base]}`] = [
        Math.round(rect.x),
        Math.round(rect.y),
        Math.round(rect.width),
        Math.round(rect.height),
      ]
    }
    return boxes
  })
}

// Pages whose shared components (`.panel`…) are restyled by a page class of the same specificity:
// the winner depends on the order of the stylesheets, which must be the same on both sides.
for (const path of ['/', '/search?q=basalte']) {
  test(`la mise en page ne bouge pas à l’hydratation : ${path}`, async ({ browser, baseURL }) => {
    const viewport = { width: 390, height: 844 }

    const serverContext = await browser.newContext({ baseURL, viewport, javaScriptEnabled: false })
    const serverPage = await serverContext.newPage()
    const response = await serverPage.goto(path)
    const html = await response!.text()
    const beforeHydration = await measureLayout(serverPage)
    await serverContext.close()

    const clientContext = await browser.newContext({ baseURL, viewport })
    const clientPage = await clientContext.newPage()
    // The same render for both measures: other specs add works and list entries meanwhile, so
    // asking for the page again could change it without any hydration at fault.
    await clientPage.route(
      (url) => url.pathname + url.search === path,
      (route) => route.fulfill({ body: html, contentType: 'text/html; charset=utf-8' }),
    )
    await clientPage.goto(path)
    await waitForHydration(clientPage)
    const afterHydration = await measureLayout(clientPage)
    await clientContext.close()

    const moved = Object.keys(beforeHydration).filter(
      (key) => String(beforeHydration[key]) !== String(afterHydration[key]),
    )
    expect(moved.map((key) => [key, beforeHydration[key], afterHydration[key]])).toEqual([])
  })
}
