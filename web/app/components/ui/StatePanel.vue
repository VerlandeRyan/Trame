<script setup lang="ts">
/**
 * State panel: empty list, no result, loading error, private profile. `tone="error"` announces
 * the panel as an alert. A single size, for every screen. `headingLevel` is 1 when the panel is
 * the whole page.
 */
const props = withDefaults(
  defineProps<{
    title: string
    text?: string
    tone?: 'empty' | 'error'
    icon?: string
    headingLevel?: 1 | 2
  }>(),
  { tone: 'empty', text: undefined, icon: undefined, headingLevel: 2 },
)

const isError = computed(() => props.tone === 'error')
/** The given icon, or the default one for the tone. */
const iconName = computed(
  () => props.icon ?? (isError.value ? 'tabler:alert-triangle' : 'tabler:book-off'),
)
</script>

<template>
  <UiPanel
    class="state-panel"
    :class="{ 'state-panel--error': isError }"
    :role="isError ? 'alert' : undefined"
  >
    <div class="state-panel__body">
      <span class="state-panel__badge">
        <Icon :name="iconName" size="28" aria-hidden="true" />
      </span>
      <component :is="`h${headingLevel}`" class="state-panel__title">{{ title }}</component>
      <p v-if="text" class="state-panel__text">{{ text }}</p>
      <slot />
    </div>
  </UiPanel>
</template>

<style scoped lang="scss">
// Centred within the height the caller gives it (private profile).
.state-panel {
  display: grid;
  align-content: center;
  border-radius: var(--radius-state);
}

.state-panel__body {
  display: grid;
  justify-items: center;
  gap: 10px;
  padding: var(--space-1) 0;
  text-align: center;
}

.state-panel__badge {
  display: grid;
  place-items: center;
  width: 4rem;
  height: 4rem;
  margin-bottom: var(--space-1);
  border-radius: 50%;
  background: var(--sunk);
  color: var(--ink-3);
}

.state-panel--error .state-panel__badge {
  background: color-mix(in srgb, var(--crimson) 12%, var(--surface));
  color: var(--crimson);
}

.state-panel__title {
  font-family: var(--font-display);
  font-size: var(--title-state);
  line-height: 1.05;
}

.state-panel__text {
  max-width: 380px;
  margin: 0;
  color: var(--ink-2);
}
</style>
