<script setup lang="ts">
/** "Language" line of a settings list, opening a sheet with the available languages. */
const { t } = useI18n()
const { links, currentName } = useLocaleLinks()
const isNarrow = useNarrowScreen()

const isOpen = ref(false)
</script>

<template>
  <SettingsRow
    icon="tabler:world"
    :label="t('nav.language')"
    :value="currentName"
    data-testid="language-row"
    @click="isOpen = true"
  />
  <UiModal
    v-model="isOpen"
    :title="t('nav.language')"
    :close-label="t('action.close')"
    :placement="isNarrow ? 'bottom' : 'center'"
    plain
  >
    <ul class="language-sheet">
      <li v-for="link in links" :key="link.code">
        <NuxtLink
          :to="link.to"
          class="language-sheet__item"
          :class="{ 'language-sheet__item--current': link.isCurrent }"
          :hreflang="link.language"
          :lang="link.language"
          :aria-current="link.isCurrent ? 'true' : undefined"
          @click="isOpen = false"
        >
          <span>{{ link.name }}</span>
          <span class="language-sheet__code">{{ link.code.toUpperCase() }}</span>
        </NuxtLink>
      </li>
    </ul>
  </UiModal>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

.language-sheet__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 48px;
  padding: 0 12px;
  border-radius: var(--radius-control);
  color: var(--ink);
  font-weight: 600;
  text-decoration: none;

  &:not(.language-sheet__item--current) {
    @include hover-background(var(--sunk));
  }
}

.language-sheet__item--current {
  background: var(--accent-soft);
  color: var(--accent-strong);
  font-weight: 700;
}

.language-sheet__code {
  font-size: 0.75rem;
}
</style>
