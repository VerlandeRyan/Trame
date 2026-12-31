<script setup lang="ts">
/**
 * Head of a home section: its title, an optional link and, from the side-menu width, the two arrows
 * that go through its content.
 */
import type { SectionArrows, SectionLink } from '~/utils/home'

defineProps<{
  title: string
  /** Id of the title, for the section's `aria-labelledby`. */
  headingId: string
  link?: SectionLink
  /** Names of the two arrows; without them there is no arrow. */
  arrows?: SectionArrows
  /** Not yet known whether there are arrows: their place is kept, so nothing moves. */
  areArrowsPending?: boolean
}>()
defineEmits<{ previous: []; next: [] }>()
</script>

<template>
  <div class="section-head">
    <h2 :id="headingId" class="section-head__title">{{ title }}</h2>
    <NuxtLink
      v-if="link"
      :to="link.to"
      class="section-head__link"
      :aria-label="link.name"
      :data-testid="link.testId"
    >
      {{ link.label }}
    </NuxtLink>
    <div v-if="arrows" class="section-head__arrows">
      <button
        type="button"
        class="section-head__arrow"
        :aria-label="arrows.previous"
        :data-testid="arrows.testId && `${arrows.testId}-prev`"
        :aria-disabled="arrows.isAtStart || undefined"
        @click="$emit('previous')"
      >
        <Icon name="tabler:chevron-left" size="18" aria-hidden="true" />
      </button>
      <button
        type="button"
        class="section-head__arrow"
        :aria-label="arrows.next"
        :data-testid="arrows.testId && `${arrows.testId}-next`"
        :aria-disabled="arrows.isAtEnd || undefined"
        @click="$emit('next')"
      >
        <Icon name="tabler:chevron-right" size="18" aria-hidden="true" />
      </button>
    </div>
    <div
      v-else-if="areArrowsPending"
      class="section-head__arrows section-head__arrows--pending"
      aria-hidden="true"
    >
      <span class="section-head__arrow" />
      <span class="section-head__arrow" />
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

.section-head {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: var(--space-3);

  // The height of the arrows, with or without them.
  @media (min-width: 1024px) {
    min-height: 40px;
  }
}

.section-head__title {
  margin-right: auto;
  font-size: var(--title-section);
  letter-spacing: 0.01em;
  line-height: 1;
}

.section-head__link {
  @include touch-target;

  color: var(--ink);
  font-weight: 650;
  text-decoration: none;
  white-space: nowrap;

  @include on-hover {
    text-decoration: underline;
  }
}

// Arrows from the side-menu width only: below it, the content is swiped.
.section-head__arrows {
  display: none;
  gap: 6px;

  @media (min-width: 1024px) {
    display: flex;
  }
}

.section-head__arrows--pending {
  visibility: hidden;
}

.section-head__arrow {
  @include finger-reach(2px);

  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: 0;
  border-radius: var(--radius-control);
  background: var(--surface);
  box-shadow: var(--outline);
  color: var(--ink);
  cursor: pointer;

  @include hover-background(var(--sunk));

  // `aria-disabled`, not `disabled`: the arrow keeps the keyboard focus when a row reaches its end.
  &[aria-disabled='true'] {
    opacity: 0.5;
    cursor: not-allowed;
  }
}
</style>
