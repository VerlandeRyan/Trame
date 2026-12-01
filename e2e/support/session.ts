/** Helpers that create test accounts and open their sessions in a browser context. */
import { expect, type BrowserContext } from '@playwright/test'

/** A valid (3 to 30 characters) and unique handle: the demo database is reloaded on every run. */
export function uniqueHandle(length = 12): string {
  const suffix = crypto.randomUUID().replaceAll('-', '')
  return `l${suffix}`.slice(0, length)
}

/** Fake sign-in codes of the demo accounts (from the demo data set), identified by `sub` and email. */
const DEMO_ACCOUNT_CODES = {
  admin: 'e2e:demo-sub-admin:admin@exemple.test',
  lectrice: 'e2e:demo-sub-lectrice:lectrice@exemple.test',
} as const

/**
 * Opens the session of a demo account in this context through the API's real callback (only
 * Google is replaced). `lectrice` already has three entries: a test that only reads a list uses
 * it, so it adds nothing to "À la une".
 */
export async function signInAsDemo(
  context: BrowserContext,
  account: keyof typeof DEMO_ACCOUNT_CODES,
): Promise<void> {
  const start = await context.request.get('/api/v1/auth/google?returnTo=%2F', { maxRedirects: 0 })
  const state = new URL(start.headers().location ?? '').searchParams.get('state') as string
  const code = encodeURIComponent(DEMO_ACCOUNT_CODES[account])
  const callback = await context.request.get(
    `/api/v1/auth/google/callback?code=${code}&state=${state}`,
    { maxRedirects: 0 },
  )
  expect(callback.status()).toBe(302)
}

/**
 * Creates an account and opens its session in this context, without going through the handle
 * screen. Only Google is replaced, everything else is real.
 */
export async function signUp(context: BrowserContext, handle = uniqueHandle()): Promise<string> {
  const start = await context.request.get('/api/v1/auth/google?returnTo=%2F', { maxRedirects: 0 })
  const state = new URL(start.headers().location ?? '').searchParams.get('state') as string
  const code = encodeURIComponent(`e2e:${handle}:${handle}@example.test`)
  await context.request.get(`/api/v1/auth/google/callback?code=${code}&state=${state}`, {
    maxRedirects: 0,
  })
  const created = await context.request.post('/api/v1/auth/handle', { data: { handle } })
  expect(created.status()).toBe(201)
  return handle
}
