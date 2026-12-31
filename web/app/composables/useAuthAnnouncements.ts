/** Announces the outcome of a sign-in or a sign-out in the toast stack. */
import { authNoticeFor, type AuthNotice } from '~/utils/auth'

/** Returns `announce`, which shows a notice that does not outlive the current page. */
export function useAuthAnnouncements() {
  const { show } = useToasts()

  /** Shows the notice until its delay runs out or the page changes. */
  function announce(notice: AuthNotice) {
    show({ tone: notice.tone, messageKey: notice.key, isPageBound: true })
  }

  return { announce }
}

/**
 * Announces the `?auth_error=` Google came back with, then drops it from the address, so that a
 * reload or a shared link does not say it again. Called once, by the default layout.
 */
export function useSignInReturnAnnouncement() {
  const { announce } = useAuthAnnouncements()
  const { te } = useI18n()
  const route = useRoute()
  const router = useRouter()

  /** Announces the reason carried by the address, if there is one. */
  async function announceReturn() {
    const notice = authNoticeFor(route.query.auth_error, te)
    if (!notice) return
    const query = { ...route.query }
    delete query.auth_error
    await router.replace({ query })
    // Announced afterwards: cleaning `/en/?auth_error=` also turns the path into `/en`, which
    // would close the notice as a page change.
    announce(notice)
  }

  // In the browser only: a toast rendered by the server would not be read out.
  onMounted(announceReturn)
  watch(() => route.query.auth_error, announceReturn)
}
