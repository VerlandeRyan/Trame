<script setup lang="ts">
/**
 * Code of a work's original language ("EN"), before its title, when it is not the interface's;
 * nothing otherwise. The hidden " : " separates the two when read aloud.
 */
defineProps<{ language: string }>()
const { t, locale } = useI18n()
</script>

<template>
  <template v-if="language !== locale">
    <span class="language-tag" :title="t('search.originalLanguage')">
      {{ language.toUpperCase() }}
    </span>
    <span class="sr-only"> : </span>
  </template>
</template>

<style scoped lang="scss">
.language-tag {
  display: inline-flex;
  align-items: center;
  height: 18px;
  margin-right: 6px;
  padding: 0 5px;
  border-radius: 5px;
  background: var(--sunk);
  box-shadow: var(--outline);
  color: var(--ink-2);
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  vertical-align: 1px;
}
</style>
