<script setup lang="ts">
/**
 * Collapsible group of checkboxes of the mobile filter sheet. Deliberately distinct from
 * `search/FilterGroup` (facets, counts per value, search, "See the N others"): this one receives
 * ready-made options. The open/closed state belongs to the parent (`v-model:open`), for "Collapse all".
 */
const props = defineProps<{
  /** Name of the group, reused in the checkboxes' test ids. */
  name: string
  label: string
  options: { value: string; label: string }[]
  selected: string[]
}>()
const emit = defineEmits<{ toggle: [value: string] }>()
const isOpen = defineModel<boolean>('open', { required: true })
const { t } = useI18n()
const panelId = `${useId()}-panel`
const selectedCount = computed(() => props.selected.length)
</script>

<template>
  <section class="filter-group">
    <h3 class="filter-group__heading">
      <button
        type="button"
        class="filter-group__title"
        :aria-expanded="isOpen"
        :aria-controls="panelId"
        @click="isOpen = !isOpen"
      >
        <Icon
          name="tabler:chevron-down"
          size="14"
          aria-hidden="true"
          :class="{ 'filter-group__chevron--closed': !isOpen }"
        />
        <span>{{ label }}</span>
        <span
          v-if="selectedCount > 0"
          class="filter-group__badge"
          :aria-label="t('admin.filterSelectedCount', selectedCount)"
        >
          {{ selectedCount }}
        </span>
      </button>
    </h3>
    <ul v-show="isOpen" :id="panelId" class="filter-group__list">
      <li v-for="option in options" :key="option.value">
        <label class="filter-group__option">
          <input
            type="checkbox"
            class="filter-group__checkbox"
            :checked="selected.includes(option.value)"
            :data-testid="`sheet-${name}-${option.value}`"
            @change="emit('toggle', option.value)"
          />
          {{ option.label }}
        </label>
      </li>
    </ul>
  </section>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

.filter-group {
  border-bottom: var(--border);
}

.filter-group__heading {
  margin: 0;
  font-size: inherit;
}

.filter-group__title {
  display: flex;
  gap: 6px;
  align-items: center;
  width: 100%;
  min-height: 40px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-ink);
  font-size: 1rem;
  font-weight: 800;
  text-align: left;
  cursor: pointer;
}

.filter-group__chevron--closed {
  transform: rotate(-90deg);
}

.filter-group__badge {
  margin-left: auto;
  padding: 0 6px;
  border-radius: 999px;
  background: var(--color-blue);
  color: var(--color-surface);
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1.5;
}

.filter-group__list {
  margin: 0;
  padding: 0 0 4px;
}

.filter-group__option {
  display: flex;
  gap: 8px;
  align-items: center;
  min-height: 38px;
  font-size: 0.9375rem;
  cursor: pointer;
}

.filter-group__checkbox {
  @include checkbox;
}
</style>
