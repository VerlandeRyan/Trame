<script setup lang="ts">
import type { AdminKind } from '~/utils/admin'
import { adminColumnNames, adminGridColumns } from '~/utils/admin-rows'
import { SKELETON_ROWS } from '~/utils/skeleton'

/**
 * Placeholder of the catalogue table while a list loads: the real column headings and five
 * rows of the same footprint as `AdminResourceRows` (a cover for a work, then the cells, the
 * action and, on mobile, the "⋮").
 */
const props = withDefaults(defineProps<{ kind: AdminKind; count?: number }>(), {
  count: SKELETON_ROWS,
})
const { t } = useI18n()

const isWorks = computed(() => props.kind === 'works')
const columnNames = computed(() => adminColumnNames(props.kind))
const gridColumns = computed(() => adminGridColumns(props.kind))
</script>

<template>
  <div
    class="rows-skeleton"
    :style="{ '--rows-columns': gridColumns }"
    aria-hidden="true"
    data-testid="admin-rows-skeleton"
  >
    <div class="rows-skeleton__head">
      <span v-for="column in columnNames" :key="column">
        {{ t(`admin.col.${column}`) }}
      </span>
      <span />
    </div>
    <ul class="rows-skeleton__list">
      <li
        v-for="slot in count"
        :key="slot"
        class="rows-skeleton__row"
        :class="{ 'rows-skeleton__row--work': isWorks }"
      >
        <div class="rows-skeleton__main">
          <UiSkeleton v-if="isWorks" shape="cover" size="sm" class="rows-skeleton__cover" />
          <div class="rows-skeleton__title">
            <UiSkeleton class="rows-skeleton__name" />
            <UiSkeleton class="rows-skeleton__sub" />
          </div>
        </div>
        <UiSkeleton class="rows-skeleton__summary" />
        <UiSkeleton class="rows-skeleton__cell" />
        <UiSkeleton class="rows-skeleton__cell" />
        <UiSkeleton v-if="isWorks" class="rows-skeleton__status" />
        <UiSkeleton shape="button" class="rows-skeleton__action" />
        <UiSkeleton shape="button" class="rows-skeleton__more" />
      </li>
    </ul>
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

// Same frame, lines and separators as `AdminResourceRows`.
.rows-skeleton {
  @include admin-rows-frame;
}

.rows-skeleton__head,
.rows-skeleton__row {
  @include admin-rows-line;
}

.rows-skeleton__head {
  @include admin-rows-head;
}

.rows-skeleton__list {
  margin: 0;
  padding: 0;
}

.rows-skeleton__row {
  @include admin-rows-separator;
}

.rows-skeleton__main {
  display: flex;
  gap: var(--space-3);
  align-items: center;
  min-width: 0;
}

.rows-skeleton__title {
  flex: 1;
  min-width: 0;
}

.rows-skeleton__name {
  width: 60%;
  height: 16px;
  margin-bottom: 6px;
}

.rows-skeleton__sub {
  width: 35%;
  height: 12px;
}

.rows-skeleton__cell {
  width: 70%;
  height: 14px;
}

.rows-skeleton__status {
  width: 72px;
  height: 24px;
}

.rows-skeleton__action {
  justify-self: stretch;
  height: 36px;
}

// Mobile-only elements, hidden on desktop.
.rows-skeleton__summary,
.rows-skeleton__more {
  display: none;
}

// Mobile: title, one information line and the "⋮"; the cover spans the lines.
@media (max-width: 1023px) {
  .rows-skeleton__head,
  .rows-skeleton__sub,
  .rows-skeleton__cell,
  .rows-skeleton__status,
  .rows-skeleton__action {
    display: none;
  }

  .rows-skeleton__row {
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 2px var(--space-3);
    align-items: start;
  }

  .rows-skeleton__main {
    display: contents;
  }

  .rows-skeleton__title {
    grid-column: 1;
    grid-row: 1;
  }

  .rows-skeleton__summary {
    display: block;
    grid-column: 1 / -1;
    width: 60%;
    height: 12px;
  }

  .rows-skeleton__more {
    display: block;
    grid-column: -2;
    grid-row: 1;
    width: var(--touch);
    height: var(--touch);
    margin: calc(-1 * var(--space-2)) calc(-1 * var(--space-2)) 0 0;
  }

  // A work keeps its cover in the first column, spanning the three lines.
  .rows-skeleton__row--work {
    grid-template-columns: auto minmax(0, 1fr) auto;

    .rows-skeleton__cover {
      grid-column: 1;
      grid-row: 1 / span 3;
      align-self: center;
    }

    .rows-skeleton__title {
      grid-column: 2;
    }

    .rows-skeleton__summary {
      grid-column: 2 / -1;
    }
  }
}
</style>
