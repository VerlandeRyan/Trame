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

// Flat, still block of the sunk grey: nothing moves while loading.
.skeleton {
  border-radius: 6px;
  background: var(--sunk);

  // Same frame as a cover and a button, so the page keeps its shape when content arrives.
  &--cover {
    flex: none;

    @include cover-frame;

    box-shadow: none;
  }

  &--button {
    border-radius: var(--radius-control);
    background: var(--surface);
    box-shadow: var(--outline);
  }
}
</style>
