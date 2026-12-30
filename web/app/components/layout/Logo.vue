<script setup lang="ts">
/** Brand logo: the ticked "t" mark beside the name, leading to the home page. */
const { t } = useI18n()
const localePath = useLocalePath()
</script>

<template>
  <NuxtLink :to="localePath('/')" class="layout-logo">
    <span class="layout-logo__mark" aria-hidden="true" />
    <span class="layout-logo__name">{{ t('app.name') }}</span>
  </NuxtLink>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

.layout-logo {
  @include touch-target;

  display: inline-flex;
  align-items: center;
  gap: 0.32em;
  color: var(--ink);
  font-family: var(--font-display);
  font-size: var(--logo-size, 1.75rem);
  font-weight: var(--weight-title);
  letter-spacing: 0.01em;
  line-height: 1;
  text-decoration: none;
}

.layout-logo__mark {
  flex: none;
  width: 1.2857em;
  height: 1.2857em;
  background: var(--logo-mark) center / contain no-repeat;
}

// The brand is written in lower case; the accessible name keeps its capital.
.layout-logo__name {
  text-transform: lowercase;
}
</style>
