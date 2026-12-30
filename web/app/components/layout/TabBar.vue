<script setup lang="ts">
/** Floating bar of four tabs, on screens without the side menu. */
import { MAIN_ENTRIES } from '~/utils/navigation'

const { t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const { member, isCurrentTab } = useNavigation()

/** The sign-in page is told which page to come back to; the home page is its default. */
const signInTarget = computed(() => {
  const path = localePath('/signin')
  const isDefault = route.path === path || route.path === localePath('/')
  return { path, query: isDefault ? {} : { from: route.fullPath } }
})

/** The fourth tab: the member's profile, or the sign-in page. */
const accountTab = computed(() =>
  member.value
    ? {
        section: 'profile' as const,
        to: localePath(`/u/${member.value.handle}`),
        labelKey: 'nav.profileTab',
      }
    : { section: 'signin' as const, to: signInTarget.value, labelKey: 'nav.signInTab' },
)

const tabs = computed(() => [
  ...MAIN_ENTRIES.map((entry) => ({ ...entry, to: localePath(entry.path) })),
  { ...accountTab.value, icon: 'tabler:user' },
])
</script>

<template>
  <nav class="layout-tab-bar" :aria-label="t('nav.main')">
    <NuxtLink
      v-for="tab in tabs"
      :key="tab.section"
      :to="tab.to"
      class="layout-tab-bar__tab"
      :aria-current="isCurrentTab(tab.section) ? 'page' : undefined"
    >
      <span class="layout-tab-bar__pill">
        <Icon :name="tab.icon" size="20" aria-hidden="true" />
      </span>
      {{ t(tab.labelKey) }}
    </NuxtLink>
  </nav>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

.layout-tab-bar {
  position: fixed;
  right: 14px;
  bottom: 14px;
  left: 14px;
  z-index: 30;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  align-items: center;
  height: 64px;
  padding: 0 4px;
  border-radius: 32px;
  background: var(--surface);
  box-shadow: var(--float);

  @media (min-width: 1024px) {
    display: none;
  }
}

.layout-tab-bar__tab {
  display: grid;
  justify-items: center;
  gap: 1px;
  min-height: 48px;
  align-content: center;
  border-radius: var(--radius-control);
  color: var(--ink-3);
  font-size: 0.8rem;
  font-weight: 650;
  white-space: nowrap;
  text-decoration: none;

  &[aria-current='page'] {
    color: var(--accent-strong);
  }
}

// The current tab is marked by the pill behind its icon.
.layout-tab-bar__pill {
  display: grid;
  place-items: center;
  width: 40px;
  height: 26px;
  border-radius: 9px;
}

.layout-tab-bar__tab[aria-current='page'] .layout-tab-bar__pill {
  background: var(--accent-soft);
}
</style>
