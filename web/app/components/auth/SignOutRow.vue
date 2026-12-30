<script setup lang="ts">
/** "Sign out" line of a settings list, with its confirmation. */
const { t } = useI18n()
const localePath = useLocalePath()
const { signOut } = useAuth()
const notice = useAuthNotice()

const isConfirming = ref(false)

/**
 * Signs out, then goes back home: the page is reserved to members. The result is announced in the
 * banner, green if signed out, red if the failure keeps the user signed in.
 */
async function confirmSignOut() {
  try {
    await signOut()
  } catch {
    notice.value = { key: 'auth.signOutFailed', tone: 'error' }
    return
  }
  // `keepOnce`: the notice survives the redirect.
  notice.value = { key: 'auth.signedOut', tone: 'success', keepOnce: true }
  await navigateTo(localePath('/'))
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
