<script setup lang="ts">
/**
 * Placeholder of a reading-list row while the list loads: same grid as `ListRow` (cover, title,
 * status, two counters, rating, edit button). Read-only: no edit button.
 */
withDefaults(defineProps<{ isReadOnly?: boolean }>(), { isReadOnly: false })
</script>

<template>
  <div class="row-skeleton" aria-hidden="true">
    <div class="row-skeleton__work">
      <UiSkeleton shape="cover" size="sm" class="row-skeleton__cover" />
      <div class="row-skeleton__title">
        <UiSkeleton class="row-skeleton__name" />
        <UiSkeleton class="row-skeleton__kind" />
      </div>
    </div>
    <UiSkeleton shape="button" class="row-skeleton__status" />
    <UiSkeleton class="row-skeleton__counter" />
    <UiSkeleton class="row-skeleton__counter" />
    <UiSkeleton class="row-skeleton__rating" />
    <UiSkeleton v-if="!isReadOnly" shape="button" class="row-skeleton__edit" />
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

// Same grid and cells as `ListRow`.
.row-skeleton {
  @include list-row-grid;
}

.row-skeleton__work {
  @include list-row-work;
}

.row-skeleton__cover {
  @include list-row-cover;
}

.row-skeleton__title {
  @include list-row-title;

  @media (min-width: 1024px) {
    flex: 1;
  }
}

.row-skeleton__name {
  width: 55%;
  height: 16px;
  margin-bottom: 6px;
}

.row-skeleton__kind {
  width: 32%;
  height: 12px;
}

.row-skeleton__status {
  grid-row: 2;
  grid-column: 2 / -1;
  width: 110px;
  height: 38px;

  @media (min-width: 1024px) {
    grid-row: auto;
    grid-column: auto;
  }
}

.row-skeleton__counter {
  grid-row: 3;
  width: 96px;
  height: 28px;

  @media (min-width: 1024px) {
    grid-row: auto;
    justify-self: center;
  }
}

.row-skeleton__rating {
  display: none;
  width: 40px;
  height: 16px;

  @media (min-width: 1024px) {
    display: block;
  }
}

.row-skeleton__edit {
  grid-row: 1;
  grid-column: 3;
  justify-self: end;
  align-self: start;
  width: var(--touch);
  height: var(--touch);

  @media (min-width: 1024px) {
    grid-row: auto;
    grid-column: auto;
    align-self: center;
    justify-self: stretch;
    width: auto;
    height: 36px;
  }
}
</style>
