<script setup lang="ts">
/**
 * Work cover. With an image: the image alone, edge to edge. Without: a screentone and a picture
 * icon, never over an image. Standard widths (see `COVER_SIZES`); without `size`, the cover fills
 * its parent. `wideSize` replaces `size` from 768 px.
 */
import type { CoverSize } from '~/utils/cover'

const props = withDefaults(
  defineProps<{ url?: string; size?: CoverSize; wideSize?: CoverSize }>(),
  {
    url: undefined,
    size: undefined,
    wideSize: undefined,
  },
)

const isCompact = computed(() => ['xs', 'sm', 'md'].includes(props.size ?? ''))
</script>

<template>
  <div
    class="cover"
    :class="[
      size && `cover--${size}`,
      wideSize && `cover--wide-${wideSize}`,
      isCompact && 'cover--compact',
      url ? 'cover--image' : 'cover--empty',
    ]"
  >
    <img v-if="url" :src="url" alt="" loading="lazy" />
    <span v-else class="cover__pad"><Icon name="tabler:photo" aria-hidden="true" /></span>
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

// Keep these widths identical to `COVER_SIZES` (utils/cover.ts): a test compares them.
$sizes: (
  'xs': 40px,
  'sm': 64px,
  'md': 72px,
  'lg': 96px,
  'xl': 112px,
  'hero': 210px,
);

.cover {
  position: relative;
  display: grid;
  place-items: center;
  width: var(--cover-width, auto);
  overflow: hidden;
  background: var(--color-surface);

  @include cover-frame;
}

@each $name, $width in $sizes {
  .cover--#{$name} {
    --cover-width: #{$width};
    flex: none;
  }

  .cover--wide-#{$name} {
    @media (min-width: 768px) {
      --cover-width: #{$width};
      flex: none;
    }
  }
}

.cover--image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top center;
}

.cover--empty {
  background-color: var(--sunk);

  &::before {
    @include screentone(var(--ink-3), 7px, 150deg, 75%, $fade-start: 10%, $dot: 1.1px);

    opacity: 0.45;
  }
}

// What the frame holds grows inside it when the parent sets `--cover-zoom` (home shelves).
.cover--image img,
.cover--empty::before,
.cover__pad {
  scale: var(--cover-zoom, 1);

  @media (prefers-reduced-motion: no-preference) {
    transition: scale 0.25s;
  }
}

.cover__pad {
  position: relative;
  display: grid;
  place-items: center;
  width: var(--touch);
  height: var(--touch);
  border: var(--border);
  border-radius: 6px;
  background: var(--color-surface);
  color: var(--ink-3);
  font-size: 22px;
}

.cover--compact .cover__pad {
  width: 26px;
  height: 26px;
  border-radius: var(--radius);
  font-size: 15px;
}
</style>
