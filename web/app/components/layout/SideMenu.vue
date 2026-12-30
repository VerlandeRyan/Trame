<script setup lang="ts">
/**
 * Side menu of wide screens: logo, main entries, administration group, then the account card of a
 * member or the sign-in card of a visitor. Entries without a page yet are shown, inactive.
 */
import { MAIN_ENTRIES, PLANNED_ADMIN_ENTRIES } from '~/utils/navigation'

const { t } = useI18n()
const localePath = useLocalePath()
const signInOpen = useSignInModal()
const { member, isAdmin, isCurrent } = useNavigation()
const listCount = useListCount()

const SETTINGS_ENTRY = {
  section: 'settings',
  path: '/settings',
  labelKey: 'nav.settings',
  icon: 'tabler:settings',
} as const

const entries = computed(() => [...MAIN_ENTRIES, ...(member.value ? [SETTINGS_ENTRY] : [])])

const initial = computed(() => member.value?.handle.charAt(0).toUpperCase())
const adminTitleId = useId()
</script>

<template>
  <header class="layout-side">
    <LayoutLogo class="layout-side__logo" />

    <nav class="layout-side__nav" :aria-label="t('nav.main')" data-testid="main-nav">
      <NuxtLink
        v-for="entry in entries"
        :key="entry.section"
        :to="localePath(entry.path)"
        class="layout-side__entry"
        :aria-current="isCurrent(entry.section) ? 'page' : undefined"
      >
        <Icon :name="entry.icon" size="20" aria-hidden="true" />
        {{ t(entry.labelKey) }}
        <span
          v-if="entry.section === 'list' && listCount !== null"
          class="layout-side__count"
          data-testid="list-count"
        >
          {{ listCount }}
        </span>
      </NuxtLink>
    </nav>

    <div v-if="isAdmin" data-testid="admin-group">
      <p :id="adminTitleId" class="layout-side__group-title">{{ t('nav.admin.title') }}</p>
      <nav class="layout-side__nav" :aria-labelledby="adminTitleId">
        <button
          v-for="entry in PLANNED_ADMIN_ENTRIES"
          :key="entry.testId"
          type="button"
          class="layout-side__entry"
          :data-testid="entry.testId"
          disabled
        >
          <Icon :name="entry.icon" size="20" aria-hidden="true" />
          {{ t(entry.labelKey) }}
        </button>
        <NuxtLink
          :to="localePath('/admin/catalogue')"
          class="layout-side__entry"
          :aria-current="isCurrent('admin') ? 'page' : undefined"
          data-testid="admin-catalogue-link"
        >
          <Icon name="tabler:table" size="20" aria-hidden="true" />
          {{ t('nav.admin.records') }}
        </NuxtLink>
      </nav>
    </div>

    <div class="layout-side__foot">
      <NuxtLink
        v-if="member"
        :to="localePath(`/u/${member.handle}`)"
        class="layout-side__account"
        :aria-current="isCurrent('profile') ? 'page' : undefined"
        data-testid="account-card"
      >
        <span class="layout-side__avatar" aria-hidden="true">{{ initial }}</span>
        <span class="layout-side__who">
          <span class="layout-side__handle">@{{ member.handle }}</span>
          <span class="layout-side__who-label">
            {{ t(`nav.accountCard.${member.profileVisibility}`) }}
          </span>
        </span>
      </NuxtLink>
      <template v-else>
        <div class="layout-side__cta">
          <p class="layout-side__cta-title">{{ t('nav.cta.title') }}</p>
          <p class="layout-side__cta-text">{{ t('nav.cta.text') }}</p>
          <UiButton variant="primary" data-testid="sign-in" @click="signInOpen = true">
            {{ t('nav.signIn') }}
          </UiButton>
        </div>
        <div class="layout-side__preferences">
          <LayoutLanguageSwitcher class="layout-side__language" />
          <LayoutThemeButton />
        </div>
      </template>
    </div>
  </header>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

// Only on wide screens; the tab bar replaces it below.
.layout-side {
  display: none;

  @media (min-width: 1024px) {
    position: sticky;
    top: 0;
    display: flex;
    flex-direction: column;
    gap: 22px;
    height: 100vh;
    height: 100dvh;
    padding: 22px 14px 16px;
    overflow-y: auto;
    background: var(--side);
    border-right: 1px solid var(--line);
  }
}

// No side padding: the mark lines up with the left edge of the current entry.
.layout-side__logo {
  --logo-size: 2.125rem;

  align-self: flex-start;
  min-height: var(--touch);
  padding: 2px 0;
}

.layout-side__nav {
  display: grid;
  gap: 2px;
}

.layout-side__entry {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  min-height: var(--touch);
  padding: 0 12px;
  border: 0;
  border-radius: var(--radius-control);
  background: transparent;
  color: var(--ink);
  font-weight: 600;
  text-align: left;
  text-decoration: none;
  cursor: pointer;

  &:not([aria-current='page']) {
    @include hover-background(var(--sunk));
  }

  &[aria-current='page'] {
    background: var(--accent-soft);
    color: var(--accent-strong);
    font-weight: 700;
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }
}

.layout-side__count {
  margin-left: auto;
  color: var(--ink-3);
  font-size: 0.85rem;
  font-variant-numeric: tabular-nums;
}

.layout-side__entry[aria-current='page'] .layout-side__count {
  color: var(--accent-strong);
}

.layout-side__group-title {
  margin-bottom: 4px;
  padding: 0 12px;
  color: var(--ink-3);
  font-size: 0.8rem;
  font-weight: 600;
}

.layout-side__foot {
  display: grid;
  gap: 12px;
  margin-top: auto;
}

.layout-side__account {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
  padding: 10px;
  border-radius: var(--radius-control);
  background: var(--bg);
  color: var(--ink);
  text-decoration: none;

  &:not([aria-current='page']) {
    @include hover-background(var(--sunk));
  }

  &[aria-current='page'] {
    background: var(--accent-soft);
  }
}

.layout-side__avatar {
  display: grid;
  flex: none;
  place-items: center;
  width: 38px;
  height: 38px;
  border: 2px solid var(--accent);
  border-radius: 50%;
  background: var(--surface);
  font-size: 0.95rem;
  font-weight: 750;
}

.layout-side__who {
  display: grid;
  min-width: 0;
}

.layout-side__handle {
  overflow: hidden;
  font-size: 0.9rem;
  font-weight: 700;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.layout-side__who-label {
  color: var(--ink-3);
  font-size: 0.78rem;
}

.layout-side__account[aria-current='page'] .layout-side__who-label {
  color: var(--accent-strong);
}

.layout-side__cta {
  display: grid;
  gap: 6px;
  padding: 14px;
  border-radius: 14px;
  background: var(--accent-soft);
}

.layout-side__cta-title {
  font-family: var(--font-display);
  font-size: 1.35rem;
  font-weight: var(--weight-title);
  line-height: 1;
}

.layout-side__cta-text {
  margin-bottom: 4px;
  color: var(--ink-2);
  font-size: 0.82rem;
  line-height: 1.35;
}

.layout-side__preferences {
  display: flex;
  gap: var(--space-2);
}

.layout-side__language {
  flex: 1;
  min-width: 0;
}
</style>
