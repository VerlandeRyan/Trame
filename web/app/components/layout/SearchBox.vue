<script setup lang="ts">
import {
  MIN_QUERY_LENGTH,
  SUGGESTION_COUNT,
  normalizeQuery,
  splitByQueryHits,
  translatedCode,
  type TextPart,
  type WorkPage,
} from '~/utils/search'
import { authorLine, coverUrl, workSlug } from '~/utils/work'

/** Pause after the last keystroke before suggestions are requested. */
const DEBOUNCE_MS = 200

/**
 * Search box with suggestions, an ARIA combobox: focus stays in the field, the active suggestion
 * is announced. `hero`: large home field, with its own help text; `tall`: the catalogue's, 54 px.
 */
const props = withDefaults(
  defineProps<{ variant?: 'header' | 'hero'; tall?: boolean; placeholder?: string }>(),
  { variant: 'header', tall: false, placeholder: undefined },
)
/** `clear`: the reader emptied the search (cross, or an empty field submitted). */
const emit = defineEmits<{ clear: [] }>()

const { t, te, locale } = useI18n()
const localePath = useLocalePath()
const route = useRoute()
const api = useApi()
const uid = useId()
const listboxId = `${uid}-listbox`
const inputId = `${uid}-input`

const query = ref(typeof route.query.q === 'string' ? route.query.q : '')
const suggestions = ref<WorkPage | null>(null)
const open = ref(false)
const activeIndex = ref(-1)
const root = ref<HTMLElement | null>(null)
/** The suggestions are late: placeholders stand in for them. */
const isLoading = ref(false)

let timer: ReturnType<typeof setTimeout> | undefined
let loadingTimer: ReturnType<typeof setTimeout> | undefined
// Only the latest request counts.
let latestRequest = 0
// Avoids repeating a request already made or running when the menu reopens.
let loadedFor = ''
let pendingFor = ''

const items = computed(() => suggestions.value?.items ?? [])
const total = computed(() => suggestions.value?.total ?? 0)
// +1: the "See the N results" row.
const optionCount = computed(() => items.value.length + 1)
const expanded = computed(() => open.value && items.value.length > 0)
/** The answer is in and holds no work: the panel says so, without any option. */
const hasNoResult = computed(
  () => open.value && suggestions.value !== null && items.value.length === 0,
)
/** Text the shown suggestions answer. */
const answeredText = ref('')
const noResultText = computed(() => t('search.noSuggestion', { query: answeredText.value }))
const announcement = computed(() => {
  if (expanded.value) return t('search.suggestionCount', items.value.length)
  return hasNoResult.value ? noResultText.value : ''
})
const activeId = computed(() =>
  expanded.value && activeIndex.value >= 0 ? `${uid}-option-${activeIndex.value}` : undefined,
)

/** Closes the suggestions and clears the active one. */
function close() {
  open.value = false
  activeIndex.value = -1
  stopLoading()
}

/** Localised address of a work page. */
function workPath(id: number, title: string) {
  return localePath(`/work/${workSlug(id, title)}`)
}

/** Address of the full results for the typed text. */
function resultsPath() {
  return { path: localePath('/search'), query: { q: normalizeQuery(query.value) } }
}

/** "Manga · Author A", the typed words marked in the authors' names. */
function summaryParts(work: WorkPage['items'][number]): TextPart[] {
  const formats = work.formats.map((code) => translatedCode(t, te, 'genre', code)).join(' · ')
  /** True when the typed words start a word of the name. */
  const isSearched = (name: string) =>
    splitByQueryHits(name, answeredText.value).some((part) => part.isHit)
  const authors = authorLine(work.authors, t('work.collective'), isSearched)
  if (!authors) return [{ text: formats, isHit: false }]
  const lead = formats ? [{ text: `${formats} · `, isHit: false }] : []
  return [...lead, ...splitByQueryHits(authors, answeredText.value)]
}

/** Requests the suggestions for the text and opens them, unless a newer request started. */
async function load(text: string) {
  const request = ++latestRequest
  pendingFor = text
  // A fast answer never shows the placeholders.
  clearTimeout(loadingTimer)
  loadingTimer = setTimeout(() => (isLoading.value = true), SKELETON_DELAY_MS)
  try {
    const page = await api.request<WorkPage>('/works', {
      query: { q: text, lang: locale.value, pageSize: SUGGESTION_COUNT },
    })
    if (request !== latestRequest) return
    suggestions.value = page
    answeredText.value = text
    loadedFor = text
    activeIndex.value = -1
    open.value = true
  } catch {
    // Suggestions are optional: Enter always leads to the results.
    if (request === latestRequest) close()
  } finally {
    if (request === latestRequest) {
      pendingFor = ''
      stopLoading()
    }
  }
}

/** Drops the placeholders and the timer that would show them. */
function stopLoading() {
  clearTimeout(loadingTimer)
  isLoading.value = false
}

/** Requests suggestions after a pause in typing; text that is too short clears them. */
function onInput() {
  clearTimeout(timer)
  const text = normalizeQuery(query.value)
  if (text.length < MIN_QUERY_LENGTH) {
    latestRequest++
    suggestions.value = null
    loadedFor = ''
    pendingFor = ''
    close()
    return
  }
  timer = setTimeout(() => void load(text), DEBOUNCE_MS)
}

/** Reopens the suggestions on focus, reloading them only if needed. */
function reopen() {
  const text = normalizeQuery(query.value)
  if (text.length < MIN_QUERY_LENGTH || open.value || pendingFor === text) return
  clearTimeout(timer)
  if (loadedFor === text) open.value = true
  else void load(text)
}

/** Moves the active suggestion up or down, wrapping around. */
function move(step: 1 | -1) {
  if (!expanded.value) {
    if (items.value.length > 0) open.value = true
    return
  }
  const from = activeIndex.value === -1 && step === -1 ? 0 : activeIndex.value
  activeIndex.value = (from + step + optionCount.value) % optionCount.value
}

// Escape does not clear the field (Chrome's behaviour); with the menu closed, the event bubbles up to the header.
/** Closes the open suggestions on Escape. */
function onEscape(event: KeyboardEvent) {
  if (!expanded.value && !hasNoResult.value && !isLoading.value) return
  event.preventDefault()
  close()
}

/** Opens the active suggestion, or the full results for the typed text. */
async function submit() {
  clearTimeout(timer)
  const chosen = expanded.value ? activeIndex.value : -1
  close()
  const work = items.value[chosen]
  if (work) {
    await navigateTo(workPath(work.id, work.title))
    return
  }
  const text = normalizeQuery(query.value)
  if (text.length >= MIN_QUERY_LENGTH) await navigateTo(resultsPath())
  else if (text === '') emit('clear')
}

/** Closes the suggestions on a press outside the box. */
function onPointerDown(event: PointerEvent) {
  if (root.value && !root.value.contains(event.target as Node)) close()
}

const input = ref<HTMLInputElement | null>(null)

/** Empties the field, drops the suggestions and gives the focus back to the field. */
function clear() {
  query.value = ''
  onInput()
  input.value?.focus()
  emit('clear')
}

onMounted(() => document.addEventListener('pointerdown', onPointerDown))
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onPointerDown)
  clearTimeout(timer)
  clearTimeout(loadingTimer)
})
watch(
  () => route.fullPath,
  () => {
    close()
    query.value = typeof route.query.q === 'string' ? route.query.q : ''
  },
)
</script>

<template>
  <div
    ref="root"
    class="search-box"
    :class="[`search-box--${props.variant}`, props.tall && 'search-box--tall']"
  >
    <form class="search-box__form" role="search" @submit.prevent="submit">
      <Icon
        name="tabler:search"
        :size="props.tall ? 20 : 16"
        aria-hidden="true"
        class="search-box__icon"
      />
      <label :for="inputId" class="search-box__label">{{ t('search.label') }}</label>
      <input
        :id="inputId"
        ref="input"
        v-model="query"
        type="search"
        class="search-box__input"
        :class="{ 'search-box__input--filled': query !== '' }"
        role="combobox"
        autocomplete="off"
        enterkeyhint="search"
        maxlength="100"
        :placeholder="props.placeholder ?? t('nav.searchPlaceholder')"
        aria-autocomplete="list"
        :aria-expanded="expanded"
        :aria-controls="isLoading ? undefined : listboxId"
        :aria-activedescendant="activeId"
        data-testid="search-input"
        @input="onInput"
        @focus="reopen"
        @click="reopen"
        @keydown.down.prevent="move(1)"
        @keydown.up.prevent="move(-1)"
        @keydown.esc="onEscape"
      />
      <button
        v-if="query !== ''"
        type="button"
        class="search-box__clear"
        :aria-label="t('action.clearField')"
        data-testid="search-clear"
        @click="clear"
      >
        <Icon name="tabler:x" aria-hidden="true" />
      </button>
    </form>

    <div
      v-show="expanded || hasNoResult || isLoading"
      class="search-box__menu"
      :aria-busy="isLoading"
      data-testid="search-suggestions"
    >
      <p v-if="hasNoResult && !isLoading" class="search-box__empty">{{ noResultText }}</p>
      <p v-else-if="suggestions?.approximate && !isLoading" class="search-box__note">
        {{ t('search.approximate') }}
      </p>
      <ul
        v-show="expanded || isLoading"
        :id="listboxId"
        class="search-box__list"
        :role="isLoading ? undefined : 'listbox'"
        :aria-label="t('search.suggestions')"
      >
        <template v-if="isLoading">
          <li
            v-for="slot in SUGGESTION_COUNT"
            :key="slot"
            class="search-box__option"
            aria-hidden="true"
            data-testid="search-suggestions-skeleton"
          >
            <UiSkeleton shape="cover" size="xs" />
            <span class="search-box__text">
              <UiSkeleton class="search-box__skeleton-title" />
              <UiSkeleton class="search-box__skeleton-meta" />
            </span>
          </li>
          <li class="search-box__option search-box__option--all" aria-hidden="true">
            <UiSkeleton class="search-box__skeleton-all" />
          </li>
        </template>
        <li
          v-for="(work, index) in items"
          v-else
          :id="`${uid}-option-${index}`"
          :key="work.id"
          role="option"
          class="search-box__option"
          :class="{ 'search-box__option--active': index === activeIndex }"
          :aria-selected="index === activeIndex"
          @mouseenter="activeIndex = index"
          @click="navigateTo(workPath(work.id, work.title))"
        >
          <WorkCover :url="coverUrl(work.coverPath)" size="xs" />
          <span class="search-box__text">
            <span class="search-box__title">
              <WorkLanguageTag :language="work.originalLanguage" />
              <!-- `v-text`: no space may slip between the pieces of a word. -->
              <template
                v-for="(part, position) in splitByQueryHits(work.title, answeredText)"
                :key="position"
              >
                <strong v-if="part.isHit" v-text="part.text" />
                <span v-else v-text="part.text" />
              </template>
            </span>
            <span class="search-box__meta">
              <template v-for="(part, position) in summaryParts(work)" :key="position">
                <strong v-if="part.isHit" v-text="part.text" />
                <span v-else v-text="part.text" />
              </template>
            </span>
          </span>
        </li>
        <li
          v-if="!isLoading && items.length"
          :id="`${uid}-option-${items.length}`"
          role="option"
          class="search-box__option search-box__option--all"
          :class="{ 'search-box__option--active': activeIndex === items.length }"
          :aria-selected="activeIndex === items.length"
          data-testid="search-see-all"
          @mouseenter="activeIndex = items.length"
          @click="navigateTo(resultsPath())"
        >
          {{ t('search.seeAll', { count: total }, total) }}
          <Icon name="tabler:chevron-right" size="18" aria-hidden="true" />
        </li>
      </ul>
    </div>
    <output class="search-box__status" aria-live="polite">{{ announcement }}</output>
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

.search-box {
  position: relative;
  min-width: 0;
}

.search-box__form {
  position: relative;
  display: flex;
  align-items: center;
}

.search-box__icon {
  position: absolute;
  left: 12px;
  color: var(--color-ink-soft);
  pointer-events: none;
}

// Fixed widths: the text cell shrinks to its content, which has none here.
.search-box__skeleton-title {
  width: 9rem;
  max-width: 100%;
  height: 1rem;
  margin-bottom: 8px;
}

.search-box__skeleton-meta {
  width: 14rem;
  max-width: 100%;
  height: 0.8125rem;
}

.search-box__skeleton-all {
  width: 8rem;
  height: 1rem;
}

// Label reserved for screen readers; the help text is the placeholder.
.search-box__label,
.search-box__status {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

// The cross is ours: the browser's own one cannot be styled like the other crosses. It sits 4 px
// inside the frame (3 px border), centred on the field.
.search-box__clear {
  @include frame-dismiss-button;

  position: absolute;
  inset-block: 0;
  right: 7px;
  margin: auto 0;
  font-size: 16px;
}

.search-box__input::-webkit-search-cancel-button {
  display: none;
}

// 16 px on mobile: below that, Safari iOS zooms on focus.
.search-box__input {
  width: 100%;
  min-height: var(--touch);
  padding: 0 12px 0 34px;
  border: var(--border);
  border-radius: var(--radius);
  background: var(--color-surface);
  color: var(--color-ink);
  font-size: 1rem;

  @media (min-width: 768px) {
    min-height: 0;
    padding: 9px 12px 9px 34px;
    font-size: 0.9375rem;
  }
}

// Home: a taller field with a light outline; 16 px text (Safari iOS zoom).
.search-box--hero {
  .search-box__icon {
    left: 16px;
    color: var(--ink-3);
  }

  .search-box__input {
    min-height: 0;
    height: 52px;
    padding: 0 16px 0 42px;
    border: 0;
    border-radius: 14px;
    background: var(--surface);
    box-shadow: var(--outline);
    font-size: 1rem;

    @media (min-width: 1024px) {
      font-size: 1.05rem;
    }
  }
}

.search-box--hero.search-box--tall {
  .search-box__icon {
    left: 12px;
  }

  .search-box__input {
    height: 54px;
    padding-left: 40px;
    font-size: 1.05rem;
  }
}

// Room for the cross, only while it is shown (the placeholder keeps its full width otherwise).
.search-box__input--filled {
  padding-right: 44px;
}

.search-box--hero .search-box__input--filled {
  padding-right: 46px;
}

// Mobile header: the close button next to the field already ends the search, so no second cross.
.search-box--header {
  @media (max-width: 767px) {
    .search-box__clear {
      display: none;
    }

    .search-box__input--filled {
      padding-right: 12px;
    }
  }
}

// A panel of its own, just under the field.
.search-box__menu {
  position: absolute;
  inset: calc(100% + 6px) 0 auto;
  z-index: 20;
  overflow: hidden;
  border-radius: var(--radius-control);
  background: var(--surface);
  box-shadow: var(--menu-shadow);

  @include menu-open-animation;

  // Narrow field: the list overflows to the right so titles can breathe; wide field: it
  // keeps its width.
  @media (min-width: 768px) {
    right: auto;
    width: max(100%, 22rem);
  }
}

.search-box__note {
  padding: 12px 16px 4px;
  color: var(--ink-2);
  font-size: 0.88rem;
}

.search-box__empty {
  padding: 16px;
  color: var(--ink-2);
}

.search-box__list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.search-box__option {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 64px;
  padding: 8px 16px;
  color: var(--ink);
  cursor: pointer;
}

.search-box__option--all {
  justify-content: space-between;
  min-height: 48px;
  padding-block: 0;
  border-top: 1px solid var(--line);
  font-weight: 650;
}

.search-box__option--active {
  background: var(--sunk);
  box-shadow: inset 3px 0 0 var(--ink);
}

.search-box__text {
  display: grid;
  min-width: 0;
}

.search-box__title,
.search-box__meta {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;

  strong {
    color: var(--ink);
    font-weight: 800;
  }
}

.search-box__title {
  font-weight: 500;
}

.search-box__meta {
  color: var(--ink-2);
  font-size: 0.88rem;
}
</style>
