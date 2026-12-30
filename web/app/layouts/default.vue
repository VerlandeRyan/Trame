<script setup lang="ts">
/**
 * Default layout: side menu on wide screens, logo bar and tab bar on the others, around the page
 * content. A page hides the logo bar with `topBar: false` and takes the full width with
 * `fullWidth: true`.
 */
const { t } = useI18n()
const route = useRoute()
const error = useError()

// The error page keeps the address that failed: that page's shell choices do not apply to it.
const hasTopBar = computed(() => Boolean(error.value) || route.meta.topBar !== false)
const isFullWidth = computed(() => !error.value && route.meta.fullWidth === true)

useHtmlLanguage()
useConnectionAnnouncements()
useSignInReturnAnnouncement()
</script>

<template>
  <div class="layout">
    <a class="layout__skip-link" href="#contenu">{{ t('nav.skipToContent') }}</a>
    <LayoutSideMenu />
    <div class="layout__page">
      <LayoutTopBar v-if="hasTopBar" />
      <AuthSignInModal />
      <main
        id="contenu"
        class="layout__main"
        :class="{ 'layout__main--under-bar': hasTopBar }"
        tabindex="-1"
      >
        <div class="layout__content" :class="{ 'layout__content--full': isFullWidth }">
          <slot />
        </div>
      </main>
    </div>
    <LayoutTabBar />
    <!-- After the page: the toasts sit at the bottom of the screen, and so in the tab order. -->
    <UiToasts />
  </div>
</template>

<style scoped lang="scss">
// The content stretches: `<main>`'s focus outline surrounds the whole page.
.layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;

  @media (min-width: 1024px) {
    display: grid;
    grid-template-columns: 252px minmax(0, 1fr);
    align-items: start;
  }
}

.layout__page {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;

  @media (min-width: 1024px) {
    min-height: 100vh;
    min-height: 100dvh;
  }
}

// The padding values are variables: the home page cancels them for its bands.
.layout__main {
  --main-pad-top: 22px;
  --main-pad-x: var(--gutter);
  --main-pad-bottom: var(--space-6);

  flex: 1;
  // Room for the floating tab bar, which the home page keeps.
  padding: var(--main-pad-top) var(--main-pad-x) calc(var(--main-pad-bottom) + var(--tab-bar-space));

  @media (min-width: 1024px) {
    --main-pad-top: 28px;
    --main-pad-bottom: 48px;
  }

  // `<main>` is not a control: an empty click or the skip link focuses it, but its
  // outline (a line on the page edge) adds nothing.
  &:focus-visible {
    outline: none;
  }
}

.layout__main--under-bar {
  @media (max-width: 1023px) {
    --main-pad-top: 6px;
  }
}

.layout__content {
  max-width: var(--content-max);
  margin: 0 auto;
}

.layout__content--full {
  max-width: none;
}

// Skip link: visible only on keyboard focus, above the sticky top bar.
.layout__skip-link {
  position: absolute;
  top: -100px;
  left: var(--space-2);
  z-index: 40;
  padding: var(--space-2) var(--space-3);
  border: var(--border);
  background: var(--color-surface);
  font-weight: 700;

  &:focus {
    top: var(--space-2);
  }
}
</style>
