<!-- Placeholder of a grid cover while the list loads: fluid cover and one line of title. -->
<template>
  <div class="grid-skeleton" aria-hidden="true">
    <UiSkeleton shape="cover" class="grid-skeleton__cover" />
    <UiSkeleton class="grid-skeleton__title" />
  </div>
</template>

<style scoped lang="scss">
.grid-skeleton {
  display: grid;
  align-content: start;
  // Like `.grid-item`: the cover's shadow overflows by 6 px and the title stays below it.
  gap: var(--space-3);
  padding-right: 6px;
}

.grid-skeleton__cover {
  width: 100%;
}

.grid-skeleton__title {
  width: 80%;
  height: 12px;
}
</style>
