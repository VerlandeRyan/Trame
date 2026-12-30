<script setup lang="ts">
/** Interface language switcher of the side menu: a button that opens a menu of links above it. */
const { t } = useI18n()
const route = useRoute()
const { links, currentName } = useLocaleLinks()

const root = ref<HTMLElement | null>(null)
const trigger = ref<HTMLButtonElement | null>(null)
const { isOpen, close } = useDismissableMenu(root, () => trigger.value?.focus())
const menuId = useId()

watch(
  () => route.fullPath,
  () => close(),
)
</script>

<template>
  <div ref="root" class="language-switcher">
    <button
      ref="trigger"
      type="button"
      class="language-switcher__trigger"
      aria-haspopup="true"
      :aria-expanded="isOpen"
      :aria-controls="menuId"
      :aria-label="t('nav.languageChoice', { language: currentName })"
      @click="isOpen = !isOpen"
    >
      <Icon name="tabler:world" size="18" aria-hidden="true" class="language-switcher__globe" />
      <span class="language-switcher__current">{{ currentName }}</span>
      <Icon
        name="tabler:chevron-down"
        size="14"
        aria-hidden="true"
        class="language-switcher__chevron"
        :class="{ 'language-switcher__chevron--open': isOpen }"
      />
    </button>

    <ul v-show="isOpen" :id="menuId" class="language-switcher__menu">
      <li v-for="link in links" :key="link.code">
        <NuxtLink
          :to="link.to"
          class="language-switcher__item"
          :class="{ 'language-switcher__item--current': link.isCurrent }"
          :hreflang="link.language"
          :lang="link.language"
          :aria-current="link.isCurrent ? 'true' : undefined"
        >
          <span>{{ link.name }}</span>
          <span class="language-switcher__item-code">{{ link.code.toUpperCase() }}</span>
        </NuxtLink>
      </li>
    </ul>
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

.language-switcher {
  position: relative;
}

.language-switcher__trigger {
  @include hover-background(var(--sunk));

  display: flex;
  align-items: center;
  gap: var(--space-2);
  width: 100%;
  min-height: var(--touch);
  padding: 0 var(--space-3);
  border: 0;
  border-radius: var(--radius-choice);
  background: var(--surface);
  box-shadow: var(--outline);
  color: var(--ink);
  font-weight: 600;
  cursor: pointer;
}

.language-switcher__globe {
  color: var(--ink-3);
}

.language-switcher__current {
  flex: 1;
  text-align: left;
}

.language-switcher__chevron--open {
  transform: rotate(180deg);
}

@media (prefers-reduced-motion: no-preference) {
  .language-switcher__chevron {
    transition: transform 0.15s;
  }
}

// The button sits at the bottom of the side menu: the menu opens upwards, as wide as the button.
.language-switcher__menu {
  position: absolute;
  right: 0;
  bottom: calc(100% + var(--space-2));
  left: 0;
  z-index: 40;
  min-width: 180px;
  padding: 6px;
  border-radius: var(--radius-control);
  background: var(--surface);
  box-shadow: var(--menu-shadow);

  @include menu-open-animation($above: true);
}

.language-switcher__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  min-height: var(--touch);
  padding: 0 10px;
  border-radius: var(--radius-tag);
  color: var(--ink);
  font-weight: 600;
  text-decoration: none;

  &:not(.language-switcher__item--current) {
    @include hover-background(var(--sunk));

    &:focus-visible {
      background: var(--sunk);
    }
  }
}

.language-switcher__item--current {
  background: var(--accent-soft);
  color: var(--accent-strong);
  font-weight: 700;
}

.language-switcher__item-code {
  color: var(--ink-3);
  font-size: 0.75rem;
}

.language-switcher__item--current .language-switcher__item-code {
  color: var(--accent-strong);
}
</style>
