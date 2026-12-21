<!-- Surface panel with a 1 px rule: generic container of content blocks. -->
<template>
  <div class="panel"><slot /></div>
</template>

<style scoped lang="scss">
// Surface panel with a 1 px rule, no shadow: generic container of content blocks.
.panel {
  padding: 18px;
  border-radius: var(--radius-panel);
  box-shadow: var(--outline);
  background: var(--surface);
}
</style>
