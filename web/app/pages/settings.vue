<script setup lang="ts">
/** Member's settings: language, theme, coming entries, administration and sign-out. */
import { PLANNED_ADMIN_ENTRIES } from '~/utils/navigation'

definePageMeta({ middleware: 'authenticated' })

const { t } = useI18n()
const localePath = useLocalePath()
const { member, isAdmin } = useNavigation()

const PLANNED_SENT_ENTRIES = [
  { labelKey: 'nav.proposeWork', icon: 'tabler:plus' },
  { labelKey: 'nav.mySubmissions', icon: 'tabler:send' },
  { labelKey: 'nav.myReports', icon: 'tabler:flag' },
]

useSeoMeta({ title: () => t('nav.settings'), robots: 'noindex' })
</script>

<template>
  <div class="settings">
    <NuxtLink
      v-if="member"
      :to="localePath(`/u/${member.handle}`)"
      class="settings__back link-underlined"
    >
      <Icon name="tabler:chevron-left" size="16" aria-hidden="true" />
      {{ t('nav.profile') }}
    </NuxtLink>

    <header class="settings__head">
      <h1 class="settings__title">{{ t('nav.settings') }}</h1>
      <p class="settings__intro">{{ t('settings.intro') }}</p>
    </header>

    <section class="settings__section" aria-labelledby="settings-account">
      <h2 id="settings-account" class="settings__heading">{{ t('settings.account') }}</h2>
      <UiPanel class="settings__panel">
        <LayoutLanguageRow />
        <SettingsThemeRow />
      </UiPanel>
    </section>

    <section class="settings__section" aria-labelledby="settings-sent" data-testid="settings-sent">
      <h2 id="settings-sent" class="settings__heading">{{ t('settings.sent') }}</h2>
      <UiPanel class="settings__panel">
        <SettingsRow
          v-for="entry in PLANNED_SENT_ENTRIES"
          :key="entry.labelKey"
          :label="t(entry.labelKey)"
          :icon="entry.icon"
          disabled
        />
      </UiPanel>
    </section>

    <section
      v-if="isAdmin"
      class="settings__section settings__section--narrow"
      aria-labelledby="settings-admin"
      data-testid="settings-admin"
    >
      <h2 id="settings-admin" class="settings__heading">{{ t('nav.admin.title') }}</h2>
      <UiPanel class="settings__panel">
        <SettingsRow
          v-for="entry in PLANNED_ADMIN_ENTRIES"
          :key="entry.labelKey"
          :label="t(entry.labelKey)"
          :icon="entry.icon"
          disabled
        />
        <SettingsRow
          :label="t('nav.admin.records')"
          icon="tabler:table"
          :to="localePath('/admin/catalogue')"
        />
      </UiPanel>
    </section>

    <section class="settings__section" aria-labelledby="settings-session">
      <h2 id="settings-session" class="settings__heading">{{ t('settings.session') }}</h2>
      <UiPanel class="settings__panel">
        <AuthSignOutRow />
      </UiPanel>
    </section>
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

.settings {
  display: grid;
  gap: 22px;
  max-width: 720px;
}

.settings__back {
  display: inline-flex;
  align-items: center;
  justify-self: start;
  gap: 4px;
  margin-bottom: -10px;
  font-weight: 600;
}

.settings__title {
  font-size: 2.25rem;

  @media (min-width: 768px) {
    font-size: 3rem;
  }
}

.settings__intro {
  color: var(--ink-2);
}

.settings__heading {
  margin-bottom: 8px;
  font-size: 1.4rem;
}

// `.panel` is added to win over its padding.
.settings__panel.panel {
  @include panel-of-rows;
}

// The side menu already carries these entries on wide screens.
.settings__section--narrow {
  @media (min-width: 1024px) {
    display: none;
  }
}
</style>
