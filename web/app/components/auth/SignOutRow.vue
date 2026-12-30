<script setup lang="ts">
/** "Sign out" line of a settings list, with its confirmation. */
const { t } = useI18n()
const localePath = useLocalePath()
const { signOut } = useAuth()
const { announce } = useAuthAnnouncements()

const isConfirming = ref(false)

/**
 * Signs out, then goes back home: the page is reserved to members. The result is announced in a
 * toast, a success if signed out, an error if the failure keeps the user signed in.
 */
async function confirmSignOut() {
  try {
    await signOut()
  } catch {
    announce({ key: 'auth.signOutFailed', tone: 'error' })
    return
  }
  await navigateTo(localePath('/'))
  // After the redirect: a notice closes at the next page change.
  announce({ key: 'auth.signedOut', tone: 'success' })
}
</script>

<template>
  <SettingsRow
    :label="t('auth.signOut')"
    danger
    data-testid="sign-out"
    @click="isConfirming = true"
  />
  <UiConfirm
    v-model="isConfirming"
    :title="t('auth.signOutConfirm.title')"
    :text="t('auth.signOutConfirm.text')"
    :confirm-label="t('auth.signOutConfirm.confirm')"
    :cancel-label="t('auth.signOutConfirm.keep')"
    :close-label="t('action.close')"
    @confirm="confirmSignOut"
  />
</template>
