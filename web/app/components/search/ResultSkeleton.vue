<!-- Placeholder of a search result while the page loads: same footprint as `SearchResultItem`. -->
<template>
  <div class="result-skeleton" aria-hidden="true">
    <UiSkeleton shape="cover" size="sm" />
    <div class="result-skeleton__body">
      <UiSkeleton class="result-skeleton__title" />
      <div class="result-skeleton__tags">
        <UiSkeleton class="result-skeleton__tag" />
        <UiSkeleton class="result-skeleton__tag" />
      </div>
      <UiSkeleton class="result-skeleton__meta" />
    </div>
    <UiSkeleton shape="button" class="result-skeleton__action" />
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

// Same box and button footprint as `SearchResultItem`.
.result-skeleton {
  @include result-box;
}

.result-skeleton__body {
  flex: 1;
  min-width: 0;
}

.result-skeleton__title {
  width: 62%;
  height: 18px;
  margin-bottom: 10px;
}

.result-skeleton__tags {
  display: flex;
  gap: 5px;
  margin-bottom: 7px;
}

.result-skeleton__tag {
  width: 58px;
  height: 24px;
}

.result-skeleton__meta {
  width: 40%;
  height: 14px;
}

.result-skeleton__action {
  flex: none;

  @include result-action-size;
}
</style>
