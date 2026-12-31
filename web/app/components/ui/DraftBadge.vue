<!-- Grey pill that marks a draft: a record not yet published, work still to do. -->
<template>
  <span class="draft-badge"><slot /></span>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

.draft-badge {
  @include state-label;

  background: var(--sunk);
  color: var(--ink-2);
}
</style>
