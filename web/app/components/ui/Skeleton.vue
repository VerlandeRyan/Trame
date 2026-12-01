<script setup lang="ts">
import { COVER_SIZES, type CoverSize } from '~/utils/cover'

/**
 * Loading placeholder: a bar of text, a cover or a button, sized by the caller (`size` gives a
 * cover one of the standard widths, `wideSize` another one from 768 px). Hidden from assistive
 * technology: the area that holds skeletons carries `aria-busy`.
 */
const props = withDefaults(
  defineProps<{ shape?: 'bar' | 'cover' | 'button'; size?: CoverSize; wideSize?: CoverSize }>(),
  {
    shape: 'bar',
    size: undefined,
    wideSize: undefined,
  },
)

/** Widths of a sized cover, as custom properties read by the base rule below. */
const sizeStyle = computed(() => {
  if (props.size === undefined) return undefined
  const style: Record<string, string> = { '--skeleton-width': `${COVER_SIZES[props.size]}px` }
  if (props.wideSize !== undefined) {
    style['--skeleton-wide-width'] = `${COVER_SIZES[props.wideSize]}px`
  }
  return style
})
</script>

<template>
  <span class="skeleton" :class="`skeleton--${shape}`" :style="sizeStyle" aria-hidden="true" />
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

// Zero specificity: a screen hides, shows or sizes a placeholder with its own rule.
:where(.skeleton) {
  display: block;
  width: var(--skeleton-width, auto);

  @media (min-width: 768px) {
    width: var(--skeleton-wide-width, var(--skeleton-width, auto));
  }
}

.skeleton {
  position: relative;
  overflow: hidden;
  border-radius: var(--radius);
  background: var(--color-cover-empty);

  // Same frame as a cover and a button, so the page keeps its shape when content arrives.
  &--cover {
    flex: none;
    background: var(--color-cover-blank);

    @include cover-frame;
  }

  &--button {
    border: var(--border);
    border-radius: var(--radius);
    background: var(--color-field-soft);
  }
}

@media (prefers-reduced-motion: no-preference) {
  .skeleton::after {
    content: '';
    position: absolute;
    inset: 0;
    transform: translateX(-100%);
    background: linear-gradient(
      90deg,
      transparent,
      color-mix(in srgb, var(--color-surface) 65%, transparent),
      transparent
    );
    animation: skeleton-shine 1.4s ease-in-out infinite;
  }

  @keyframes skeleton-shine {
    to {
      transform: translateX(100%);
    }
  }
}
</style>
