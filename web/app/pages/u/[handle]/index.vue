<script setup lang="ts">
import type { ApiError } from '~/utils/api-error'
import {
  monogram,
  PROFILE_STATUS_ORDER,
  statusShares,
  updateAge,
  updateProgress,
  type Profile,
  type ProfileUpdate,
  type ProfileVisibility,
} from '~/utils/profile'
import { coverUrl, workSlug } from '~/utils/work'

/** Public profile of a member: `/u/{handle}`. */
const route = useRoute()
const { t, n, locale } = useI18n()
const localePath = useLocalePath()
const api = useApi()
const auth = useAuth()

const handle = String(route.params.handle ?? '')
const profileKey = `profile-${handle}-${locale.value}-${auth.state.value.status}`

/** Loads the profile; an unknown or malformed handle gives a 404. */
async function loadProfile(): Promise<Profile> {
  try {
    return await api.request<Profile>(`/users/${encodeURIComponent(handle)}`, {
      query: { lang: locale.value },
    })
  } catch (cause) {
    const { status } = cause as ApiError
    throw createError({ statusCode: status === 404 || status === 400 ? 404 : 500, fatal: true })
  }
}

const { data: profile, error } = await useAsyncData(profileKey, loadProfile)
if (error.value || !profile.value) {
  throw createError({ statusCode: error.value?.status ?? 404, fatal: true })
}

const shownHandle = computed(() => profile.value?.handle ?? handle)
const details = computed(() => profile.value?.details ?? null)
const isOwner = computed(() => profile.value?.isOwner === true)
const shares = computed(() => (details.value ? statusShares(details.value.stats.statusCounts) : []))
// One's own profile leads to "My reading list" (editable), another member's to their read-only list.
const listPath = computed(() =>
  localePath(isOwner.value ? '/list' : `/u/${shownHandle.value}/list`),
)

// A private profile must not be indexed; a public one is, with its description.
const isPublic = computed(() => profile.value?.visibility === 'public')
useSeoMeta({
  title: () => t('profile.title', { handle: shownHandle.value }),
  description: () => t('profile.seoDescription', { handle: shownHandle.value }),
  robots: () => (isPublic.value ? 'index, follow' : 'noindex, nofollow'),
})
const localeHead = useLocaleHead({ dir: false, seo: true })
useHead(() => ({ link: localeHead.value.link, meta: localeHead.value.meta }))

/** "Member since" month and year in the interface language. */
const memberSince = computed(() =>
  details.value
    ? new Intl.DateTimeFormat(locale.value, { year: 'numeric', month: 'long' }).format(
        new Date(details.value.memberSince),
      )
    : '',
)
/** Average rating text, or the "no rating" text. */
const ratingAverage = computed(() => {
  const average = details.value?.stats.ratingAverage ?? null
  if (average === null) return t('profile.noRating')
  const value = new Intl.NumberFormat(locale.value, { minimumFractionDigits: 1 }).format(average)
  return t('profile.ratingAverageValue', { value })
})

/** Localised address of a work page. */
const workPath = (work: { id: number; title: string }) =>
  localePath(`/work/${workSlug(work.id, work.title)}`)

/** Progress text of a recent update: completed (with rating), or the volume or chapter reached. */
function progressLabel(update: ProfileUpdate): string {
  const progress = updateProgress(update.entry)
  if (progress.kind !== 'completed') return t(`profile.${progress.kind}`, { value: progress.value })
  return progress.rating === null
    ? t('profile.completed')
    : t('profile.completedRated', { rating: progress.rating })
}

/** Relative age text of a recent update. */
function ageLabel(update: ProfileUpdate): string {
  const age = updateAge(update.updatedAt)
  return 'count' in age
    ? t(`profile.age.${age.unit}`, { count: age.count })
    : t(`profile.age.${age.unit}`)
}

// Visibility setting (owner): the display follows the save.
const isSavingVisibility = ref(false)
const showWriteFailure = useWriteFailure()
const { show } = useToasts()
/** Keeps the signed-in user up to date: the side menu shows the visibility. */
function rememberVisibility(profileVisibility: ProfileVisibility) {
  const session = auth.state.value
  if (session.status !== 'authenticated') return
  auth.state.value = { ...session, user: { ...session.user, profileVisibility } }
}

/** Saves the new visibility, then reloads the profile; a failure shows a toast to retry. */
async function changeVisibility(visibility: ProfileVisibility) {
  if (!profile.value || isSavingVisibility.value) return
  isSavingVisibility.value = true
  try {
    await api.request('/me/profile', { method: 'PATCH', body: { visibility } })
    rememberVisibility(visibility)
    await refreshNuxtData(profileKey)
    show({
      tone: 'success',
      messageKey: visibility === 'private' ? 'toast.profilePrivate' : 'toast.profilePublic',
    })
  } catch (cause) {
    showWriteFailure(cause, {
      retry: () => void changeVisibility(visibility),
      messageKey: 'profile.visibility.error',
    })
  } finally {
    isSavingVisibility.value = false
  }
}

// Share link of one's own profile; without clipboard access, nothing is announced.
const isLinkCopied = ref(false)
/** Copies the profile address to the clipboard. */
async function copyProfileLink() {
  try {
    await navigator.clipboard.writeText(new URL(route.path, window.location.origin).href)
    isLinkCopied.value = true
  } catch {
    isLinkCopied.value = false
  }
}
/** The visibility the toggle would switch to. */
const nextVisibility = computed<ProfileVisibility>(() => (isPublic.value ? 'private' : 'public'))
</script>

<template>
  <div class="profile" data-testid="profile">
    <aside class="profile__side">
      <!-- Wide screens reach the settings from the side menu. -->
      <NuxtLink
        v-if="isOwner"
        :to="localePath('/settings')"
        class="profile__settings"
        :aria-label="t('nav.settings')"
        data-testid="profile-settings"
      >
        <Icon name="tabler:settings" size="20" aria-hidden="true" />
      </NuxtLink>
      <header class="profile__identity">
        <div class="profile__monogram" aria-hidden="true">
          <span class="profile__monogram-letters">{{ monogram(shownHandle) }}</span>
        </div>
        <div class="profile__who">
          <h1 class="profile__handle" data-testid="profile-handle">@{{ shownHandle }}</h1>
          <p v-if="details" class="profile__since">
            {{ t('profile.memberSince', { date: memberSince }) }}
          </p>
        </div>
      </header>

      <div v-if="isOwner" class="profile__visibility" data-testid="profile-visibility">
        <p class="profile__visibility-state">
          <Icon :name="isPublic ? 'tabler:eye' : 'tabler:eye-off'" size="16" aria-hidden="true" />
          {{ t(isPublic ? 'profile.visibility.public' : 'profile.visibility.private') }}
        </p>
        <button
          type="button"
          class="profile__link-button link-underlined"
          :disabled="isSavingVisibility"
          data-testid="profile-visibility-toggle"
          @click="changeVisibility(nextVisibility)"
        >
          {{ t(isPublic ? 'profile.visibility.makePrivate' : 'profile.visibility.makePublic') }}
        </button>
        <button
          v-if="isPublic"
          type="button"
          class="profile__link-button profile__copy-link link-underlined"
          data-testid="profile-copy-link"
          @click="copyProfileLink"
        >
          {{ t(isLinkCopied ? 'profile.linkCopied' : 'profile.copyLink') }}
        </button>
      </div>

      <section v-if="details" class="profile__stats" :aria-label="t('profile.stats')">
        <h2 class="profile__label">{{ t('profile.stats') }}</h2>
        <dl class="profile__totals">
          <div class="profile__total" data-testid="profile-chapters">
            <dt>{{ t('counter.chapters.label') }}</dt>
            <dd>{{ n(details.stats.chaptersRead) }}</dd>
          </div>
          <div class="profile__total" data-testid="profile-volumes">
            <dt>{{ t('counter.volumes.label') }}</dt>
            <dd>{{ n(details.stats.volumesRead) }}</dd>
          </div>
        </dl>
        <dl class="profile__figures">
          <div class="profile__figure">
            <dt>{{ t('profile.worksFollowed') }}</dt>
            <dd data-testid="profile-followed">{{ n(details.stats.worksFollowed) }}</dd>
          </div>
          <div class="profile__figure">
            <dt>{{ t('profile.ratingAverage') }}</dt>
            <dd data-testid="profile-average">{{ ratingAverage }}</dd>
          </div>
        </dl>
        <!-- Decoration: the legend just below gives the same figures, readable by keyboard and screen reader. -->
        <div v-if="shares.length" class="profile__bar" aria-hidden="true">
          <span
            v-for="share in shares"
            :key="share.status"
            class="profile__bar-part"
            :style="{ flexGrow: share.count, background: `var(--status-${share.status})` }"
          />
        </div>
        <ul class="profile__statuses">
          <li
            v-for="status in PROFILE_STATUS_ORDER"
            :key="status"
            class="profile__status-item"
            :class="{ 'profile__status-item--empty': details.stats.statusCounts[status] === 0 }"
          >
            <NuxtLink
              :to="{ path: listPath, query: { status } }"
              class="profile__status"
              :data-testid="`profile-status-${status}`"
            >
              <span
                class="profile__dot"
                :style="{ background: `var(--status-${status})` }"
                aria-hidden="true"
              />
              <span class="profile__status-label">{{ t(`profile.statuses.${status}`) }}</span>
              <span class="profile__status-count">{{ details.stats.statusCounts[status] }}</span>
            </NuxtLink>
          </li>
        </ul>
        <UiButton :href="listPath" block data-testid="profile-list-link">
          {{ t(isOwner ? 'profile.openMyList' : 'profile.seeList') }}
        </UiButton>
      </section>
    </aside>

    <UiStatePanel
      v-if="!details"
      icon="tabler:lock"
      :title="t('profile.private.title')"
      :text="t('profile.private.text')"
      class="profile__private"
      data-testid="profile-private"
    />

    <div v-else class="profile__main">
      <section class="profile__section" data-testid="profile-recent">
        <h2 class="profile__heading">{{ t('profile.recent') }}</h2>
        <UiRule />
        <p v-if="!details.recentUpdates.length" class="profile__empty">
          {{ t('profile.noRecent') }}
        </p>
        <UiPanel v-else class="profile__updates">
          <article
            v-for="update in details.recentUpdates"
            :key="update.work.id"
            class="profile__update"
          >
            <NuxtLink
              :to="workPath(update.work)"
              class="profile__update-cover"
              tabindex="-1"
              aria-hidden="true"
            >
              <WorkCover :url="coverUrl(update.work.coverPath)" size="sm" />
            </NuxtLink>
            <div class="profile__update-text">
              <NuxtLink :to="workPath(update.work)" class="profile__work">
                {{ update.work.title }}
              </NuxtLink>
              <p class="profile__update-line">
                <span
                  class="profile__badge"
                  :style="{ '--status-color': `var(--status-${update.entry.status})` }"
                >
                  {{ t(`readingStatus.${update.entry.status}`) }}
                </span>
                <span class="profile__progress">{{ progressLabel(update) }}</span>
              </p>
            </div>
            <time class="profile__age" :datetime="update.updatedAt">{{ ageLabel(update) }}</time>
          </article>
        </UiPanel>
      </section>

      <section class="profile__section" data-testid="profile-top-rated">
        <h2 class="profile__heading">{{ t('profile.topRated') }}</h2>
        <UiRule />
        <p v-if="!details.topRated.length" class="profile__empty">{{ t('profile.noTopRated') }}</p>
        <ul v-else class="profile__shelf">
          <li v-for="rated in details.topRated" :key="rated.work.id" class="profile__rated">
            <NuxtLink :to="workPath(rated.work)" class="profile__rated-link">
              <WorkCover :url="coverUrl(rated.work.coverPath)" />
              <span class="profile__work">{{ rated.work.title }}</span>
            </NuxtLink>
            <span class="profile__rating">
              {{ t('profile.ratingOutOf', { rating: rated.rating }) }}
            </span>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

// On desktop the identity sits in a left column. On mobile everything is in one column, with
// the monogram beside the handle and the statistics reduced to the totals and the bar.
.profile {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-6);

  @media (min-width: 768px) {
    grid-template-columns: 17.5rem minmax(0, 1fr);
    align-items: start;
    gap: var(--space-6);
  }
}

.profile__side {
  position: relative;
  display: grid;
  gap: var(--space-3);
  min-width: 0;

  @media (min-width: 768px) {
    gap: var(--space-4);
  }
}

// Top right corner of the identity block.
.profile__settings {
  @include hover-background(var(--sunk));

  position: absolute;
  top: 0;
  right: 0;
  display: grid;
  place-items: center;
  width: var(--touch);
  height: var(--touch);
  border-radius: var(--radius-control);
  color: var(--ink);

  @media (min-width: 1024px) {
    display: none;
  }
}

// Room for the settings button beside a long handle.
.profile__settings ~ .profile__identity {
  @media (max-width: 1023px) {
    padding-right: var(--touch);
  }
}

.profile__identity {
  display: flex;
  align-items: center;
  gap: var(--space-3);

  @media (min-width: 768px) {
    display: grid;
    align-items: start;
    gap: var(--space-3);
  }
}

.profile__monogram {
  position: relative;
  display: grid;
  flex: none;
  place-items: center;
  width: 4.5rem;
  aspect-ratio: 1;
  overflow: hidden;
  border: var(--border);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  background-color: var(--color-cover-blank);

  &::before {
    @include screentone(var(--color-rose-vivid), 7px, 150deg);
  }

  @media (min-width: 768px) {
    width: 100%;
    &::before {
      @include screentone(var(--color-rose-vivid), 9px, 150deg);
    }
  }
}

.profile__monogram-letters {
  position: relative;
  padding: 4px var(--space-2);
  border: var(--border);
  border-radius: var(--radius);
  background: var(--color-surface);
  color: var(--color-blue);
  font-family: var(--font-display);
  font-size: 1.125rem;
  font-weight: 800;

  @media (min-width: 768px) {
    padding: var(--space-2) var(--space-4);
    font-size: 2.25rem;
  }
}

.profile__who {
  min-width: 0;
}

.profile__handle {
  margin: 0;
  color: var(--color-blue);
  font-family: var(--font-display);
  font-size: 2.25rem;
  font-weight: var(--weight-title);
  overflow-wrap: anywhere;

  @media (min-width: 768px) {
    font-size: 3rem;
  }
}

.profile__since {
  margin: 0;
  color: var(--color-ink-soft);
  font-size: 0.8125rem;
}

// Owner: visibility state and actions, in a dashed frame.
.profile__visibility {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0 var(--space-3);
  padding: var(--space-2) var(--space-3);
  border: 2px dashed var(--color-ink);
  border-radius: var(--radius);
  font-size: 0.8125rem;
}

.profile__visibility-state {
  display: flex;
  flex: 1 0 100%;
  align-items: center;
  gap: var(--space-2);
  margin: 0;
  color: var(--color-ink-soft);
}

// Inline actions: 44 px tall with a finger only.
.profile__link-button {
  min-height: 28px;
  padding: 0;
  border: 0;
  background: none;
  color: var(--color-ink);
  font: inherit;
  font-weight: 800;
  text-decoration: underline;
  cursor: pointer;

  @media (pointer: coarse) {
    min-height: var(--touch);
  }

  &:disabled {
    opacity: 0.5;
    cursor: wait;
  }
}

// Narrow desktop column: 'Link copied' stays on its own line and does not push
// the button up. On mobile the two actions share the row, to take less height.
.profile__copy-link {
  text-align: left;

  @media (min-width: 768px) {
    flex: 0 0 100%;
  }
}

.profile__stats {
  display: grid;
  gap: var(--space-3);
}

// 'Statistics' only exists on desktop, under a rule.
.profile__label {
  display: none;
  margin: 0;
  padding-bottom: 2px;
  border-bottom: var(--border);
  color: var(--color-ink);
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  font-weight: 800;

  @media (min-width: 768px) {
    display: block;
  }
}

.profile__totals {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--space-3);
  margin: 0;
}

.profile__total {
  padding: var(--space-2) var(--space-3);
  border: var(--border);
  border-radius: var(--radius);
  background: var(--color-surface);

  dt {
    color: var(--color-ink-soft);
    font-size: 0.75rem;
  }

  dd {
    margin: 0;
    color: var(--color-ink);
    font-family: var(--font-display);
    font-size: 1.5rem;
    font-weight: 800;
    line-height: 1.2;
  }
}

// Followed works and average rating: desktop only (mobile only has the totals).
.profile__figures {
  display: none;
  margin: 0;

  @media (min-width: 768px) {
    display: grid;
    gap: var(--space-2);
  }
}

.profile__figure {
  display: flex;
  justify-content: space-between;
  gap: var(--space-2);
  padding-bottom: var(--space-1);
  border-bottom: 1px dashed var(--color-rule);
  color: var(--color-ink-soft);
  font-size: 0.8125rem;

  dd {
    margin: 0;
    color: var(--color-ink);
    font-weight: 700;
  }
}

.profile__bar {
  display: flex;
  height: 14px;
  overflow: hidden;
  border: var(--border);
  border-radius: var(--radius);
}

.profile__bar-part {
  flex-basis: 0;

  & + & {
    border-left: 2px solid var(--color-ink);
  }
}

// Mobile: one-line legend, zero statuses hidden. Desktop: one row per status, with ›.
.profile__statuses {
  display: flex;
  flex-wrap: wrap;
  gap: 2px var(--space-3);
  margin: 0;
  padding: 0;
  font-size: 0.75rem;

  @media (min-width: 768px) {
    display: grid;
    gap: 0;
    font-size: 0.875rem;
  }
}

.profile__status-item--empty {
  display: none;

  @media (min-width: 768px) {
    display: block;
  }
}

.profile__status {
  display: flex;
  align-items: center;
  gap: 6px;
  min-height: 28px;
  color: var(--color-ink);
  text-decoration: none;

  @media (min-width: 768px) {
    gap: var(--space-2);
    min-height: 32px;
    border-bottom: 1px dashed var(--color-rule);

    &::after {
      content: '›';
      content: '›' / '';
    }
  }

  @include on-hover {
    text-decoration: underline;
  }
}

.profile__status-label {
  @media (min-width: 768px) {
    flex: 1;
  }
}

.profile__status-count {
  font-weight: 800;

  @media (max-width: 767px) {
    order: 1;
  }
}

.profile__dot {
  width: 10px;
  height: 10px;
  border: 2px solid var(--color-ink);
  border-radius: 50%;
}

.profile__main {
  display: grid;
  gap: var(--space-6);
  min-width: 0;
}

.profile__section {
  display: grid;
  gap: var(--space-2);
  min-width: 0;
}

.profile__heading {
  margin: 0;
  color: var(--color-ink);
  font-family: var(--font-display);
  font-size: 1.6rem;
  font-weight: var(--weight-title);
}

.profile__empty {
  margin: 0;
  color: var(--color-ink-soft);
}

.profile__updates {
  padding: 0;
}

.profile__update {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);

  & + & {
    border-top: 1px dashed var(--color-rule);
  }
}

.profile__update-cover {
  display: block;
  flex: none;
}

.profile__update-text {
  flex: 1;
  min-width: 0;
}

.profile__work {
  color: var(--color-blue);
  font-weight: 800;
  text-decoration: none;
  overflow-wrap: anywhere;

  @include on-hover {
    text-decoration: underline;
  }
}

.profile__update-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 2px var(--space-2);
  margin: 4px 0 0;
  font-size: 0.8125rem;
}

.profile__badge {
  @include status-tag;
}

.profile__progress::before {
  content: '·\00a0';
  color: var(--color-ink-soft);
}

.profile__age {
  flex: none;
  max-width: 5.5rem;
  color: var(--color-ink-soft);
  font-size: 0.75rem;
  text-align: right;
}

// 100 px covers (120 on desktop), left-aligned, not stretched over the full width.
.profile__shelf {
  display: grid;
  grid-template-columns: repeat(auto-fill, 6.25rem);
  justify-content: start;
  gap: var(--space-3);

  @media (min-width: 768px) {
    grid-template-columns: repeat(auto-fill, 7.5rem);
    gap: var(--space-4);
  }
}

.profile__rated {
  display: grid;
  align-content: start;
  justify-items: start;
  gap: var(--space-1);
  font-size: 0.8125rem;
}

.profile__rated-link {
  display: grid;
  gap: var(--space-2);
  width: 100%;
  text-decoration: none;

  // The whole card is the link: the title is underlined on hover.
  @include on-hover {
    .profile__work {
      text-decoration: underline;
    }
  }
}

.profile__rating {
  padding: 0 var(--space-2);
  border-radius: var(--radius);
  background: var(--color-field-soft);
  color: var(--color-ink);
  font-size: 0.75rem;
  font-weight: 800;
}

// Private profile: tall panel.
.profile__private {
  min-height: 16rem;

  @media (min-width: 768px) {
    min-height: 24rem;
  }
}
</style>
