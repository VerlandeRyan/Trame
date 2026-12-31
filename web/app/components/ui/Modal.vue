<script setup lang="ts">
/**
 * Modal built on the native dialog (focus, Escape and inert background handled by the browser).
 * `placement="bottom"`: bottom sheet with a grip, coming up from below; the `footer` slot stays
 * visible under the scrolling content.
 * `plain`: invitation window, without a rule under the title.
 */
withDefaults(
  defineProps<{
    title: string
    closeLabel: string
    placement?: 'center' | 'bottom'
    plain?: boolean
  }>(),
  { placement: 'center', plain: false },
)
const open = defineModel<boolean>({ default: false })
const dialog = ref<HTMLDialogElement | null>(null)

/** Closes the modal on a click on the backdrop: the dialog only receives such a click there, since its content fills the box. */
function onDialogClick(event: MouseEvent) {
  if (event.target === dialog.value) open.value = false
}

// The dialog exists from mounting on: this watcher only runs afterwards.
watch(open, (isOpen) => {
  const dialogElement = dialog.value as HTMLDialogElement
  if (isOpen && !dialogElement.open) dialogElement.showModal()
  if (!isOpen && dialogElement.open) dialogElement.close()
})
</script>

<template>
  <dialog
    ref="dialog"
    class="modal"
    :class="[`modal--${placement}`, plain && 'modal--plain']"
    @close="open = false"
    @click="onDialogClick"
  >
    <div v-if="placement === 'bottom'" class="modal__grip" aria-hidden="true" />
    <header class="modal__head">
      <h2 class="modal__title">{{ title }}</h2>
      <div v-if="$slots.actions" class="modal__actions"><slot name="actions" /></div>
      <button type="button" class="modal__close" :aria-label="closeLabel" @click="open = false">
        <Icon name="tabler:x" size="20" aria-hidden="true" />
      </button>
    </header>
    <div class="modal__body"><slot /></div>
    <footer v-if="$slots.footer" class="modal__footer"><slot name="footer" /></footer>
  </dialog>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

// Centred window: 24 px corners, no frame, a soft shadow over an ink veil.
.modal {
  width: min(460px, calc(100vw - 2 * var(--space-4)));
  padding: 0;
  border: 0;
  border-radius: 24px;
  box-shadow: var(--float);
  background: var(--surface);
  color: var(--ink);

  &::backdrop {
    background: rgb(var(--shadow-ink) / 40%);
  }
}

// Sheet from the bottom (phone).
.modal--bottom {
  width: 100%;
  max-width: none;
  max-height: 84dvh;
  margin: auto 0 0;
  border-radius: 24px 24px 0 0;
  box-shadow: var(--sheet-shadow);

  // It comes up as the choice menus do.
  &[open] {
    display: flex;
    flex-direction: column;

    @include menu-open-animation($above: true);
  }

  .modal__head {
    padding-top: var(--space-1);
    border-bottom: 0;
  }

  .modal__body {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    padding-top: 0;
    overscroll-behavior: contain;
  }
}

// Declared after `modal--bottom`: at equal specificity, these rules win.
.modal--plain {
  // `--modal-width`: a richer window (form) widens the invitation window.
  &.modal--center {
    width: min(var(--modal-width, 440px), calc(100vw - 2 * var(--space-4)));
  }

  .modal__head {
    padding: 22px 24px 0;
    border-bottom: 0;
  }

  .modal__title {
    padding-right: 40px;
  }

  // 40 px cross in the corner, 44 px touch area to the finger.
  .modal__close {
    @include finger-reach(2px);

    position: absolute;
    top: 12px;
    right: 12px;
    width: 40px;
    height: 40px;
    padding: 0;
  }

  .modal__body {
    padding: 8px 24px 22px;
  }
}

// Padding, not margin: a press beside the bar must not reach the dialog, which would close it.
.modal__grip {
  display: flex;
  flex-shrink: 0;
  justify-content: center;
  padding: var(--space-3) 0 2px;

  &::before {
    content: '';
    width: 40px;
    height: 4px;
    border-radius: 2px;
    background: var(--line);
  }
}

// The cross of a plain sheet sits lower, clear of the grip.
.modal--plain.modal--bottom .modal__head {
  padding-top: var(--space-2);
}

.modal__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 48px;
  padding: var(--space-3) var(--space-4);
  border-bottom: 1px solid var(--line);
}

// Title of a window or a sheet: Big Shoulders, always in ink (a destructive confirmation says it
// with its red button, not its title).
.modal__title {
  margin-right: auto;
  font-family: var(--font-display);
  font-size: var(--title-sheet);
  line-height: 1.05;
}

.modal__actions {
  display: flex;
  align-items: center;
}

.modal__close {
  @include dismiss-button;
}

.modal__body {
  padding: var(--space-4);
}

.modal__footer {
  display: flex;
  gap: var(--space-2);
  padding: var(--space-3) var(--space-4) var(--space-4);
  border-top: 1px solid var(--line);
}
</style>

<!-- Not scoped: the rule targets <html>. Safari iOS ignores `overscroll-behavior` on some scrolling. -->
<style lang="scss">
html:has(dialog.modal--bottom[open]) {
  overflow: hidden;
}
</style>
