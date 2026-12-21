<script setup lang="ts" generic="T extends string">
/** One segment of the control. */
export interface UiSegment<V extends string = string> {
  value: V
  /** Full name: read by screen readers and displayed on desktop. */
  label: string
  icon: string
  /** Replaces the icon and label on mobile; without it, the icon alone is enough. */
  shortLabel?: string
  testId?: string
}

/**
 * Single choice in joined buttons, built on real radio buttons: the keyboard (Tab, arrows) is the
 * browser's. `prefix` (e.g. "Count") is only displayed on desktop.
 */
defineProps<{ label: string; options: UiSegment<T>[]; prefix?: string }>()
const model = defineModel<T>({ required: true })
const name = useId()
</script>

<template>
  <div class="segmented">
    <span v-if="prefix" class="segmented__prefix" aria-hidden="true">{{ prefix }}</span>
    <fieldset class="segmented__group">
      <legend class="segmented__legend">{{ label }}</legend>
      <label v-for="option in options" :key="option.value" class="segmented__option">
        <input
          type="radio"
          class="segmented__input"
          :name="name"
          :value="option.value"
          :checked="model === option.value"
          :aria-label="option.label"
          :data-testid="option.testId"
          @change="model = option.value"
        />
        <Icon
          :name="option.icon"
          size="16"
          aria-hidden="true"
          class="segmented__icon"
          :class="{ 'segmented__icon--desktop-only': option.shortLabel }"
        />
        <span class="segmented__text segmented__text--long" aria-hidden="true">
          {{ option.label }}
        </span>
        <span
          v-if="option.shortLabel"
          class="segmented__text segmented__text--short"
          aria-hidden="true"
        >
          {{ option.shortLabel }}
        </span>
      </label>
    </fieldset>
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

.segmented {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-width: 0;
  font-size: 0.8125rem;
}

.segmented__prefix {
  display: none;
  color: var(--ink-3);

  @media (min-width: 768px) {
    display: inline;
  }
}

// A `<fieldset>` names the group for screen readers; its native styling is reset. Sunk tray, the
// current choice raised on the surface.
.segmented__group {
  display: flex;
  gap: 2px;
  min-width: 0;
  margin: 0;
  padding: 3px;
  border: 0;
  border-radius: var(--radius-control);
  background: var(--sunk);
}

.segmented__legend {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.segmented__option {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 38px;
  padding: 0 var(--space-3);
  border-radius: 9px;
  color: var(--ink-2);
  font-weight: 600;
  cursor: pointer;

  // Mouse hover: a plain colour change, no animation.
  @include on-hover {
    &:not(:has(:checked)) {
      color: var(--ink);
    }
  }

  &:has(:checked) {
    background: var(--surface);
    box-shadow: 0 1px 3px rgb(var(--shadow-ink) / 15%);
    color: var(--ink);
  }

  &:has(:focus-visible) {
    outline: 3px solid var(--focus);
    outline-offset: 1px;
  }
}

// The radio button covers the whole option, invisibly: clicks and taps reach it. It also covers the
// tray's 3 px above and below, so a 38 px option is a 44 px target.
.segmented__input {
  position: absolute;
  inset: -3px 0;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}

// Mobile: the short label instead of the icon, or the icon alone if there is none.
// Desktop: the icon and the full label.
.segmented__icon--desktop-only {
  display: none;

  @media (min-width: 768px) {
    display: inline-block;
  }
}

.segmented__text--short {
  @media (min-width: 768px) {
    display: none;
  }
}

.segmented__text--long {
  @media (max-width: 767px) {
    display: none;
  }
}
</style>
