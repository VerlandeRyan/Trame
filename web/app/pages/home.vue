<script setup lang="ts">
import {
  CONTINUE_READING_SIZE,
  SHELF_SIZE,
  rowWorks,
  type FeaturedWork,
  type Popularity,
  type PopularList,
  type PopularWork,
  type RatedWork,
} from '~/utils/home'
import { countEntriesOfAllStatuses, type ListedEntry, type ListPage } from '~/utils/reading-list'
import type { SearchSort, WorkPage } from '~/utils/search'
import { coverUrl } from '~/utils/work'

/**
 * Home page. A visitor gets the wall of covers and the search; a member the summary of their list
 * and the works to pick up. Then the featured, popular, recent and top rated works.
 */
// `path: '/'` makes this file the root. `fullWidth`: the wall of covers runs from edge to edge.
definePageMeta({ path: '/', fullWidth: true })

const { t, locale } = useI18n()
const localePath = useLocalePath()
const api = useApi()

/** A member's works in progress and what their list counts. */
interface ContinueReadingData {
  items: ListedEntry[]
  readingCount: number
  plannedCount: number
  /** No work at all, every status together. */
  isReadingListEmpty: boolean
}

/** Everything the home page loads. */
interface HomeData {
  featured: FeaturedWork[]
  popular: PopularList
  recent: WorkPage['items']
  topRated: RatedWork[]
  continueReading: ContinueReadingData | null
  /** Works of the rows already in the member's list; `null` for a visitor or if that read failed. */
  listedIds: number[] | null
}

// Only a signed-in member gets a personalised home (`pending`: handle not chosen yet).
const auth = useAuth()
const member = computed(() =>
  auth.state.value.status === 'authenticated' ? auth.state.value.user : null,
)

/** A block whose call fails is hidden: an outage does not break the home page. */
async function loadOrFallback<T>(request: Promise<T>, fallback: T): Promise<T> {
  try {
    return await request
  } catch {
    return fallback
  }
}

/** Loads the member's works in progress; an outage leaves the row absent (`null`), not mistaken for an empty list. */
async function loadContinueReading(lang: string): Promise<ContinueReadingData | null> {
  if (!member.value) return null
  return loadOrFallback<ContinueReadingData | null>(
    api
      .request<ListPage>('/me/entries', {
        query: { lang, status: 'reading', sort: 'updated', pageSize: CONTINUE_READING_SIZE },
      })
      .then((page) => ({
        items: page.items,
        readingCount: page.statusCounts.reading ?? 0,
        plannedCount: page.statusCounts.plan_to_read ?? 0,
        isReadingListEmpty: countEntriesOfAllStatuses(page.statusCounts) === 0,
      })),
    null,
  )
}

/** Loads the three rows of covers, then which of their works the member already has. */
async function loadRows(lang: string) {
  const [popular, recent, topRated] = await Promise.all([
    loadOrFallback(api.request<PopularList>('/works/popular', { query: { lang } }), {
      isRecent: true,
      items: [],
    }),
    loadOrFallback(
      api.request<WorkPage>('/works', { query: { lang, sort: 'recent', pageSize: SHELF_SIZE } }),
      { items: [], page: 1, pageSize: SHELF_SIZE, total: 0, approximate: false },
    ),
    loadOrFallback(api.request<{ items: RatedWork[] }>('/works/top-rated', { query: { lang } }), {
      items: [],
    }),
  ])
  const works = rowWorks(popular, recent.items, topRated.items)
  const ids = [...new Set(works.map((work) => work.id))]
  return {
    popular,
    recent: recent.items,
    topRated: topRated.items,
    listedIds: member.value ? await fetchListedWorkIds(api, ids) : null,
  }
}

/** Loads every home block in parallel. */
async function loadHomeBlocks(): Promise<HomeData> {
  const lang = locale.value
  const [featured, rowData, continueReading] = await Promise.all([
    loadOrFallback(api.request<{ items: FeaturedWork[] }>('/works/featured', { query: { lang } }), {
      items: [],
    }),
    loadRows(lang),
    loadContinueReading(lang),
  ])
  return { featured: featured.items, ...rowData, continueReading }
}

/** Cache key of the home blocks: they depend on the language and on being signed in. */
const homeKey = () => `home-${locale.value}-${member.value ? 'member' : 'visitor'}`
const { data, status, refresh } = await useAsyncData<HomeData>(homeKey, loadHomeBlocks, {
  watch: [locale, member],
})
/** A new language or session is loading: placeholders stand in for the featured work and rows. */
const isReloadingBlocks = useIsLoadingNewQuery(status, computed(homeKey), SKELETON_DELAY_MS)

/** A card of a row: a popular one also has its place and its additions. */
interface RowCard {
  work: WorkPage['items'][number]
  popularity?: Popularity
}
/** Cards of a row without ranking. */
const plainCards = (works: WorkPage['items']): RowCard[] => works.map((work) => ({ work }))
/** Cards of the popular row, ranked in the order received. */
const popularCards = ({ items, isRecent }: PopularList): RowCard[] =>
  items.map((work: PopularWork, index) => ({
    work,
    popularity: { rank: index + 1, additions: work.additions, isRecent },
  }))

/** A row of covers, with « Tout voir » to the catalogue sorted the same way. */
function coverRow(testId: string, title: string, sort: SearchSort, cards: RowCard[]) {
  const link = {
    to: { path: localePath('/search'), query: { sort } },
    label: t('home.seeAll'),
    name: t('home.seeAllOf', { section: title }),
  }
  return { testId, title, cards, link }
}

/** The rows of covers, those without any work left out. */
const rows = computed(() =>
  [
    coverRow(
      'home-popular',
      t(data.value?.popular.isRecent ? 'home.popular.titleRecent' : 'home.popular.title'),
      'popular',
      data.value ? popularCards(data.value.popular) : [],
    ),
    coverRow('home-recent', t('home.recent.title'), 'recent', plainCards(data.value?.recent ?? [])),
    coverRow(
      'home-top-rated',
      t('home.topRated.title'),
      'rating',
      plainCards(data.value?.topRated ?? []),
    ),
  ].filter((row) => row.cards.length > 0),
)

/** Covers of the visitor's wall: every one the page already has, once. */
const wallCovers = computed(() => {
  if (!data.value) return []
  const { featured, popular, recent, topRated } = data.value
  const works = [...featured, ...rowWorks(popular, recent, topRated)]
  const urls = works.map((work) => coverUrl(work.coverPath)).filter((url) => url !== undefined)
  return [...new Set(urls)]
})

const { listed, isListLoaded, add } = useResultLibrary({
  loaded: () => data.value?.listedIds,
  workIds: () => rows.value.flatMap((row) => row.cards.map(({ work }) => work.id)),
  reload: () => void refresh(),
})

/** Works added from this page since the list was read: each one now waits its turn. */
const addedCount = computed(() => {
  const loaded = data.value?.listedIds
  if (!loaded) return 0
  return [...listed.value].filter((id) => !loaded.includes(id)).length
})
const continueReading = computed(() => data.value?.continueReading ?? null)
const isReadingListEmpty = computed(
  () => continueReading.value?.isReadingListEmpty === true && addedCount.value === 0,
)

const greeting = computed(() =>
  t(isReadingListEmpty.value ? 'home.empty.title' : 'home.member.welcomeBack', {
    handle: member.value?.handle,
  }),
)
/** "4 lectures en cours, 2 qui attendent leur tour.", or a plain question if the list was not read. */
const summary = computed(() => {
  if (isReadingListEmpty.value) return t('home.empty.text')
  const list = continueReading.value
  if (!list) return t('home.member.subtitle')
  const parts = [t('home.member.reading', list.readingCount)]
  const plannedCount = list.plannedCount + addedCount.value
  if (plannedCount > 0) parts.push(t('home.member.planned', plannedCount))
  return `${parts.join(', ')}.`
})

useHead({ title: () => t('app.name') })
</script>

<template>
  <div class="home">
    <HomeVisitorHero v-if="!member" :cover-urls="wallCovers" />

    <div class="home__content">
      <template v-if="member">
        <LayoutSearchBox
          variant="hero"
          :placeholder="t('home.searchPlaceholder')"
          class="home__search"
        />
        <header class="home__hello" :data-testid="isReadingListEmpty ? 'home-empty' : undefined">
          <h1 class="home__title" data-testid="home-title">{{ greeting }}</h1>
          <p class="home__summary" data-testid="home-intro">{{ summary }}</p>
        </header>
      </template>

      <div class="home__body" :aria-busy="isReloadingBlocks">
        <HomeContinueReading
          v-if="continueReading && !isReadingListEmpty"
          :entries="continueReading.items"
          :is-loading="isReloadingBlocks"
        />

        <HomeBodySkeleton
          v-if="isReloadingBlocks"
          :featured-count="data?.featured.length ?? 0"
          :popular-count="data?.popular.items.length ?? 0"
          :recent-count="data?.recent.length ?? 0"
          :top-rated-count="data?.topRated.length ?? 0"
        />

        <template v-else>
          <HomeFeatured v-if="data?.featured.length" :works="data.featured" />

          <HomeRow
            v-for="row in rows"
            :key="row.testId"
            :title="row.title"
            :link="row.link"
            :data-testid="row.testId"
          >
            <li v-for="card in row.cards" :key="card.work.id" data-testid="shelf-work">
              <WorkCard
                :work="card.work"
                :popularity="card.popularity"
                :can-add="isListLoaded && !listed.has(card.work.id)"
                @add="add(card.work.id)"
              />
            </li>
          </HomeRow>
        </template>

        <HomeMissingWork class="home__missing" />
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
// Cancel `<main>`'s margins so the wall reaches the edges; the content below sets them again.
.home {
  margin: calc(-1 * var(--main-pad-top)) calc(-1 * var(--main-pad-x))
    calc(-1 * var(--main-pad-bottom));
  --rule-gap: 14px;
}

.home__content {
  max-width: calc(var(--content-max) + 2 * var(--gutter));
  margin: 0 auto;
  padding: var(--main-pad-top) var(--gutter) var(--main-pad-bottom);

  // Under the visitor's plate, whose shadow needs room.
  .visitor-hero + & {
    padding-top: 30px;
  }
}

// The member's search: wide screens only, where no catalogue tab is in thumb's reach.
.home__search {
  display: none;

  @media (min-width: 1024px) {
    display: block;
    margin: -14px 0 26px;
  }
}

.home__hello {
  margin-bottom: 18px;
}

.home__title {
  font-size: var(--title-page);
  line-height: 1;
  // A 30-character handle has no break point: without this it overflows the screen.
  overflow-wrap: anywhere;
}

.home__summary {
  margin-top: 4px;
  color: var(--ink-2);
}

.home__body {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 30px;

  @media (min-width: 1024px) {
    gap: 44px;
  }
}

// A little more air than between two rows.
.home__missing {
  margin-top: 10px;

  @media (min-width: 1024px) {
    margin-top: var(--space-2);
  }
}
</style>
