<script setup lang="ts">
/**
 * Placeholder of the home blocks while they reload: the featured work and two shelves, each drawn
 * only if the previous load had works for it, with one cover per work. A narrow window shows fewer
 * of them, as the real shelf does (the extra ones wrap onto zero-height rows).
 */
const props = defineProps<{ featuredCount: number; recentCount: number; topRatedCount: number }>()

/** Works of each shelf shown before the reload, empty shelves left out. */
const shelves = computed(() =>
  [props.recentCount, props.topRatedCount].filter((count) => count > 0),
)
</script>

<template>
  <div class="home-skeleton" aria-hidden="true" data-testid="home-skeleton">
    <section v-if="featuredCount > 0" class="featured-skeleton">
      <div class="featured-skeleton__header">
        <UiSkeleton class="featured-skeleton__heading" />
      </div>
      <UiRule />
      <UiPanel class="featured-skeleton__slide">
        <UiSkeleton shape="cover" size="xl" wide-size="hero" />
        <div class="featured-skeleton__body">
          <div class="featured-skeleton__head">
            <UiSkeleton class="featured-skeleton__badge" />
            <UiSkeleton class="featured-skeleton__title" />
            <UiSkeleton class="featured-skeleton__meta" />
          </div>
          <div class="featured-skeleton__synopsis">
            <UiSkeleton v-for="line in 3" :key="line" class="featured-skeleton__line" />
          </div>
          <UiSkeleton class="featured-skeleton__readers" />
          <UiSkeleton shape="button" class="featured-skeleton__open" />
        </div>
      </UiPanel>
      <UiSkeleton class="featured-skeleton__dots" />
    </section>

    <section v-for="(count, shelf) in shelves" :key="shelf" class="shelf-skeleton">
      <UiSkeleton class="shelf-skeleton__heading" />
      <UiRule />
      <ul class="shelf-skeleton__list">
        <li v-for="work in count" :key="work" class="shelf-skeleton__item">
          <UiSkeleton shape="cover" class="shelf-skeleton__cover" />
          <UiSkeleton class="shelf-skeleton__work" />
          <UiSkeleton class="shelf-skeleton__work" />
          <UiSkeleton class="shelf-skeleton__author" />
        </li>
      </ul>
    </section>
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

// Same gap as `.home__body`, which holds the real blocks.
.home-skeleton {
  display: grid;
  gap: 26px;
}

.featured-skeleton__heading,
.shelf-skeleton__heading {
  width: 9rem;
  height: 1.0625rem;
}

// Same panel as `.featured__slide`: the cover next to the text on desktop, on top on mobile.
.featured-skeleton__slide {
  display: grid;
  grid-template-columns: auto 1fr;
  gap: var(--space-4) var(--space-3);
  align-items: start;
  padding: 14px;

  @media (min-width: 768px) {
    display: flex;
    align-items: center;
    gap: var(--space-4);
  }
}

// Same height as the real header, which holds the 30 px arrows.
.featured-skeleton__header {
  display: flex;
  align-items: center;
  min-height: 30px;
}

// Mobile: the head sits beside the cover, the rest takes the full width below (as in the real
// slide). Desktop, as `.featured__body`: header on top, button at the bottom of the cover's height.
.featured-skeleton__body {
  display: contents;

  @media (min-width: 768px) {
    display: flex;
    flex: 1;
    flex-direction: column;
    align-self: stretch;
    min-width: 0;
  }

  > :not(.featured-skeleton__head) {
    @media (max-width: 767px) {
      grid-column: 1 / -1;
    }
  }
}

.featured-skeleton__head {
  min-width: 0;
  align-self: start;
}

.featured-skeleton__readers {
  width: 15rem;
  max-width: 100%;
  height: 0.8125rem;
  // The bar sits in the middle of the real line (line height 1.5).
  margin: calc(var(--space-2) + 0.8125rem * 0.25) 0 calc(0.8125rem * 0.25);
}

// The 14 px dots, in the middle of their 28 px buttons (44 px with a finger), as `.featured__dots`.
.featured-skeleton__dots {
  width: 6rem;
  height: 14px;
  margin: 10px auto 7px;

  @media (pointer: coarse) {
    margin: 10px auto 15px;
  }
}

// Head: the sizes and margins of `.featured__badge`, `.featured__work` and `.featured__meta`.
.featured-skeleton__badge {
  width: 6rem;
  height: 1.25rem;
  margin-bottom: var(--space-2);
}

// Fixed widths: the head shrinks to its content, which has none here.
.featured-skeleton__title {
  width: 11rem;
  max-width: 100%;
  height: 1.3rem;

  @media (min-width: 768px) {
    height: 1.6rem;
  }
}

.featured-skeleton__meta {
  width: 6rem;
  height: 0.75rem;
  margin: 4px 0 var(--space-2);
}

// The three lines reserved by `.featured__synopsis`, with its gap above on desktop.
.featured-skeleton__synopsis {
  display: grid;
  align-content: space-evenly;
  min-height: 4.5em;
  max-width: 420px;
  font-size: 0.8125rem;

  @media (min-width: 768px) {
    margin-top: var(--space-6);
  }
}

.featured-skeleton__line {
  height: 0.8125rem;

  &:last-child {
    width: 60%;
  }
}

// As `.featured__open`: below the readers on mobile, at the bottom of the body on desktop.
.featured-skeleton__open {
  width: 8rem;
  height: var(--touch);
  margin-top: var(--space-3);

  @media (min-width: 768px) {
    margin-top: auto;
  }
}

.shelf-skeleton__list {
  @include shelf-tracks;
}

.shelf-skeleton__item {
  min-width: 0;
}

.shelf-skeleton__cover {
  width: 100%;
}

.shelf-skeleton__work {
  width: 85%;
  height: 0.8125rem;
  margin-top: 8px;
}

.shelf-skeleton__author {
  width: 55%;
  height: 0.6875rem;
  margin-top: 4px;
}

// The real title often takes two lines, and a rated work adds a pill.
.shelf-skeleton__work + .shelf-skeleton__work {
  width: 60%;
  margin-top: 4px;
}
</style>
