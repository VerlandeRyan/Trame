<script setup lang="ts">
import {
  FILTER_KEYS,
  isSearchableFilter,
  labelledOptions,
  type FilterKey,
  type SearchFilters,
  type WorkFacets,
} from '~/utils/search'

/** Filters of the catalogue from 768 px: one menu of choices per group, then « Clear ». */
const props = defineProps<{ facets: WorkFacets; filters: SearchFilters }>()
const emit = defineEmits<{ change: [key: FilterKey, values: string[]]; clear: [] }>()
const { t, te } = useI18n()

/** The groups that have a value to offer or to untick. */
const menus = computed(() =>
  FILTER_KEYS.map((key) => {
    const selected = props.filters[key] ?? []
    const options = labelledOptions(t, te, key, props.facets[key], selected).map(
      ({ code, ...option }) => ({ value: code, ...option }),
    )
    const isSearchable = isSearchableFilter(key, options.length)
    return { key, options, searchLabel: isSearchable ? t('search.filterGenres') : undefined }
  }).filter((menu) => menu.options.length > 0),
)
</script>

<template>
  <div class="filter-bar">
    <UiMultiSelect
      v-for="menu in menus"
      :key="menu.key"
      :model-value="filters[menu.key] ?? []"
      :options="menu.options"
      :label="t(`search.group.${menu.key}`)"
      :search-label="menu.searchLabel"
      :empty-label="null"
      :trigger-test-id="`menu-${menu.key}`"
      @update:model-value="(values) => emit('change', menu.key, values)"
    >
      <!-- Only the genres have a search field. -->
      <template #empty>{{ t('search.noGenre') }}</template>
    </UiMultiSelect>
    <button
      v-if="Object.keys(filters).length > 0"
      type="button"
      class="filter-bar__clear link-underlined"
      data-testid="filters-clear"
      @click="emit('clear')"
    >
      {{ t('search.clearFilters') }}
    </button>
  </div>
</template>

<style scoped lang="scss">
.filter-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.filter-bar__clear {
  min-height: var(--touch);
  padding: 0 var(--space-3);
  border: 0;
  background: none;
  color: var(--accent-strong);
  font-weight: 650;
  cursor: pointer;
}
</style>
