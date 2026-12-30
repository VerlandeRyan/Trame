<script setup lang="ts">
import { countEntriesOfAllStatuses, parseListQuery } from '~/utils/reading-list'

/**
 * A member's reading list, read-only: the "My list" page without any edit. A private profile is
 * not readable: the page says so instead of listing. One's own list opens "My reading list"
 * (editable), with the same address (tab, sort…).
 */
definePageMeta({
  topBar: false,
  middleware: (to) => {
    const { state } = useAuth()
    const isOwnList =
      state.value.status === 'authenticated' &&
      state.value.user.handle.toLowerCase() === String(to.params.handle).toLowerCase()
    if (!isOwnList) return
    return navigateTo({ path: useLocalePath()('/list'), query: to.query }, { replace: true })
  },
})

const route = useRoute()
const { t } = useI18n()
const localePath = useLocalePath()

const handle = String(route.params.handle ?? '')
const profilePath = localePath(`/u/${handle}`)
const state = computed(() => parseListQuery(route.query))
const list = await useReadingList(state, `/users/${encodeURIComponent(handle)}/entries`)

const failureStatus = computed(
  () => (list.error.value as { statusCode?: number } | undefined)?.statusCode,
)
const isPrivate = computed(() => failureStatus.value === 403)
/** An unknown member (or a malformed handle) is a 404 page, like their profile. */
function failIfMemberUnknown() {
  if (failureStatus.value === 404 || failureStatus.value === 400) {
    throw createError({ statusCode: 404, fatal: true })
  }
}
failIfMemberUnknown()

useSeoMeta({ title: () => t('profile.list.title', { handle }), robots: 'noindex, nofollow' })

const { tabs, tab, sortOptions, sort, view, viewOptions, unitOptions, searchText, onSearchInput } =
  useListControls(state, list.statusCounts, `/u/${handle}/list`)
const isNarrow = useNarrowScreen()
const searchPlaceholder = computed(() =>
  t(isNarrow.value ? 'list.searchPlaceholderShort' : 'profile.list.searchPlaceholder'),
)

const unit = ref<'chapters' | 'volumes'>('chapters')
const isLoading = computed(() => list.status.value === 'pending')
/** A new tab, search or sort is loading: placeholders replace the rows. */
const isReplacingRows = list.isLoadingQuery
/** Placeholders per view: one per work shown before the reload. */
const skeletonRows = computed(() =>
  skeletonCount(list.items.value.length, SKELETON_MAX_ROWS, SKELETON_ROWS),
)
const skeletonGridItems = computed(() =>
  skeletonCount(list.items.value.length, SKELETON_MAX_GRID_ITEMS, SKELETON_GRID_ITEMS),
)
const results = ref<HTMLElement | null>(null)
const resultsMinHeight = useKeepHeightWhileLoading(results, isReplacingRows)
const isEmpty = computed(
  () =>
    countEntriesOfAllStatuses(list.statusCounts.value) === 0 &&
    state.value.status === null &&
    !list.error.value,
)

const sentinel = useLoadMoreOnScroll(list)
</script>

<template>
  <div class="member-list" :aria-busy="isLoading" data-testid="member-list">
    <header class="member-list__head">
      <div>
        <NuxtLink
          :to="profilePath"
          class="member-list__back link-underlined"
          data-testid="member-list-back"
        >
          {{ t('profile.list.back') }}
        </NuxtLink>
        <h1 class="member-list__title">{{ t('profile.list.title', { handle }) }}</h1>
      </div>
      <UiSegmented
        v-if="!isPrivate && !isEmpty"
        v-model="view"
        :options="viewOptions"
        :label="t('list.viewLabel')"
      />
    </header>

    <UiStatePanel
      v-if="isPrivate"
      icon="tabler:lock"
      :title="t('profile.private.title')"
      :text="t('profile.private.text')"
      data-testid="member-list-private"
    />

    <UiStatePanel
      v-else-if="list.error.value && !list.items.value.length && !list.hasFailedQuery.value"
      tone="error"
      :title="t('errorPage.title')"
      :text="t('list.loadError')"
    >
      <UiButton @click="list.refresh()">{{ t('list.retry') }}</UiButton>
    </UiStatePanel>

    <UiStatePanel
      v-else-if="isEmpty"
      :title="t('profile.list.empty')"
      data-testid="member-list-empty"
    />

    <template v-else>
      <ListSummary :totals="list.totals.value" />
      <UiTabs v-model="tab" :tabs="tabs" :label="t('list.tabsLabel')" class="member-list__tabs" />

      <div class="member-list__tools">
        <UiSearchField
          v-model="searchText"
          class="member-list__search"
          :label="t('profile.list.searchLabel')"
          :placeholder="searchPlaceholder"
          data-testid="member-list-search"
          @input="onSearchInput"
        />
        <UiSelect
          v-model="sort"
          boxed
          :options="sortOptions"
          :label="t('list.sortLabel')"
          trigger-test-id="member-list-sort"
          class="member-list__sort"
        />
      </div>

      <div v-if="state.view === 'grid'" class="member-list__grid-bar">
        <p class="member-list__count" data-testid="member-list-count">
          {{ t('list.workCount', { count: list.total.value }, list.total.value) }}
        </p>
        <UiSegmented
          v-model="unit"
          :options="unitOptions"
          :label="t('list.unitLabel')"
          :prefix="t('list.unitPrefix')"
        />
      </div>

      <div ref="results" :style="{ minHeight: resultsMinHeight }">
        <UiStatePanel
          v-if="list.hasFailedQuery.value"
          tone="error"
          :title="t('errorPage.title')"
          :text="t('list.loadError')"
          data-testid="member-list-query-error"
        >
          <UiButton data-testid="member-list-query-retry" @click="list.refresh()">
            {{ t('list.retry') }}
          </UiButton>
        </UiStatePanel>

        <UiStatePanel
          v-else-if="!list.items.value.length && !isReplacingRows"
          :title="t('list.noMatch')"
          :text="t('list.noMatchText')"
        />
        <div
          v-else-if="state.view === 'grid'"
          class="member-list__grid"
          data-testid="member-list-grid"
        >
          <template v-if="isReplacingRows">
            <ListGridItemSkeleton v-for="slot in skeletonGridItems" :key="slot" />
          </template>
          <ListGridItem
            v-for="item in list.items.value"
            v-else
            :key="item.work.id"
            :item="item"
            :unit="unit"
            is-read-only
          />
        </div>
        <div v-else class="member-list__table" data-testid="member-list-table">
          <div class="member-list__columns" aria-hidden="true">
            <span>{{ t('list.headerWork') }}</span>
            <span>{{ t('list.headerStatus') }}</span>
            <span class="member-list__center">{{ t('counter.chapters.label') }}</span>
            <span class="member-list__center">{{ t('counter.volumes.label') }}</span>
            <span>{{ t('list.headerRating') }}</span>
          </div>
          <template v-if="isReplacingRows">
            <ListRowSkeleton v-for="slot in skeletonRows" :key="slot" is-read-only />
          </template>
          <ListRow
            v-for="item in list.items.value"
            v-else
            :key="item.work.id"
            :item="item"
            is-read-only
          />
        </div>
      </div>

      <div ref="sentinel" class="member-list__more" data-testid="member-list-more">
        <p v-if="list.hasMore.value" class="member-list__progress">
          {{ t('list.loadingMore', { loaded: list.items.value.length, total: list.total.value }) }}
        </p>
        <UiFormError v-if="list.hasLoadMoreFailed.value">
          {{ t('list.loadMoreError') }}
        </UiFormError>
        <UiButton
          v-if="list.hasMore.value"
          variant="secondary"
          size="small"
          data-testid="member-list-load-more"
          @click="list.loadMore()"
        >
          {{ t('list.loadMore') }}
        </UiButton>
      </div>
    </template>
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

// `minmax(0, 1fr)`: without it the single-line status pills widen the whole page.
.member-list {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
}

// A single row on mobile, like 'My list': the title tightens, the toggle stays on the right.
.member-list__head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-3);

  > :first-child {
    flex: 1;
    min-width: 0;
  }
}

// Discreet underlined ink link, kept apart from the blue title so they are not confused.
.member-list__back {
  display: inline-block;
  margin-bottom: var(--space-3);
  color: var(--color-ink);
  font-size: 0.875rem;
  font-weight: 700;
}

.member-list__title {
  margin: 0;
  color: var(--color-blue);
  font-family: var(--font-display);
  font-size: 2.25rem;
  overflow-wrap: anywhere;

  @media (min-width: 768px) {
    font-size: 3rem;
  }
}

// Low status pills, like 'My list': no rule underneath, 44 px tall with a finger only.
.member-list__tabs.member-list__tabs {
  padding-bottom: 0;
  scrollbar-width: none;
  overflow-x: auto;
  border-bottom: 0;

  :deep(.tabs__tab) {
    min-height: 32px;
    font-size: 0.8125rem;

    @include on-hover {
      &:not(.tabs__tab--active) {
        background: var(--color-cover-empty);
      }
    }

    @media (pointer: coarse) {
      min-height: var(--touch);
    }
  }
}

// Search and sort on one row, like 'My list'.
.member-list__tools {
  display: flex;
  align-items: stretch;
  gap: var(--space-2);

  @media (min-width: 768px) {
    align-items: center;
    gap: var(--space-3);
  }
}

// 16 px minimum field: Safari iOS does not zoom.
.member-list__search {
  flex: 1 1 0;
  min-width: 0;
}

.member-list__sort {
  flex: none;
}

.member-list__grid-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.member-list__count {
  margin: 0;
  color: var(--color-ink-soft);
  font-size: 0.8125rem;
  font-weight: 700;
}

.member-list__table {
  --list-columns: minmax(0, 1fr) 9rem 8.5rem 8.5rem 4.5rem 0;

  border: var(--border);
  border-radius: var(--radius);
  box-shadow: var(--shadow);
  background: var(--color-surface);
}

.member-list__columns {
  display: none;

  @media (min-width: 1280px) {
    display: grid;
    grid-template-columns: var(--list-columns);
    gap: var(--space-3);
    padding: var(--space-2) var(--space-3);
    border-bottom: var(--border);
    color: var(--color-ink-soft);
    font-size: 0.75rem;
    font-weight: 800;
  }
}

.member-list__center {
  text-align: center;
}

.member-list__grid {
  @include list-grid-tracks;
}

.member-list__more {
  display: grid;
  justify-items: center;
  gap: var(--space-2);
}

.member-list__progress {
  margin: 0;
  color: var(--color-ink-soft);
  font-size: 0.75rem;
}
</style>
