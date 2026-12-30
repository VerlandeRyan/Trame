<script setup lang="ts">
/** "Theme" line of a settings list: follow the system, light or dark. */
import type { Theme } from '~/utils/theme'

const { t } = useI18n()
const { theme, setTheme } = useTheme()

const choice = computed({ get: () => theme.value, set: setTheme })

const options = computed(() =>
  (
    [
      ['system', 'tabler:device-desktop'],
      ['light', 'tabler:sun'],
      ['dark', 'tabler:moon'],
    ] as const
  ).map(([value, icon]) => ({
    value: value as Theme,
    icon,
    label: t(`theme.choice.${value}`),
    shortLabel: t(`theme.choice.${value}`),
  })),
)
</script>

<template>
  <div class="theme-row">
    <span class="theme-row__label" aria-hidden="true">
      <Icon name="tabler:palette" size="20" class="theme-row__icon" />
      {{ t('theme.title') }}
    </span>
    <UiSegmented v-model="choice" :label="t('theme.title')" :options="options" />
  </div>
</template>

<style scoped lang="scss">
.theme-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2) 12px;
  min-height: 56px;
  padding: 6px 16px;
}

.theme-row__label {
  display: flex;
  align-items: center;
  gap: 12px;
  font-weight: 600;
}

.theme-row__icon {
  color: var(--ink-3);
}
</style>
