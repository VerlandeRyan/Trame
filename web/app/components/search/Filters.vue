<script setup lang="ts">
import { FILTER_KEYS, type FilterKey, type SearchFilters, type WorkFacets } from '~/utils/search'

/** Filter groups of the sheet on a phone; its title and footer belong to the sheet. */
const props = defineProps<{ facets: WorkFacets; filters: SearchFilters }>()
const emit = defineEmits<{ toggle: [key: FilterKey, code: string] }>()

/** Groups open at first, with those that hold a choice. */
const OPEN_AT_FIRST: ReadonlySet<FilterKey> = new Set(['format', 'genre'])

const openGroups = reactive(
  Object.fromEntries(
    FILTER_KEYS.map((key) => [key, OPEN_AT_FIRST.has(key) || props.filters[key] !== undefined]),
  ) as Record<FilterKey, boolean>,
)
/** One of the groups on screen is open. */
const anyOpen = computed(() =>
  FILTER_KEYS.some(
    (key) => openGroups[key] && (props.facets[key].length > 0 || props.filters[key] !== undefined),
  ),
)
/** Folds every group, or opens them all when all are folded. */
function toggleAll() {
  const open = !anyOpen.value
  for (const key of FILTER_KEYS) openGroups[key] = open
}

// The button is in the header of the sheet, which belongs to the page.
defineExpose({ anyOpen, toggleAll })
</script>

<template>
  <div class="filters">
    <SearchFilterGroup
      v-for="key in FILTER_KEYS"
      :key="key"
      v-model:open="openGroups[key]"
      :filter-key="key"
      :facets="facets[key]"
      :selected="filters[key]"
      @toggle="(code) => emit('toggle', key, code)"
    />
  </div>
</template>
