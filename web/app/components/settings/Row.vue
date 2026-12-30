<script setup lang="ts">
/**
 * One line of a settings list: a link with `to`, a button otherwise. `disabled` shows an entry whose
 * page does not exist yet.
 */
const props = defineProps<{
  label: string
  icon?: string
  value?: string
  to?: string
  disabled?: boolean
  danger?: boolean
}>()
defineEmits<{ click: [] }>()

const NuxtLink = resolveComponent('NuxtLink')
const tag = computed(() => (props.to ? NuxtLink : 'button'))
</script>

<template>
  <component
    :is="tag"
    class="settings-row"
    :class="{ 'settings-row--danger': danger }"
    :to="to"
    :type="to ? undefined : 'button'"
    :disabled="disabled || undefined"
    @click="$emit('click')"
  >
    <Icon v-if="icon" :name="icon" size="20" aria-hidden="true" class="settings-row__icon" />
    <span class="settings-row__label">{{ label }}</span>
    <span v-if="value" class="settings-row__value">{{ value }}</span>
    <Icon
      v-if="!danger"
      name="tabler:chevron-right"
      size="18"
      aria-hidden="true"
      class="settings-row__chevron"
    />
  </component>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

.settings-row {
  @include hover-background(var(--sunk));

  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: 56px;
  padding: 10px 16px;
  border: 0;
  background: transparent;
  color: var(--ink);
  font-weight: 600;
  text-align: left;
  text-decoration: none;
  cursor: pointer;

  // Inside the panel's rounded corners, so the panel does not clip the ring.
  &:focus-visible {
    outline-offset: -3px;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }
}

.settings-row--danger {
  color: var(--danger);
}

.settings-row__icon,
.settings-row__chevron {
  color: var(--ink-3);
}

.settings-row__label {
  flex: 1;
}

.settings-row__value {
  color: var(--ink-3);
  font-weight: 500;
}
</style>
