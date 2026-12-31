<script setup lang="ts">
import {
  activeFilters,
  activeQuery,
  clearQuery,
  changeSort,
  filterValueLabel,
  hasSearchText,
  parseSearchQuery,
  resetFilters,
  SEARCH_SORTS,
  setFilterValues,
  toApiQuery,
  toRouteQuery,
  toggleFilter,
  totalPages,
  type FilterKey,
  type SearchSort,
  type SearchState,
  type WorkFacets,
  type WorkPage,
} from '~/utils/search'

/** Catalogue page: the address carries the search, the filters, the sort and the page. */
definePageMeta({ topBar: false })

const route = useRoute()
const { t, te, locale } = useI18n()
const localePath = useLocalePath()
const api = useApi()
const { state: auth } = useAuth()

const state = computed(() => parseSearchQuery(route.query))
// Without text (or under 2 characters), the page lists the catalogue.
const query = computed(() => activeQuery(state.value))

/** Results and counts of one search. */
interface SearchData {
  works: WorkPage
  facets: WorkFacets
  /** Reader's status of these works, read with them so both appear together; `null` if that failed. */
  listed: number[] | null
}

/** Identifier of the current search: address and language. */
const searchKey = () => `${locale.value}|${route.fullPath}`

/** Reads which works of a page of results are in the reader's list (none for a visitor). */
const loadListed = (works: WorkPage) =>
  auth.value.status === 'authenticated'
    ? fetchListedWorkIds(
        api,
        works.items.map((work) => work.id),
      )
    : Promise.resolve<number[]>([])

/** Loads the results, which of them are in the list, and the facet counts, starting over if the search changed meanwhile. */
async function loadSearch(): Promise<SearchData> {
  const requested = searchKey()
  const current = state.value
  const [works, facets] = await Promise.all([
    api.request<WorkPage>('/works', {
      query: toApiQuery(current, { lang: locale.value, page: true }),
    }),
    api.request<WorkFacets>('/works/facets', {
      query: toApiQuery(current, { lang: locale.value }),
    }),
  ])
  // Search changed during the call (fast typing): start over for the latest one.
  if (searchKey() !== requested) return loadSearch()
  // Approximate list: the counts follow it.
  const [finalFacets, listed] = await Promise.all([
    works.approximate
      ? api.request<WorkFacets>('/works/facets', {
          query: { ...toApiQuery(current, { lang: locale.value }), match: 'any' },
        })
      : facets,
    loadListed(works),
  ])
  if (searchKey() !== requested) return loadSearch()
  return { works, facets: finalFacets, listed }
}

// The language is in the key and in the sources: changing language recreates the page, whereas
// a shared key kept the old handler (the list was no longer reloaded).
const { data, error, status, refresh } = await useAsyncData<SearchData>(
  `search-${locale.value}`,
  loadSearch,
  { watch: [() => route.fullPath, locale] },
)

const { listed, isSignedIn, isListLoaded, add } = useResultLibrary({
  loaded: () => data.value?.listed,
  workIds: () => data.value?.works.items.map((work) => work.id) ?? [],
  reload: () => void refresh(),
})

// noindex: a results page has no content of its own; search engines index the work pages.
useSeoMeta({
  title: () =>
    query.value === '' ? t('nav.catalogue') : t('search.titleWithQuery', { query: query.value }),
  robots: 'noindex, follow',
})

/** Applies new criteria in place of the history entry, so "Back" leaves the search. */
async function refine(next: SearchState): Promise<void> {
  await navigateTo({ path: localePath('/search'), query: toRouteQuery(next) }, { replace: true })
}

/** The cross of the search field also drops the searched text. */
function onFieldCleared() {
  if (state.value.q !== '') return refine(clearQuery(state.value))
}

const loading = computed(() => status.value === 'pending')
// A new search, filter, sort, page or language: placeholders stand in for the results (the count
// keeps its previous value). A retry of the same search keeps the results in place.
const isReplacingResults = useIsLoadingNewQuery(status, computed(searchKey), SKELETON_DELAY_MS)
/** One placeholder per result shown before the reload. */
const skeletonCards = computed(() =>
  skeletonCount(data.value?.works.items.length ?? 0, SKELETON_MAX_ROWS, SKELETON_ROWS),
)
const resultsList = ref<HTMLElement | null>(null)
const resultsMinHeight = useKeepHeightWhileLoading(resultsList, isReplacingResults)

const filtersOpen = ref(false)
const sheetFilters = useTemplateRef('sheetFilters')

// The sheet only exists on mobile: it closes when switching to desktop.
let desktopQuery: MediaQueryList | undefined
/** Closes the filter sheet when the screen becomes desktop-sized. */
function closeSheetOnDesktop(event: MediaQueryListEvent) {
  if (event.matches) filtersOpen.value = false
}

onMounted(() => {
  desktopQuery = window.matchMedia?.('(min-width: 768px)')
  desktopQuery?.addEventListener('change', closeSheetOnDesktop)
})
onBeforeUnmount(() => desktopQuery?.removeEventListener('change', closeSheetOnDesktop))

const pages = computed(() => totalPages(data.value?.works.total ?? 0, data.value?.works.pageSize))
const total = computed(() => data.value?.works.total ?? 0)

// A page beyond the last one: go to the last one.
watch(
  data,
  (loaded) => {
    const beyondLastPage =
      loaded !== undefined &&
      loaded.works.total > 0 &&
      loaded.works.items.length === 0 &&
      state.value.page > pages.value
    if (beyondLastPage) void refine({ ...state.value, page: pages.value })
  },
  { immediate: true },
)
/** Selected filter values, shown as removable chips. */
const chips = computed(() => activeFilters(state.value))

/** Translated label of a filter value. */
const labelOf = (key: FilterKey, code: string) => filterValueLabel(t, te, key, code)

/** Sort choices; relevance only exists with search text. */
const sortOptions = computed(() =>
  SEARCH_SORTS.filter((sort) => sort !== 'relevance' || hasSearchText(state.value.q)).map(
    (sort) => ({
      value: sort,
      label: t(`search.sort.${sort}`),
    }),
  ),
)

/** Applies a new sort. */
function onSortChange(value: string) {
  return refine(changeSort(state.value, value as SearchSort))
}

/** Address of a results page. */
function linkFor(page: number) {
  return { path: localePath('/search'), query: toRouteQuery({ ...state.value, page }) }
}

/** Nothing to filter and no filter to remove: no menus and no « Filters » button. */
const hasFilters = computed(() => total.value > 0 || chips.value.length > 0)
</script>

<template>
  <div class="search-page">
    <h1 class="search-page__title">{{ t('nav.catalogue') }}</h1>
    <LayoutSearchBox
      variant="hero"
      tall
      class="search-page__find"
      :placeholder="t('search.cataloguePlaceholder')"
      @clear="onFieldCleared"
    />

    <UiStatePanel
      v-if="error"
      tone="error"
      :title="t('errorPage.title')"
      :text="t('search.loadError')"
    >
      <UiButton variant="primary" data-testid="search-retry" @click="refresh()">
        {{ t('search.retry') }}
      </UiButton>
    </UiStatePanel>

    <template v-else-if="data">
      <!-- From 768 px: the menus and the chips of what is chosen. -->
      <div class="search-page__desktop-filters">
        <SearchFilterBar
          v-if="hasFilters"
          class="search-page__menus"
          :facets="data.facets"
          :filters="state.filters"
          @change="(key, values) => refine(setFilterValues(state, key, values))"
          @clear="refine(resetFilters(state))"
        />
        <ul v-if="query !== '' || chips.length > 0" class="search-page__chips">
          <li v-if="query !== ''" class="search-page__query-chip">
            <Icon name="tabler:search" size="14" aria-hidden="true" />
            <span class="search-page__chip-label">{{ query }}</span>
            <button
              type="button"
              class="search-page__query-remove"
              :aria-label="t('search.removeQuery', { query })"
              @click="refine(clearQuery(state))"
            >
              <Icon name="tabler:x" size="14" aria-hidden="true" />
            </button>
          </li>
          <li v-for="chip in chips" :key="`${chip.key}-${chip.code}`" class="search-page__chip">
            <span class="search-page__chip-label">{{ labelOf(chip.key, chip.code) }}</span>
            <button
              type="button"
              class="search-page__chip-remove"
              :aria-label="t('search.removeFilter', { label: labelOf(chip.key, chip.code) })"
              @click="refine(toggleFilter(state, chip.key, chip.code))"
            >
              <Icon name="tabler:x" size="14" aria-hidden="true" />
            </button>
          </li>
        </ul>
      </div>

      <section class="search-page__results" :aria-busy="loading">
        <!-- One row from 768 px (count, sort); two on a phone ('Filters' and sort, then count). -->
        <div class="search-page__toolbar">
          <button
            v-if="hasFilters"
            type="button"
            class="search-page__filters-button"
            :class="{ 'search-page__filters-button--set': chips.length > 0 }"
            @click="filtersOpen = true"
          >
            <Icon name="tabler:filter-2" size="18" aria-hidden="true" />
            {{ t('search.filters') }}
            <span v-if="chips.length > 0" class="search-page__filters-count">
              {{ chips.length }}
            </span>
          </button>
          <p class="search-page__count" aria-live="polite" data-testid="search-count">
            <b>{{ total }}</b> {{ t('search.works', total) }}
          </p>
          <UiSelect
            class="search-page__sort"
            boxed
            :model-value="state.sort"
            :options="sortOptions"
            :label="t('search.sortLabel')"
            trigger-test-id="search-sort"
            @update:model-value="onSortChange"
          />
        </div>
        <p
          v-if="data.works.approximate"
          class="search-page__approximate"
          data-testid="search-approximate"
        >
          {{ t('search.approximate') }}
        </p>

        <UiStatePanel
          v-if="!isReplacingResults && total === 0"
          :title="
            chips.length > 0 && query === ''
              ? t('search.noResultFilters')
              : t('search.noResultTitle')
          "
          :text="t('search.noResultText')"
          data-testid="search-empty"
        >
          <!-- Inactive until proposing a work exists. -->
          <UiButton variant="primary" disabled data-testid="search-propose">
            {{ t('nav.proposeWork') }}
          </UiButton>
        </UiStatePanel>

        <div v-else ref="resultsList" :style="{ minHeight: resultsMinHeight }">
          <!-- Hidden as a whole: empty list items would still be announced. -->
          <ul
            v-if="isReplacingResults"
            class="search-page__grid"
            aria-hidden="true"
            data-testid="search-skeleton"
          >
            <li v-for="slot in skeletonCards" :key="slot">
              <WorkCardSkeleton />
            </li>
          </ul>
          <ul v-else class="search-page__grid">
            <li v-for="work in data.works.items" :key="work.id" data-testid="search-result">
              <!-- No « + » until the list is read: a work already in it is never offered. -->
              <WorkCard
                :work="work"
                :can-add="isListLoaded && !(isSignedIn && listed.has(work.id))"
                dense
                show-language
                @add="add(work.id)"
              />
            </li>
          </ul>
        </div>
        <UiPagination
          v-if="total > 0 && !isReplacingResults"
          class="search-page__pagination"
          :page="state.page"
          :pages="pages"
          :link-for="linkFor"
        />
      </section>

      <!-- Mobile filter sheet. -->
      <UiModal
        v-model="filtersOpen"
        placement="bottom"
        :title="t('search.filters')"
        :close-label="t('search.close')"
      >
        <template #actions>
          <button
            type="button"
            class="search-page__sheet-collapse link-underlined"
            data-testid="sheet-collapse"
            @click="sheetFilters?.toggleAll()"
          >
            {{ sheetFilters?.anyOpen === false ? t('search.expandAll') : t('search.collapseAll') }}
          </button>
        </template>
        <SearchFilters
          ref="sheetFilters"
          :facets="data.facets"
          :filters="state.filters"
          @toggle="(key, code) => refine(toggleFilter(state, key, code))"
        />
        <template #footer>
          <UiButton
            variant="secondary"
            class="search-page__sheet-button"
            data-testid="sheet-reset"
            @click="refine(resetFilters(state))"
          >
            {{ t('search.clearFilters') }}
          </UiButton>
          <UiButton
            variant="primary"
            class="search-page__sheet-button"
            data-testid="sheet-apply"
            @click="filtersOpen = false"
          >
            {{ t('search.viewWorks', { count: total }, total) }}
          </UiButton>
        </template>
      </UiModal>
    </template>
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

.search-page__title {
  font-size: var(--title-page);
  line-height: 1;
}

.search-page__find {
  margin-top: 14px;
}

// Filters: a sheet on a phone, menus and chips from 768 px.
.search-page__desktop-filters {
  @media (max-width: 767px) {
    display: none;
  }
}

.search-page__menus {
  margin-top: var(--space-4);
}

.search-page__chips {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
  margin: 10px 0 0;
  padding: 0;
}

// The search text chip shares the filter chip's look; its own classes keep it out of the
// filter chips' selectors.
.search-page__chip,
.search-page__query-chip {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 34px;
  padding: 0 6px 0 var(--space-3);
  border-radius: var(--radius-choice);
  background: var(--accent-soft);
  color: var(--accent-strong);
  font-size: 0.88rem;
  font-weight: 650;
}

// Trimmed to the capital height, so the label is centred on the cross whatever the font
// (browsers without `text-box` keep the usual placement). Not the searched text: the trimmed
// box would cut its descenders.
.search-page__chip .search-page__chip-label {
  text-box: trim-both cap alphabetic;
}

.search-page__query-chip .search-page__chip-label {
  max-width: 22ch;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

// Only the cross is a button; its gesture area reaches 44 px with a finger only.
.search-page__chip-remove,
.search-page__query-remove {
  @include dismiss-button;
  @include finger-reach(12px);

  width: 20px;
  height: 20px;
  padding: 0;
}

.search-page__toolbar {
  display: grid;
  grid-template-areas:
    'filters sort'
    'count count';
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: var(--space-4) var(--space-2);
  margin: var(--space-3) 0 14px;

  @media (min-width: 768px) {
    grid-template-areas: 'count sort';
    grid-template-columns: minmax(0, 1fr) auto;
    margin-top: var(--space-4);
  }
}

// Phone only, as tall as the sort beside it.
.search-page__filters-button {
  grid-area: filters;
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: var(--touch);
  padding: 0 var(--space-3);
  font-weight: 600;
  cursor: pointer;

  @include filter-toggle;

  @media (min-width: 768px) {
    display: none;
  }
}

.search-page__filters-button--set {
  @include filter-toggle-selected;
}

.search-page__filters-count {
  @include muted-on-accent;

  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.search-page__count {
  grid-area: count;
  font-variant-numeric: tabular-nums;

  b {
    font-size: 1.05rem;
    font-weight: 750;
  }
}

.search-page__sort {
  grid-area: sort;
  justify-self: end;
}

.search-page__approximate {
  margin: 0 0 var(--space-3);
  color: var(--ink-2);
  font-size: 0.875rem;
}

.search-page__grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px 10px;
  margin: 0;
  padding: 0;

  @media (min-width: 768px) {
    grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
    gap: 28px 18px;
  }
}

.search-page__pagination {
  margin-top: 28px;
}

// Sheet footer: 'Clear' and 'See N works', the same width.
.search-page__sheet-button {
  flex: 1;
}

.search-page__sheet-collapse {
  min-height: var(--touch);
  margin-right: var(--space-2);
  padding: 0;
  border: 0;
  background: none;
  color: var(--ink);
  font-size: 0.9rem;
  font-weight: 650;
  cursor: pointer;
}
</style>
