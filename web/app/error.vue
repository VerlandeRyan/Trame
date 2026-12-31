<script setup lang="ts">
/** Error page: a not-found message for 404, a generic one otherwise, with a way back home. */
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()
const { t } = useI18n()
const localePath = useLocalePath()

const notFound = computed(() => props.error.status === 404)
// Replaces `app.vue`, so it sets the forced theme itself.
useThemeAttribute()
useHead({
  title: t(props.error.status === 404 ? 'errorPage.notFoundTitle' : 'errorPage.title'),
})

/** Clears the error and goes to the home page. */
async function goHome() {
  await clearError({ redirect: localePath('/') })
}
</script>

<template>
  <NuxtLayout>
    <!-- 404: with the real search. -->
    <UiPanel v-if="notFound" class="not-found-panel">
      <section class="not-found" data-testid="not-found">
        <p class="not-found__code" aria-hidden="true">404</p>
        <h1 class="not-found__title">{{ t('errorPage.notFoundTitle') }}</h1>
        <p class="not-found__text">{{ t('errorPage.notFoundText') }}</p>
        <LayoutSearchBox class="not-found__search" />
        <UiButton variant="primary" @click="goHome">{{ t('errorPage.backHome') }}</UiButton>
      </section>
    </UiPanel>

    <UiStatePanel
      v-else
      tone="error"
      :heading-level="1"
      :title="t('errorPage.title')"
      :text="t('errorPage.text')"
    >
      <UiButton variant="primary" @click="goHome">{{ t('errorPage.backHome') }}</UiButton>
    </UiStatePanel>
  </NuxtLayout>
</template>

<style scoped lang="scss">
// `.panel` is added to win over its padding. Same corners as the state panel.
.not-found-panel.panel {
  padding: 32px 22px 30px;
  border-radius: var(--radius-state);

  @media (min-width: 768px) {
    padding: 44px 40px 40px;
  }
}

.not-found {
  display: grid;
  justify-items: center;
  gap: 10px;
  text-align: center;
}

.not-found__code {
  font-family: var(--font-display);
  font-size: 5.5rem;
  font-weight: var(--weight-title);
  line-height: 0.85;

  @media (min-width: 768px) {
    font-size: 7rem;
  }
}

.not-found__title {
  font-size: var(--title-state);
  line-height: 1.05;
}

.not-found__text {
  max-width: 380px;
  color: var(--ink-2);
}

.not-found__search {
  width: 100%;
  max-width: 460px;
  margin: var(--space-2) 0 6px;
  text-align: left;
}
</style>
