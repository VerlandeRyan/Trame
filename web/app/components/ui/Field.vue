<script setup lang="ts">
/**
 * Labelled text field with hint and error. `prefix` (e.g. "@") precedes the input; `error`
 * replaces the hint; `inputAttributes` completes the `<input>`. `inputAttributes.sanitize` cleans
 * the input as it is typed (e.g. digits only): the displayed value is rewritten even when the
 * model does not change.
 */
const props = defineProps<{
  label: string
  id: string
  hint?: string
  prefix?: string
  error?: string
  inputAttributes?: {
    maxlength?: number
    autocomplete?: string
    type?: 'text' | 'url' | 'date' | 'search'
    inputmode?: 'numeric'
    min?: string
    sanitize?: (value: string) => string
    /** Red star after the label and `aria-required`; never the native `required` (forms validate themselves). */
    required?: boolean
  }
}>()
const model = defineModel<string>({ default: '' })
const isRequired = computed(() => props.inputAttributes?.required === true)
/** Attributes passed to the native input (everything but `sanitize` and `required`). */
const nativeAttributes = computed(() => {
  const native = { ...props.inputAttributes }
  delete native.sanitize
  delete native.required
  return native
})

/** Cleans the typed value, rewrites the input if needed and updates the model. */
function onInput(event: Event) {
  const input = event.target as HTMLInputElement
  const sanitize = props.inputAttributes?.sanitize
  const value = sanitize ? sanitize(input.value) : input.value
  if (value !== input.value) input.value = value
  model.value = value
}

/** Identifier of the error or hint element describing the input. */
const describedBy = computed(() => {
  if (props.error) return `${props.id}-error`
  return props.hint ? `${props.id}-hint` : undefined
})
</script>

<template>
  <div class="field" :class="{ 'field--error': error }">
    <label :for="id" class="field__label">{{ label }}<UiRequiredMark v-if="isRequired" /></label>
    <div class="field__box">
      <span v-if="prefix" class="field__prefix" aria-hidden="true">{{ prefix }}</span>
      <input
        :id="id"
        :value="model"
        class="field__input"
        v-bind="nativeAttributes"
        :aria-required="isRequired ? 'true' : undefined"
        :aria-invalid="error ? 'true' : undefined"
        :aria-describedby="describedBy"
        @input="onInput"
      />
    </div>
    <UiFormError v-if="error" :id="`${id}-error`">{{ error }}</UiFormError>
    <p v-else-if="hint" :id="`${id}-hint`" class="field__hint">{{ hint }}</p>
  </div>
</template>

<style scoped lang="scss">
.field {
  display: grid;
  // `minmax(0, …)`: a long label wraps instead of widening the field.
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-1);
}

.field__label {
  font-size: 0.875rem;
  font-weight: 650;
}

// The input outline is `--control` (3:1); with a prefix the wrapper carries it and the focus ring.
.field__box {
  display: flex;
  align-items: center;
  min-height: 46px;
  padding: 0 var(--space-3);
  border: 1px solid var(--control);
  border-radius: var(--radius-control);
  background: var(--surface);

  &:focus-within {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }
}

.field--error .field__box {
  border-color: var(--crimson);
}

.field__prefix {
  margin-right: var(--space-1);
  color: var(--ink-3);
  font-size: 1rem;
}

.field__input {
  flex: 1;
  min-width: 0;
  min-height: var(--touch);
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  // 16 px minimum: avoids Safari iOS's automatic zoom on focus.
  font-size: 1rem;

  &:focus {
    outline: none;
  }
}

.field__hint {
  margin: 0;
  color: var(--ink-3);
  font-size: 0.875rem;
}
</style>
