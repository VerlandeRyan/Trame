<script setup lang="ts">
/** Sign-up shell: the logo alone, without navigation or account. */
const { t } = useI18n()
useHtmlLanguage()
</script>

<template>
  <div class="signup-layout">
    <a class="signup-layout__skip-link" href="#contenu">{{ t('nav.skipToContent') }}</a>
    <LayoutTopBar all-widths />
    <main id="contenu" class="signup-layout__main" tabindex="-1">
      <slot />
    </main>
  </div>
</template>

<style scoped lang="scss">
.signup-layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100dvh;
}

.signup-layout__skip-link {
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

.signup-layout__main {
  flex: 1;
  padding: var(--space-6) var(--gutter);

  @media (min-width: 768px) {
    padding-block: var(--space-8);
  }

  // Like the default layout: `<main>` is not a control, its outline adds nothing.
  &:focus-visible {
    outline: none;
  }
}
</style>
