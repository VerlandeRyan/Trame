<script setup lang="ts">
/** Header button that cycles the colour theme: system, light, dark. */
import { nextTheme, type Theme } from '~/utils/theme'

const { t } = useI18n()
const { theme, cycleTheme } = useTheme()

const THEME_ICONS: Record<Theme, string> = {
  system: 'tabler:device-desktop',
  light: 'tabler:sun',
  dark: 'tabler:moon',
}

const label = computed(() =>
  t('theme.switch', {
    current: t(`theme.${theme.value}`),
    next: t(`theme.${nextTheme(theme.value)}`),
  }),
)
</script>

<template>
  <button
    type="button"
    class="theme-button"
    :aria-label="label"
    :data-theme-choice="theme"
    data-testid="theme-button"
    @click="cycleTheme"
  >
    <Icon :name="THEME_ICONS[theme]" size="18" aria-hidden="true" />
  </button>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

// Framed square beside the language button.
.theme-button {
  @include hover-background(var(--sunk));

  display: grid;
  place-items: center;
  flex: 0 0 var(--touch);
  min-height: var(--touch);
  padding: 0;
  border: var(--border);
  border-radius: var(--radius-control);
  background: var(--surface);
  color: var(--ink);
  cursor: pointer;
}
</style>
