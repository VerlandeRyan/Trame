<!-- Placeholder of a `WorkCard` while its list loads: same footprint. -->
<template>
  <div class="card-skeleton" aria-hidden="true">
    <UiSkeleton shape="cover" class="card-skeleton__cover" />
    <UiSkeleton class="card-skeleton__title" />
    <UiSkeleton class="card-skeleton__line" />
    <UiSkeleton class="card-skeleton__line" />
  </div>
</template>

<style scoped lang="scss">
.card-skeleton__cover {
  width: 100%;
}

// Title on one line, then the format and the author.
.card-skeleton__title {
  width: 85%;
  height: 0.9rem;
  margin-top: var(--space-3);
}

.card-skeleton__line {
  width: 55%;
  height: 0.75rem;
  margin-top: 6px;
}
</style>
