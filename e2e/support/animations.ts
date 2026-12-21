/** Helper that waits for the page's finite animations and transitions to end. */
import type { Page } from '@playwright/test'

/**
 * Waits until every finite animation and transition is finished. An axe scan taken while a menu
 * is still fading in reads blended colours and reports a false `color-contrast` violation.
 */
export async function waitForAnimations(page: Page): Promise<void> {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((animation) => animation.effect?.getComputedTiming().iterations !== Infinity)
        .map((animation) => animation.finished.catch(() => undefined)),
    ),
  )
}
