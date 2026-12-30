<script setup lang="ts">
/**
 * Sticky bar with the logo, on screens without the side menu (at every width with `allWidths`, for
 * the sign-up pages).
 */
defineProps<{ allWidths?: boolean }>()
</script>

<template>
  <header class="layout-top-bar" :class="{ 'layout-top-bar--all-widths': allWidths }">
    <LayoutLogo />
  </header>
</template>

<style scoped lang="scss">
.layout-top-bar {
  position: sticky;
  top: 0;
  z-index: 30;
  display: flex;
  align-items: center;
  height: 56px;
  padding: 0 var(--gutter);
  background: var(--bg);

  @media (min-width: 1024px) {
    &:not(.layout-top-bar--all-widths) {
      display: none;
    }
  }
}
</style>
