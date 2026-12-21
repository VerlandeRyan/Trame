<!-- Small pill that labels a short piece of text. -->
<template>
  <span class="chip"><slot /></span>
</template>

<style scoped lang="scss">
// Tag (type, format, genre): surface with a 1 px rule, no colour.
.chip {
  display: inline-flex;
  align-items: center;
  height: 28px;
  padding: 0 10px;
  border-radius: var(--radius-tag);
  background: var(--surface);
  box-shadow: var(--outline);
  font-size: 0.82rem;
  font-weight: 600;
}
</style>
