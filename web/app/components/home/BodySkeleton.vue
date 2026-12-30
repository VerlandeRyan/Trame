<script setup lang="ts">
/**
 * Placeholder of the home blocks while they reload: the featured work and the rows, each drawn
 * only if the previous load had works for it, with one cover per work.
 */
const props = defineProps<{
  featuredCount: number
  popularCount: number
  recentCount: number
  topRatedCount: number
}>()

/** Works of each row shown before the reload, empty rows left out. */
const rows = computed(() =>
  [props.popularCount, props.recentCount, props.topRatedCount].filter((count) => count > 0),
)
</script>

<template>
  <div class="home-skeleton" aria-hidden="true" data-testid="home-skeleton">
    <section v-if="featuredCount > 0" class="featured-skeleton">
      <div class="home-skeleton__head">
        <UiSkeleton class="home-skeleton__heading" />
      </div>
      <UiPanel class="featured-skeleton__slide">
        <UiSkeleton shape="cover" class="featured-skeleton__cover" />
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

    <section v-for="(count, row) in rows" :key="row" class="row-skeleton">
      <div class="home-skeleton__head">
        <UiSkeleton class="home-skeleton__heading" />
      </div>
      <ul class="row-skeleton__list">
        <li v-for="work in count" :key="work" class="row-skeleton__item">
          <UiSkeleton shape="cover" class="row-skeleton__cover" />
          <UiSkeleton class="row-skeleton__title" />
          <UiSkeleton class="row-skeleton__line" />
          <UiSkeleton class="row-skeleton__line" />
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
  grid-template-columns: minmax(0, 1fr);
  gap: 30px;

  @media (min-width: 1024px) {
    gap: 44px;
  }
}

// As `HomeSectionHead`: the title alone below 1024 px, the height of its arrows from there.
.home-skeleton__head {
  display: flex;
  align-items: center;
  min-height: var(--title-section);
  margin-bottom: var(--space-3);

  @media (min-width: 1024px) {
    min-height: 40px;
  }
}

.home-skeleton__heading {
  width: 9rem;
  height: 1.0625rem;
}

// Same panel as `.featured__slide`.
.featured-skeleton__slide {
  display: grid;
  grid-template-columns: 108px minmax(0, 1fr);
  gap: 14px var(--space-4);
  padding: 14px;

  @media (min-width: 1024px) {
    grid-template-columns: 180px minmax(0, 1fr);
    gap: var(--space-6);
    padding: 18px;
  }
}

.featured-skeleton__cover {
  align-self: start;
  width: 100%;
}

// As `.featured__body`: the head beside the cover, the rest below it on mobile.
.featured-skeleton__body {
  display: contents;

  @media (min-width: 1024px) {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-3);
    min-width: 0;
  }

  > :not(.featured-skeleton__head) {
    @media (max-width: 1023px) {
      grid-column: 1 / -1;
    }
  }
}

.featured-skeleton__head {
  min-width: 0;
}

// Head: the sizes and margins of `.featured__badge`, `.featured__work` and `.featured__meta`.
.featured-skeleton__badge {
  width: 6rem;
  height: 1.25rem;
}

.featured-skeleton__title {
  width: 11rem;
  max-width: 100%;
  height: 1.5rem;
  margin-top: var(--space-2);
}

.featured-skeleton__meta {
  width: 6rem;
  height: 0.84rem;
  margin-top: var(--space-1);
}

// The three lines of `.featured__synopsis`.
.featured-skeleton__synopsis {
  display: grid;
  align-content: space-evenly;
  width: 100%;
  min-height: 4.5em;
  max-width: 70ch;
}

.featured-skeleton__line {
  height: 0.8125rem;

  &:last-child {
    width: 60%;
  }
}

.featured-skeleton__readers {
  width: 15rem;
  max-width: 100%;
  height: 0.84rem;
}

.featured-skeleton__open {
  width: 8rem;
  height: var(--touch);

  @media (min-width: 1024px) {
    margin-top: auto;
  }
}

// The dots, in the middle of their 28 px buttons (44 px with a finger), as `.featured__dots`.
.featured-skeleton__dots {
  width: 6rem;
  height: 14px;
  margin: 10px auto 3px;
}

// Same columns as `HomeRow`; the covers past the edge are cut, as they scroll out of sight there.
.row-skeleton__list {
  @include home-row-tracks;

  margin-right: calc(-1 * var(--gutter));
  padding: 4px 0 var(--space-2);
  overflow: hidden;

  @media (min-width: 1024px) {
    margin-right: 0;
  }
}

.row-skeleton__item {
  min-width: 0;
}

.row-skeleton__cover {
  width: 100%;
}

// Title on one line, then the format and the author.
.row-skeleton__title {
  width: 85%;
  height: 0.9rem;
  margin-top: 12px;
}

.row-skeleton__line {
  width: 55%;
  height: 0.75rem;
  margin-top: 6px;
}
</style>
