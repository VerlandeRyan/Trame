<script setup lang="ts">
import {
  isSearchableFilter,
  labelledOptions,
  type FacetCount,
  type FilterKey,
} from '~/utils/search'
import { matchesText } from '~/utils/work'

/**
 * One group of the filter sheet, folded by its title: a button per value, with its number of works.
 * Folded, the title says what is chosen. A long list of genres can be searched.
 */
const props = withDefaults(
  defineProps<{ filterKey: FilterKey; facets: FacetCount[]; selected?: string[] }>(),
  { selected: () => [] },
)
const open = defineModel<boolean>('open', { default: true })
const emit = defineEmits<{ toggle: [code: string] }>()
const { t, te } = useI18n()
const uid = useId()
const titleId = `${uid}-title`
const panelId = `${uid}-panel`

/** Every value with its label. */
const options = computed(() =>
  labelledOptions(t, te, props.filterKey, props.facets, props.selected),
)
const isSearchable = computed(() => isSearchableFilter(props.filterKey, options.value.length))
const typed = ref('')
/** Values matching the typed text; all of them without a search field. */
const visible = computed(() => {
  if (!isSearchable.value || typed.value === '') return options.value
  return options.value.filter((option) => matchesText(option.label, typed.value))
})
const chosenLabels = computed(() =>
  options.value
    .filter((option) => props.selected.includes(option.code))
    .map((option) => option.label)
    .join(', '),
)
</script>

<template>
  <div v-if="options.length > 0" class="filter-group" role="group" :aria-labelledby="titleId">
    <h3 :id="titleId" class="filter-group__title">
      <button
        type="button"
        class="filter-group__toggle"
        :aria-expanded="open"
        :aria-controls="panelId"
        @click="open = !open"
      >
        <Icon
          name="tabler:chevron-down"
          size="16"
          aria-hidden="true"
          class="filter-group__chevron"
        />
        {{ t(`search.group.${filterKey}`) }}
        <span v-if="!open && chosenLabels" class="filter-group__chosen">{{ chosenLabels }}</span>
      </button>
    </h3>
    <div v-show="open" :id="panelId" class="filter-group__panel">
      <UiSearchField
        v-if="isSearchable"
        v-model="typed"
        class="filter-group__search"
        :label="t('search.filterGenres')"
        :placeholder="t('search.filterGenres')"
      />
      <p v-if="visible.length === 0" class="filter-group__none" role="status">
        {{ t('search.noGenre') }}
      </p>
      <ul class="filter-group__list">
        <li v-for="option in visible" :key="option.code">
          <button
            type="button"
            class="filter-group__option"
            :class="{ 'filter-group__option--chosen': selected.includes(option.code) }"
            :aria-pressed="selected.includes(option.code)"
            :disabled="option.disabled"
            :data-testid="`filter-${filterKey}-${option.code}`"
            @click="emit('toggle', option.code)"
          >
            {{ option.label }}
            <span class="filter-group__count">{{ option.count }}</span>
          </button>
        </li>
      </ul>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

.filter-group {
  padding: var(--space-1) 0;
  border-top: 1px solid var(--line);
}

.filter-group__title {
  font-size: 1rem;
}

.filter-group__toggle {
  display: flex;
  width: 100%;
  min-height: var(--touch);
  align-items: center;
  gap: var(--space-2);
  padding: 0;
  border: 0;
  background: none;
  color: var(--ink);
  font-weight: 750;
  text-align: left;
  cursor: pointer;
}

.filter-group__chevron {
  flex-shrink: 0;
  color: var(--ink-3);

  @media (prefers-reduced-motion: no-preference) {
    transition: transform 0.12s ease-out;
  }
}

.filter-group__toggle[aria-expanded='false'] .filter-group__chevron {
  transform: rotate(-90deg);
}

.filter-group__chosen {
  overflow: hidden;
  min-width: 0;
  margin-left: auto;
  color: var(--ink-3);
  font-size: 0.86rem;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.filter-group__panel {
  padding-bottom: var(--space-2);
}

.filter-group__search {
  margin-bottom: var(--space-2);
}

.filter-group__none {
  margin: 0;
  color: var(--ink-3);
}

// 8 px between rows of 40 px: their 44 px touch areas do not overlap.
.filter-group__list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) 6px;
  margin: 0;
  padding: 0;
}

.filter-group__option {
  @include finger-reach(2px);

  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 40px;
  padding: 0 var(--space-3);
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;

  @include filter-toggle;
}

.filter-group__option--chosen {
  @include filter-toggle-selected;

  .filter-group__count {
    @include muted-on-accent;
  }
}

.filter-group__option:disabled {
  color: var(--ink-3);
  cursor: default;
}

.filter-group__count {
  color: var(--ink-3);
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}
</style>
