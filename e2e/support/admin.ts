/** Helper that signs the demo administrator into a browser context. */
import type { BrowserContext } from '@playwright/test'
import { signInAsDemo } from './session.js'

/**
 * Opens the demo administrator's session in this context through the API's real callback
 * (only Google is replaced).
 */
export async function signInAsAdmin(context: BrowserContext): Promise<void> {
  await signInAsDemo(context, 'admin')
}
