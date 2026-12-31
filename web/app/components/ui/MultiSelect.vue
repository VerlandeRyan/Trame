<script setup lang="ts">
/**
 * Multiple-choice filter: a framed button that opens a panel of checkboxes. The button says what
 * is chosen (`emptyLabel`, "All", when nothing is: no selection means "all"); with a `null`
 * `emptyLabel` it keeps the name of the filter and counts the choices.
 */
import { MENU_PREFERRED_HEIGHT_PX, MENU_ROW_HEIGHT_PX } from '~/utils/menu'
import { matchesText } from '~/utils/work'

const props = defineProps<{
  /** `count`: works of the value, shown at the end of its row. `disabled`: cannot be ticked. */
  options: { value: string; label: string; count?: number; disabled?: boolean }[]
  /** Name of the filter ("Type"). */
  label: string
  /** Button text when nothing is ticked ("All"); `null` for a button that counts the choices. */
  emptyLabel: string | null
  /** Text of the button that unticks all; none without it. */
  clearLabel?: string
  /** Adds a field that narrows the values. */
  searchLabel?: string
  triggerTestId?: string
}>()
const model = defineModel<string[]>({ required: true })

const uid = useId()
const panelId = `${uid}-panel`
const root = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const { isOpen, close } = useDismissableMenu(root, () => trigger.value?.focus())

// The panel opens under the button (it scrolls if room is short), and above only when the space
// below is too short.
const panelHeight = ref(MENU_PREFERRED_HEIGHT_PX)
const isAbove = ref(false)
const placeMenu = useMenuPlacement()
/** Opens or closes the panel, placing it first. */
function toggle() {
  if (!isOpen.value && root.value) {
    const placement = placeMenu(
      root.value.getBoundingClientRect(),
      (props.options.length + 1) * MENU_ROW_HEIGHT_PX,
    )
    isAbove.value = placement.isAbove
    panelHeight.value = placement.maxHeight
  }
  isOpen.value = !isOpen.value
}

const isCounting = computed(() => props.emptyLabel === null)

const typed = ref('')
/** Options matching the typed text; all of them without a search field. */
const shownOptions = computed(() => {
  if (!props.searchLabel || typed.value === '') return props.options
  return props.options.filter((option) => matchesText(option.label, typed.value))
})

/** Label of the first selected option. */
const firstLabel = computed(
  () => props.options.find((option) => option.value === model.value[0])?.label ?? '',
)
/** Button text: the empty label, or the first selected option. */
const summary = computed(() => (model.value.length === 0 ? props.emptyLabel : firstLabel.value))
/** Number of selected options beyond the first. */
const extraCount = computed(() => Math.max(0, model.value.length - 1))

/** Ticks the option, or unticks it if it was ticked. */
const toggleOption = (value: string) =>
  (model.value = model.value.includes(value)
    ? model.value.filter((code) => code !== value)
    : [...model.value, value])
/** Clears the selection and closes the panel. */
const clear = () => {
  model.value = []
  close({ restoreFocus: true })
}
</script>

<template>
  <div ref="root" class="multi-select" :class="{ 'multi-select--counting': isCounting }">
    <button
      ref="trigger"
      type="button"
      class="multi-select__trigger"
      :class="{ 'multi-select__trigger--active': model.length > 0 }"
      :aria-expanded="isOpen"
      :aria-controls="panelId"
      :data-testid="triggerTestId"
      @click="toggle"
    >
      <span class="multi-select__label">{{ label }}</span>
      <template v-if="isCounting">
        <span v-if="model.length > 0" class="multi-select__chosen">{{ model.length }}</span>
      </template>
      <template v-else>
        <span class="multi-select__value">{{ summary }}</span>
        <span v-if="extraCount > 0" class="multi-select__count" data-testid="multi-select-count">
          +{{ extraCount }}
        </span>
      </template>
      <Icon name="tabler:chevron-down" size="14" aria-hidden="true" class="multi-select__caret" />
    </button>

    <fieldset
      v-show="isOpen"
      :id="panelId"
      class="multi-select__panel"
      :class="{ 'multi-select__panel--above': isAbove }"
      :style="{ maxHeight: `${panelHeight}px` }"
      :aria-label="label"
    >
      <UiSearchField
        v-if="searchLabel"
        v-model="typed"
        small
        class="multi-select__search"
        :label="searchLabel"
        :placeholder="searchLabel"
      />
      <p v-if="$slots.empty && shownOptions.length === 0" class="multi-select__none" role="status">
        <slot name="empty" />
      </p>
      <label v-for="option in shownOptions" :key="option.value" class="multi-select__option">
        <input
          type="checkbox"
          class="multi-select__checkbox"
          :checked="model.includes(option.value)"
          :disabled="option.disabled"
          :data-testid="`${triggerTestId ?? 'multi-select'}-${option.value}`"
          @change="toggleOption(option.value)"
        />
        {{ option.label }}
        <span v-if="option.count !== undefined" class="multi-select__option-count">
          {{ option.count }}
        </span>
      </label>
      <button
        v-if="clearLabel"
        type="button"
        class="multi-select__clear link-underlined"
        :disabled="model.length === 0"
        @click="clear"
      >
        {{ clearLabel }}
      </button>
    </fieldset>
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

.multi-select {
  position: relative;
  display: inline-flex;
  font-size: 0.875rem;
}

.multi-select__trigger {
  display: inline-flex;
  gap: var(--space-2);
  align-items: center;
  min-height: var(--touch);
  padding: 0 var(--space-3);
  font-weight: 600;
  cursor: pointer;

  @include filter-toggle;
}

// A filter that holds a choice.
.multi-select__trigger--active {
  @include filter-toggle-selected;

  .multi-select__label {
    @include muted-on-accent;
  }
}

.multi-select__label {
  color: var(--ink-3);
}

// Name and count only: the look of a filter button (40 px, 44 px with a finger).
.multi-select--counting {
  font-size: 0.9375rem;

  .multi-select__trigger {
    @include finger-reach(2px);

    min-height: 40px;
  }

  .multi-select__label {
    color: inherit;
  }

  .multi-select__panel {
    min-width: max(100%, 230px);
  }
}

.multi-select__chosen {
  @include muted-on-accent;

  font-size: 0.8125rem;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.multi-select__search {
  margin-bottom: var(--space-1);
}

.multi-select__none {
  margin: 0;
  padding: var(--space-2) 10px;
  color: var(--ink-3);
}

.multi-select__option-count {
  margin-left: auto;
  color: var(--ink-3);
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
}

.multi-select__value {
  font-weight: 650;
}

.multi-select__count {
  padding: 0 6px;
  border-radius: 999px;
  background: var(--on-accent);
  color: var(--accent);
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1.5;
}

.multi-select__trigger[aria-expanded='true'] .multi-select__caret {
  transform: rotate(180deg);
}

.multi-select__panel {
  @include choice-menu-panel;

  inset: calc(100% + var(--space-1)) auto auto 0;
  min-width: 100%;
  // The panel is a `fieldset`: the menu shadow draws its edge, not the browser's border.
  border: 0;
  overflow-x: hidden;

  @include menu-open-animation;
}

.multi-select__panel--above {
  inset: auto auto calc(100% + var(--space-1)) 0;

  @include menu-open-animation($above: true);
}

.multi-select__option {
  display: flex;
  gap: var(--space-3);
  align-items: center;
  min-height: var(--touch);
  padding: 0 10px;
  border-radius: var(--radius-tag);
  font-weight: 550;
  white-space: nowrap;
  cursor: pointer;

  @include hover-background(var(--sunk));
}

.multi-select__checkbox {
  @include checkbox;
}

// The limit is reached: the value can no longer be ticked.
.multi-select__option:has(:disabled) {
  color: var(--ink-3);
  cursor: default;
}

.multi-select__clear {
  display: flex;
  align-items: center;
  width: 100%;
  min-height: var(--touch);
  margin-top: 6px;
  padding: 0 10px;
  border: 0;
  border-top: 1px solid var(--line);
  background: none;
  color: var(--accent-strong);
  font-weight: 650;
  text-decoration: underline;
  cursor: pointer;

  &:disabled {
    color: var(--ink-3);
    cursor: default;
  }
}
</style>
