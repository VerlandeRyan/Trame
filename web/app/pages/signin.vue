<script setup lang="ts">
/**
 * Full-page sign-in, the fourth tab of a visitor on small screens (wide screens use the sign-in
 * window of the side menu), with the language and theme choices that screen has nowhere else.
 */
import { googleLoginUrl, safeReturnTo } from '~/utils/auth'

definePageMeta({ middleware: 'visitor' })

const { t } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const router = useRouter()
const routeBaseName = useRouteBaseName()

/** The page the visitor was reading (`?from=`), in the language now shown; home otherwise. */
const returnTo = computed(() => {
  const page = router.resolve(safeReturnTo(route.query.from))
  const name = routeBaseName(page)?.toString()
  return name ? localePath({ name, params: page.params, query: page.query }) : localePath('/')
})
const loginUrl = computed(() => googleLoginUrl(returnTo.value))

useSeoMeta({ title: () => t('auth.signIn.title'), robots: 'noindex' })
</script>

<template>
  <div class="signin">
    <section class="signin__invite" aria-labelledby="signin-title">
      <div class="signin__covers" aria-hidden="true" data-testid="signin-covers">
        <WorkCover size="md" class="signin__cover signin__cover--left" />
        <WorkCover size="lg" class="signin__cover signin__cover--middle" />
        <WorkCover size="md" class="signin__cover signin__cover--right" />
      </div>
      <h1 id="signin-title" class="signin__title">{{ t('auth.signIn.title') }}</h1>
      <p class="signin__intro">{{ t('auth.signInPage.intro') }}</p>
      <UiButton
        block
        variant="secondary"
        :href="loginUrl"
        class="signin__google"
        data-testid="signin-page-google"
      >
        <Icon name="tabler:brand-google" size="20" aria-hidden="true" />
        {{ t('auth.signIn.google') }}
      </UiButton>
      <p class="signin__note">
        {{ t('auth.signIn.noPassword') }} {{ t('auth.signIn.emailHidden') }}
      </p>
      <p class="signin__note">{{ t('auth.signIn.legal') }}</p>
    </section>

    <UiPanel class="signin__preferences" data-testid="signin-preferences">
      <LayoutLanguageRow />
      <SettingsThemeRow />
    </UiPanel>
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

.signin {
  display: grid;
  gap: 26px;
  max-width: 460px;
  margin: 0 auto;
}

.signin__invite {
  display: grid;
  justify-items: center;
  gap: 10px;
  padding-top: 22px;
  text-align: center;

  @media (min-width: 768px) {
    padding-top: 48px;
  }
}

// Three covers fanned out, the middle one in front.
.signin__covers {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 12px;
}

.signin__cover--left {
  transform: rotate(-8deg) translate(14px, 6px);
}

.signin__cover--middle {
  z-index: 1;
}

.signin__cover--right {
  transform: rotate(8deg) translate(-14px, 6px);
}

.signin__title {
  font-size: var(--title-page);
}

.signin__intro {
  max-width: 340px;
  color: var(--ink-2);
}

.signin__google {
  max-width: 340px;
  min-height: 48px;
}

.signin__note {
  max-width: 340px;
  color: var(--ink-3);
  font-size: 0.8125rem;
}

// `.panel` is added to win over its padding.
.signin__preferences.panel {
  @include panel-of-rows;
}
</style>
