<!-- Pill that names the state of a record once it has left the drafts: published (green) or archived (outlined). -->
<script setup lang="ts">
/** Chip of a published (green) or archived (outlined) record; the text is the slot. */
defineProps<{ state: 'published' | 'archived' }>()
</script>

<template>
  <span class="state-badge" :class="`state-badge--${state}`"><slot /></span>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

.state-badge {
  @include state-label;
}

.state-badge--published {
  @include status-pill(var(--status-reading));
}

.state-badge--archived {
  box-shadow: inset 0 0 0 1px var(--control);
  color: var(--ink-2);
}
</style>
