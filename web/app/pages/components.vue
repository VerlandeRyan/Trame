<script setup lang="ts">
/** Gallery of the base components, with fictitious data (no real catalogue data). */
import { COVER_SIZES, type CoverSize } from '~/utils/cover'
import type { LibraryStatus } from '~/utils/library'
import type { ListUnit, ListView } from '~/utils/reading-list'
import { parseSearchQuery, resetFilters, setFilterValues, toggleFilter } from '~/utils/search'
import { RETRY_HINT_KEY } from '~/utils/write-errors'

definePageMeta({ middleware: 'component-gallery' })

const { t } = useI18n()
useHead({ title: t('gallery.title') })

const coverSizes = Object.keys(COVER_SIZES) as CoverSize[]

const readingStatuses = ['reading', 'completed', 'plan_to_read', 'on_hold', 'dropped'] as const

const sampleSummary = {
  originalLanguage: 'fr',
  status: 'ongoing' as const,
  formats: ['manga'],
  coverPath: null,
  authors: ['Autrice Inventée'],
}
const sampleFeatured = [1, 2].map((id) => ({
  ...sampleSummary,
  id,
  title: `Œuvre fictive ${id}`,
  originalTitle: `Œuvre fictive ${id}`,
  type: 'series' as const,
  synopsis: 'Résumé fictif de l’œuvre mise en avant, sur deux ou trois lignes.',
  recentAdditions: id === 1 ? 5 : 1,
  isPopular: id === 1,
}))
const sampleRated = [1, 2, 3].map((id) => ({
  ...sampleSummary,
  id,
  title: `Œuvre fictive ${id}`,
  originalTitle: `Œuvre fictive ${id}`,
  type: 'series' as const,
  ratingAverage: 9.1 - id / 10,
  ratingCount: 100 + id,
}))
const sampleReading = {
  work: {
    ...sampleSummary,
    id: 1,
    title: 'Œuvre fictive 1',
    originalTitle: 'Œuvre fictive 1',
    type: 'series' as const,
    chapters: 48,
    volumes: null,
  },
  entry: {
    status: 'reading' as const,
    chaptersRead: 12,
    volumesRead: 0,
    rating: null,
    startedOn: null,
    finishedOn: null,
  },
}
const sampleGenres = [
  { code: 'manga', category: 'format' as const },
  { code: 'webtoon', category: 'format' as const },
  { code: 'fantasy', category: 'theme' as const },
]

const isModalOpen = ref(false)
const isConfirmOpen = ref(false)
const signInOpen = useSignInModal()
const { show: showToast } = useToasts()

/** Shows an error toast with its "Retry" button, as a failed write would. */
function showErrorToast() {
  showToast({
    tone: 'error',
    messageKey: 'writeError.generic',
    hintKey: RETRY_HINT_KEY,
    action: { kind: 'retry', run: () => undefined },
  })
}
/** Shows a success toast with its "Undo" button, as an archiving would. */
function showSuccessToast() {
  showToast({
    tone: 'success',
    messageKey: 'toast.recordArchived',
    action: { kind: 'undo', run: () => undefined },
  })
}
/** Shows an information toast, as losing the connection would. */
function showInfoToast() {
  showToast({ tone: 'info', messageKey: 'toast.offline' })
}
const sampleHandle = ref('lecteur')
const sampleNamesakeName = ref('Maison Éclair')
/** Stands in for the administration API: the gallery shows the notice without a server. */
const sampleNamesakes = () =>
  Promise.resolve({
    items: [
      { id: 1, name: 'Maison Éclair', lifecycle: 'draft' as const },
      { id: 2, name: 'Maison Éclair', lifecycle: 'published' as const },
      { id: 3, name: 'Maison Éclair', lifecycle: 'archived' as const },
    ],
    hasMore: false,
  })
const searchText = ref('')
const chaptersRead = ref(12)
const volumesRead = ref(2)
const listView = ref<ListView>('list')
const listUnit = ref<ListUnit>('chapters')
const viewOptions = computed(() => [
  { value: 'list' as const, label: t('list.viewList'), icon: 'tabler:list' },
  { value: 'grid' as const, label: t('list.viewGrid'), icon: 'tabler:layout-grid' },
])
const unitOptions = computed(() => [
  {
    value: 'chapters' as const,
    label: t('counter.chapters.unit'),
    icon: 'tabler:bookmark',
    shortLabel: t('list.chaptersShort'),
  },
  {
    value: 'volumes' as const,
    label: t('counter.volumes.unit'),
    icon: 'tabler:books',
    shortLabel: t('list.volumesShort'),
  },
])
const sampleStatus = ref<LibraryStatus>('reading')
const sampleSort = ref('recent')
const sortOptions = computed(() =>
  (['relevance', 'recent', 'title'] as const).map((value) => ({
    value,
    label: t(`search.sort.${value}`),
  })),
)
const sampleTypes = ref<string[]>(['series'])
const typeOptions = computed(() =>
  (['series', 'oneshot', 'anthology'] as const).map((type) => ({
    value: type,
    label: t(`workType.${type}`),
  })),
)
const sampleFacets = {
  format: [
    { code: 'manga', count: 7 },
    { code: 'webtoon', count: 3 },
  ],
  genre: [{ code: 'fantasy', count: 4 }],
  status: [{ code: 'ongoing', count: 6 }],
  originalLanguage: [{ code: 'fr', count: 9 }],
  type: [
    { code: 'series', count: 8 },
    { code: 'oneshot', count: 2 },
  ],
}
const sampleSearch = ref(parseSearchQuery({ type: 'series' }))
const activeTab = ref('all')
const tabs = computed(() => [
  { id: 'all', label: t('gallery.tabAll'), count: 53 },
  { id: 'reading', label: t('readingStatus.reading'), count: 4, status: 'reading' as const },
  {
    id: 'plan_to_read',
    label: t('readingStatus.plan_to_read'),
    count: 30,
    status: 'plan_to_read' as const,
  },
])
</script>

<template>
  <div class="gallery">
    <h1>{{ t('gallery.title') }}</h1>

    <section class="gallery__section">
      <h2>{{ t('gallery.buttons') }}</h2>
      <div class="gallery__row">
        <UiDraftBadge data-testid="gallery-draft-badge">{{ t('admin.draft') }}</UiDraftBadge>
        <UiStateBadge state="published" data-testid="gallery-published-badge">{{
          t('admin.published')
        }}</UiStateBadge>
        <UiStateBadge state="archived" data-testid="gallery-archived-badge">{{
          t('admin.archived')
        }}</UiStateBadge>
        <UiButton variant="primary">{{ t('action.addToList') }} +</UiButton>
        <UiButton variant="secondary" @click="isModalOpen = true">{{ t('action.add') }} +</UiButton>
        <UiButton v-for="status in readingStatuses" :key="status" :status="status">
          {{ t(`readingStatus.${status}`) }}
        </UiButton>
      </div>
      <div class="gallery__row">
        <UiButton variant="success">{{ t('admin.save') }}</UiButton>
        <UiButton variant="danger">{{ t('admin.archive') }}</UiButton>
        <UiButton variant="danger-solid">{{ t('admin.archive') }}</UiButton>
        <UiButton variant="secondary" size="small">{{ t('action.add') }}</UiButton>
        <UiButton variant="primary" disabled>{{ t('admin.save') }}</UiButton>
        <UiChip>{{ t('workType.series') }}</UiChip>
        <UiChip>{{ t('workType.oneshot') }}</UiChip>
        <p data-testid="gallery-language-tag"><WorkLanguageTag language="en" />Hollow Tide</p>
        <LayoutThemeButton />
      </div>
    </section>

    <section class="gallery__section" data-testid="gallery-choices">
      <h2>{{ t('search.filters') }}</h2>
      <div class="gallery__row">
        <UiSelect
          v-model="sampleSort"
          boxed
          :options="sortOptions"
          :label="t('search.sortLabel')"
        />
        <UiMultiSelect
          v-model="sampleTypes"
          :options="typeOptions"
          :label="t('admin.filter.type')"
          :empty-label="t('admin.filter.all')"
          :clear-label="t('admin.filter.clear')"
        />
      </div>
      <UiPagination :page="3" :pages="12" :link-for="() => '#'" />
      <SearchFilterBar
        :facets="sampleFacets"
        :filters="sampleSearch.filters"
        @change="(key, values) => (sampleSearch = setFilterValues(sampleSearch, key, values))"
        @clear="sampleSearch = resetFilters(sampleSearch)"
      />
      <UiPanel>
        <SearchFilters
          :facets="sampleFacets"
          :filters="sampleSearch.filters"
          @toggle="(key, code) => (sampleSearch = toggleFilter(sampleSearch, key, code))"
        />
      </UiPanel>
    </section>

    <section class="gallery__section">
      <h2>{{ t('gallery.tabsAndCounters') }}</h2>
      <UiTabs v-model="activeTab" :tabs="tabs" :label="t('gallery.tabAll')" />
      <UiPanel class="gallery__progress">
        <UiCounter v-model="chaptersRead" :label="t('counter.chapters.label')" />
        <UiCounter v-model="volumesRead" :label="t('counter.volumes.label')" :max="99" />
        <WorkCover v-for="size in coverSizes" :key="size" :size="size" />
      </UiPanel>
      <UiField id="gallery-search" v-model="searchText" :label="t('nav.search')" />
      <UiSearchField v-model="searchText" :label="t('nav.search')" :placeholder="t('nav.search')" />
      <UiSearchField
        v-model="searchText"
        small
        :label="t('nav.search')"
        :placeholder="t('nav.search')"
      />
      <div class="gallery__row">
        <UiSegmented v-model="listView" :options="viewOptions" :label="t('list.viewLabel')" />
        <UiSegmented
          v-model="listUnit"
          :options="unitOptions"
          :label="t('list.unitLabel')"
          :prefix="t('list.unitPrefix')"
        />
      </div>
      <div class="gallery__menu">
        <LibraryStatusList
          :status="sampleStatus"
          testid-prefix="gallery-status"
          @change="sampleStatus = $event"
        >
          <template #trigger="{ isOpen, menuId, toggle }">
            <UiButton
              size="small"
              :status="sampleStatus"
              aria-haspopup="menu"
              :aria-expanded="isOpen"
              :aria-controls="menuId"
              @click="toggle"
            >
              {{ t(`readingStatus.${sampleStatus}`) }}
              <Icon name="tabler:chevron-down" size="14" aria-hidden="true" />
            </UiButton>
          </template>
        </LibraryStatusList>
      </div>
    </section>

    <section class="gallery__section">
      <h2>{{ t('gallery.home') }}</h2>
      <HomeVisitorHero :cover-urls="[]" />
      <HomeSectionHead
        :title="t('home.recent.title')"
        heading-id="gallery-section-head"
        :link="{ to: '/search', label: t('home.seeAll') }"
        :arrows="{
          previous: t('home.row.previous', { section: t('home.recent.title') }),
          next: t('home.row.next', { section: t('home.recent.title') }),
        }"
      />
      <HomeFeatured :works="sampleFeatured" />
      <HomeExplore :genres="sampleGenres" />
      <HomeRow
        data-testid="gallery-row"
        :title="t('home.topRated.title')"
        :link="{ to: '/search', label: t('home.seeAll') }"
      >
        <li v-for="(work, index) in sampleRated" :key="work.id">
          <WorkCard
            :work="work"
            :popularity="index === 0 ? { rank: 1, additions: 12, isRecent: true } : undefined"
            can-add
          />
        </li>
      </HomeRow>
      <HomeRow :title="t('home.continueReading.title')" kind="resume">
        <li><HomeResumeCard :item="sampleReading" /></li>
      </HomeRow>
      <HomeMissingWork />
    </section>

    <section class="gallery__section" data-testid="gallery-auth">
      <h2>{{ t('gallery.auth') }}</h2>
      <UiField
        id="gallery-handle"
        v-model="sampleHandle"
        :label="t('auth.handle.label')"
        :hint="t('auth.handle.hint')"
        :error="t('error.HANDLE_TAKEN')"
        prefix="@"
      />
      <UiRequiredLegend />
      <UiField
        id="gallery-required"
        v-model="sampleHandle"
        :label="t('auth.handle.label')"
        :input-attributes="{ required: true }"
      />
      <UiButton block variant="secondary" href="#">{{ t('gallery.wideLink') }}</UiButton>
      <div class="gallery__row">
        <UiButton variant="secondary" @click="signInOpen = true">
          {{ t('gallery.openSignIn') }}
        </UiButton>
        <UiButton variant="secondary" @click="isConfirmOpen = true">
          {{ t('gallery.openConfirm') }}
        </UiButton>
        <UiButton variant="secondary" @click="showErrorToast">
          {{ t('gallery.showToast') }}
        </UiButton>
        <UiButton variant="secondary" @click="showSuccessToast">
          {{ t('gallery.showSuccessToast') }}
        </UiButton>
        <UiButton variant="secondary" @click="showInfoToast">
          {{ t('gallery.showInfoToast') }}
        </UiButton>
      </div>
    </section>

    <section class="gallery__section" data-testid="gallery-namesakes">
      <h2>{{ t('gallery.namesakes') }}</h2>
      <AdminNamesakeNotice kind="publishers" :name="sampleNamesakeName" :lookup="sampleNamesakes">
        <UiField
          id="gallery-namesake"
          v-model="sampleNamesakeName"
          :label="t('admin.publisher.name')"
        />
      </AdminNamesakeNotice>
    </section>

    <section class="gallery__section" data-testid="gallery-skeletons">
      <h2>{{ t('gallery.skeletons') }}</h2>
      <UiPanel><WorkCardSkeleton /></UiPanel>
      <UiPanel class="gallery__skeleton-rows"><ListRowSkeleton /></UiPanel>
      <div class="gallery__skeleton-grid">
        <ListGridItemSkeleton v-for="slot in 3" :key="slot" />
      </div>
      <AdminRowsSkeleton kind="people" />
      <HomeBodySkeleton
        :featured-count="1"
        :popular-count="6"
        :recent-count="8"
        :top-rated-count="3"
      />
    </section>

    <UiStatePanel :title="t('gallery.emptyTitle')" :text="t('gallery.emptyText')" />
    <UiStatePanel tone="error" :title="t('errorPage.title')" :text="t('errorPage.text')" />
    <UiFormError>{{ t('error.HANDLE_TAKEN') }}</UiFormError>

    <UiModal v-model="isModalOpen" :title="t('action.add')" :close-label="t('action.close')">
      <p>{{ t('gallery.modalText') }}</p>
    </UiModal>

    <UiConfirm
      v-model="isConfirmOpen"
      :title="t('auth.handle.confirmCancel.title')"
      :text="t('auth.handle.confirmCancel.text')"
      :confirm-label="t('auth.handle.confirmCancel.confirm')"
      :cancel-label="t('auth.handle.confirmCancel.keep')"
      :close-label="t('action.close')"
    />

    <!-- The side menu, the tab bar and the logo bar surround this page itself. -->
    <section class="gallery__section" data-testid="gallery-shell">
      <h2>{{ t('gallery.shell') }}</h2>
      <div class="gallery__row">
        <LayoutLogo />
        <LayoutLanguageSwitcher />
      </div>
      <UiPanel>
        <SettingsRow icon="tabler:table" :label="t('nav.admin.records')" to="#" />
        <SettingsRow icon="tabler:send" :label="t('nav.mySubmissions')" disabled />
        <LayoutLanguageRow />
        <SettingsThemeRow />
        <AuthSignOutRow />
      </UiPanel>
    </section>
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

// `minmax(0, 1fr)`: a wide sample (the skeleton grid) never widens the page past a phone screen.
.gallery,
.gallery__section {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
}

.gallery__row,
.gallery__progress {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

.gallery__progress {
  align-items: flex-end;
  gap: var(--space-6);
}

// Reserves room for the open status menu, so it does not cover what follows.
.gallery__menu {
  min-height: 15rem;
}

.gallery__skeleton-rows {
  @include list-table-columns;
}

.gallery__skeleton-grid {
  @include list-grid-tracks;

  max-width: 480px;
}
</style>
