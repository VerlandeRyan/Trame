<script setup lang="ts">
/**
 * One announcement of the toast stack: icon, message, optional "Retry" or "Undo" button and close
 * button, with a countdown bar. It hides itself when the delay runs out, except while hovered or
 * focused; a lasting one (see `toastDismissDelay`) has no countdown bar. Only an
 * error has a role (`alert`): information and success are read through the live region of `UiToasts`.
 */
import { toastDismissDelay, type Toast, type ToastTone } from '~/utils/toasts'

const props = defineProps<{ toast: Toast }>()
const emit = defineEmits<{ dismiss: []; action: [] }>()
const { t } = useI18n()

/** Icon of each tone; a success has none, its message says it. */
const TONE_ICONS: Partial<Record<ToastTone, string>> = {
  info: 'tabler:info-circle',
  error: 'tabler:alert-circle',
}

const icon = computed(() => TONE_ICONS[props.toast.tone])
const durationMs = toastDismissDelay(props.toast)
const { isPaused, pauseListeners } = useAutoDismiss(durationMs, () => emit('dismiss'))
</script>

<template>
  <div
    class="toast"
    :class="[
      `toast--${toast.tone}`,
      { 'toast--paused': isPaused, 'toast--lasting': durationMs === null },
    ]"
    :role="toast.tone === 'error' ? 'alert' : undefined"
    :style="{ '--dismiss-duration': `${durationMs ?? 0}ms` }"
    data-testid="toast"
    v-on="pauseListeners"
  >
    <Icon v-if="icon" :name="icon" size="20" aria-hidden="true" />
    <p class="toast__text">
      {{ t(toast.messageKey) }}
      <span v-if="toast.hintKey" class="toast__hint">{{ t(toast.hintKey) }}</span>
    </p>
    <UiButton
      v-if="toast.action"
      variant="secondary"
      size="small"
      class="toast__action"
      :data-testid="`toast-${toast.action.kind}`"
      @click="emit('action')"
    >
      {{ t(`action.${toast.action.kind}`) }}
    </UiButton>
    <button
      type="button"
      class="toast__close"
      :aria-label="t('action.close')"
      @click="emit('dismiss')"
    >
      <Icon name="tabler:x" size="18" aria-hidden="true" />
    </button>
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

// `overflow: hidden` keeps the countdown bar inside the rounded corners.
.toast {
  position: relative;
  overflow: hidden;
  display: flex;
  gap: 10px;
  align-items: center;
  padding: var(--space-2) var(--space-1) var(--space-2) var(--space-4);
  border-radius: 14px;
  background: var(--ink);
  box-shadow: var(--toast-shadow);
  color: var(--on-ink);
  font-weight: 550;
  pointer-events: auto;

  @media (prefers-reduced-motion: no-preference) {
    animation: toast-in 0.15s ease-out;
  }

  @include countdown-bar('toast--paused');
}

// A toast that never hides itself has no countdown to show.
.toast--lasting::after {
  display: none;
}

@keyframes toast-in {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
}

// Information and success share the ink toast; an error takes the crimson, text on ink
// (`contrast.spec.ts` checks both pairs in each theme).
.toast--error {
  background: var(--crimson);
}

.toast__text {
  flex: 1;
  min-width: 0;
  margin: 0;
}

// The advice sits on its own line on wide screens and is dropped on a phone, where the
// message and the "Retry" button already say it.
.toast__hint {
  display: none;
  font-size: 0.875rem;
  font-weight: 450;
  opacity: 0.85;

  @media (min-width: 768px) {
    display: block;
  }
}

// A veil of the text colour on the toast's own background, never a light button.
.toast__action {
  min-height: 40px;
  background: color-mix(in srgb, currentcolor 14%, transparent);
  box-shadow: none;
  color: inherit;
  font-weight: 700;

  @include hover-background(color-mix(in srgb, currentcolor 24%, transparent));
  @include finger-reach(2px);
}

// Drawn at 40 px, the touch area reaches 44 px.
.toast__close {
  @include dismiss-button(40px);
  @include finger-reach(2px);
}
</style>
