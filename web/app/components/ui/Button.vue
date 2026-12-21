<script setup lang="ts">
/** Button, or a link styled as a button, in several colour variants and two sizes. */
import type { RouteLocationRaw } from 'vue-router'
import type { LibraryStatus } from '~/contract/api'

withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'blue' | 'success' | 'danger' | 'danger-solid'
    size?: 'normal' | 'small'
    /** Status colour: work already in the list (the label is always present). */
    status?: LibraryStatus
    /** A link (full navigation) styled as a button. */
    href?: string
    /** An internal site link (navigation without reload) styled as a button. */
    to?: RouteLocationRaw
    /** Full width. */
    block?: boolean
  }>(),
  {
    variant: 'primary',
    size: 'normal',
    status: undefined,
    href: undefined,
    to: undefined,
    block: false,
  },
)
const NuxtLink = resolveComponent('NuxtLink')
</script>

<template>
  <component
    :is="href ? 'a' : to ? NuxtLink : 'button'"
    :type="href || to ? undefined : 'button'"
    :href="href"
    :to="to"
    class="btn"
    :class="[
      `btn--${variant}`,
      `btn--${size}`,
      status && `btn--status-${status}`,
      block && 'btn--block',
    ]"
  >
    <slot />
  </component>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

// Flat button: a 1 px rule drawn inside (its size never changes), hover by background only.
.btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-height: var(--touch);
  padding: 0 var(--space-4);
  border: 0;
  border-radius: var(--radius-control);
  color: var(--ink);
  font-weight: 650;
  text-decoration: none;
  cursor: pointer;

  // Without this, a disabled button looks active.
  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
}

// Filled anthracite: the main action. `blue` is its former name, kept for its callers.
.btn--primary,
.btn--blue {
  background: var(--accent);
  color: var(--on-accent);

  @include hover-background(filled-hover(var(--accent)));
}

.btn--secondary {
  background: var(--surface);
  box-shadow: var(--outline);

  @include hover-background(var(--sunk));
}

// Confirm (save): the 'reading' green.
.btn--success {
  background: var(--status-reading);
  color: var(--on-ink);

  @include hover-background(filled-hover(var(--status-reading), var(--ink)));
}

// Destructive action: red outline and text on the surface.
.btn--danger {
  background: var(--surface);
  box-shadow: inset 0 0 0 1.5px currentcolor;
  color: var(--danger);

  @include hover-background(var(--sunk));
}

// Destructive action confirmation: the only solid red button.
.btn--danger-solid {
  background: var(--danger);
  color: var(--on-ink);

  @include hover-background(filled-hover(var(--danger)));
}

.btn--small {
  padding: 0 14px;
  font-size: 0.8125rem;
  font-weight: 700;
}

// Statuses: a pill of the status colour.
@each $status in (reading, completed, plan_to_read, on_hold, dropped) {
  .btn--status-#{$status} {
    box-shadow: none;

    @include status-pill(var(--status-#{$status}), $hoverable: true);
  }
}

.btn--block {
  display: flex;
  width: 100%;
}
</style>
