<!-- Grey pill that marks a draft: a record not yet published, work still to do. -->
<template>
  <span class="draft-badge"><slot /></span>
</template>

<style scoped lang="scss">
.draft-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 7px;
  background: var(--sunk);
  color: var(--ink-2);
  font-size: 0.75rem;
  font-weight: 700;
}
</style>
