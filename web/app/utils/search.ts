/** Search: API response types and pure logic of the results page. */
import {
  SEARCH_SORTS,
  WORK_STATUSES,
  WORK_TYPES,
  type FacetCount,
  type SearchSort,
  type WorkSearchParams,
} from '../contract/api'
import { foldAccents } from './work'

export { SEARCH_SORTS }
export type { FacetCount, SearchSort, WorkFacets, WorkPage, WorkSummary } from '../contract/api'

/** From this many genres, a filter offers a field to search them. */
const SEARCHABLE_GENRES_FROM = 7

/** Shortest search text sent to the API. */
export const MIN_QUERY_LENGTH = 2
/** Results per page. */
export const PAGE_SIZE = 20
/** Number of suggestions offered while typing. */
export const SUGGESTION_COUNT = 3

/**
 * Filter groups of the search, in the order shown: each one is a query parameter of the API
 * (checked by `satisfies`).
 */
export const FILTER_KEYS = [
  'format',
  'genre',
  'status',
  'originalLanguage',
  'type',
] as const satisfies readonly (keyof WorkSearchParams)[]

export type FilterKey = (typeof FILTER_KEYS)[number]

/** Several values per group (OR, except genres which are AND); groups combine together (AND). */
export type SearchFilters = Partial<Record<FilterKey, string[]>>

/** Maximum number of values in one filter group. */
export const MAX_FILTER_VALUES = 10

/** The API's default sort. */
const API_DEFAULT_SORT: SearchSort = 'relevance'

/** Whether the text is long enough to be sent as a search. */
export function hasSearchText(q: string): boolean {
  return q.length >= MIN_QUERY_LENGTH
}

/** With text: relevance; without: the catalogue, most recently added first. */
export function defaultSort(q: string): SearchSort {
  return hasSearchText(q) ? 'relevance' : 'recent'
}

/** The search page state kept in the address: text, page, sort and filters. */
export interface SearchState {
  q: string
  page: number
  sort: SearchSort
  filters: SearchFilters
}

const WORK_TYPE_CODES = new Set<string>(WORK_TYPES)
const WORK_STATUS_CODES = new Set<string>(WORK_STATUSES)
const GENRE_CODE = /^[a-z0-9]+(_[a-z0-9]+)*$/
const LANGUAGE_CODE = /^[a-z]{2,3}$/

/** Values the API accepts; anything else is ignored rather than causing a 400. */
const FILTER_VALIDATORS: Record<FilterKey, (value: string) => boolean> = {
  type: (value) => WORK_TYPE_CODES.has(value),
  status: (value) => WORK_STATUS_CODES.has(value),
  format: (value) => value.length <= 50 && GENRE_CODE.test(value),
  genre: (value) => value.length <= 50 && GENRE_CODE.test(value),
  originalLanguage: (value) => LANGUAGE_CODE.test(value),
}

/** First string of a query value (which may be repeated), empty when there is none. */
function firstString(value: unknown): string {
  const single = Array.isArray(value) ? value[0] : value
  return typeof single === 'string' ? single : ''
}

/** Collapses whitespace and keeps at most 100 characters (the API limit). */
export function normalizeQuery(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, 100)
}

/** A piece of a suggested text, and whether it is one of the typed words. */
export interface TextPart {
  text: string
  isHit: boolean
}

/** Lower case without accents, keeping one character for each character of the text. */
function toPlainCharacters(text: string): string {
  return [...text].map((character) => (foldAccents(character) || character).charAt(0)).join('')
}

/** `text` cut where the typed words start one of its words, ignoring case and accents. */
export function splitByQueryHits(text: string, query: string): TextPart[] {
  const characters = [...text]
  const plain = toPlainCharacters(text)
  const isHit = characters.map(() => false)
  for (const word of toPlainCharacters(normalizeQuery(query)).split(' ').filter(Boolean)) {
    for (let at = plain.indexOf(word); at !== -1; at = plain.indexOf(word, at + 1)) {
      // Any letter: « œ » or « ø » have no accent to fold and do not separate words.
      const isWordStart = at === 0 || !/[\p{L}\p{N}]/u.test(plain.charAt(at - 1))
      if (isWordStart) isHit.fill(true, at, at + word.length)
    }
  }
  return characters.reduce<TextPart[]>((parts, character, index) => {
    const last = parts.at(-1)
    if (last && last.isHit === isHit[index]) last.text += character
    else parts.push({ text: character, isHit: isHit[index] === true })
    return parts
  }, [])
}

/** Reads the search state from the address; invalid values are ignored. */
export function parseSearchQuery(query: Record<string, unknown>): SearchState {
  const filters: SearchFilters = {}
  for (const key of FILTER_KEYS) {
    // `status=ongoing,hiatus`: invalid values and duplicates are ignored.
    const values = [
      ...new Set(
        firstString(query[key])
          .split(',')
          .map((part) => part.trim()),
      ),
    ]
      .filter((value) => value !== '' && FILTER_VALIDATORS[key](value))
      .slice(0, MAX_FILTER_VALUES)
    if (values.length > 0) filters[key] = values
  }
  const page = Number.parseInt(firstString(query.page), 10)
  const q = normalizeQuery(firstString(query.q))
  const requested = SEARCH_SORTS.find((candidate) => candidate === firstString(query.sort))
  // No relevance sort without search text.
  const sort =
    requested === undefined || (requested === 'relevance' && !hasSearchText(q))
      ? defaultSort(q)
      : requested
  return {
    q,
    page: Number.isInteger(page) && page >= 1 && page <= 100_000 ? page : 1,
    sort,
    filters,
  }
}

/** Text sent to the API: empty if shorter than `MIN_QUERY_LENGTH` characters. */
export function activeQuery(state: SearchState): string {
  return hasSearchText(state.q) ? state.q : ''
}

/** Query string of the address: only what differs from the defaults. */
export function toRouteQuery(state: SearchState): Record<string, string> {
  const query: Record<string, string> = {}
  if (state.q !== '') query.q = state.q
  for (const key of FILTER_KEYS) {
    const values = state.filters[key]
    if (values !== undefined && values.length > 0) query[key] = values.join(',')
  }
  if (state.sort !== defaultSort(state.q)) query.sort = state.sort
  if (state.page > 1) query.page = String(state.page)
  return query
}

/** Parameters of the list (`page: true`) or of the facet counts (without language, page or sort). */
export function toApiQuery(
  state: SearchState,
  options: { lang: string; page?: boolean; pageSize?: number },
): Record<string, string | number> {
  const text = activeQuery(state)
  const query: Record<string, string | number> = {
    ...toRouteQuery({ ...state, q: text, page: 1, sort: defaultSort(text) }),
  }
  if (options.page) {
    query.lang = options.lang
    query.page = state.page
    query.pageSize = options.pageSize ?? PAGE_SIZE
    // Relevance is the API default: the sort is only sent when it differs.
    if (state.sort !== API_DEFAULT_SORT) query.sort = state.sort
  }
  return query
}

/** Every selected filter value as a (group, code) pair. */
export function activeFilters(state: SearchState): { key: FilterKey; code: string }[] {
  return FILTER_KEYS.flatMap((key) => (state.filters[key] ?? []).map((code) => ({ key, code })))
}

/** Replaces the values of a group and goes back to the first page; over 10 values, keeps them. */
export function setFilterValues(state: SearchState, key: FilterKey, values: string[]): SearchState {
  const { [key]: current = [], ...others } = state.filters
  const kept = values.length > MAX_FILTER_VALUES ? current : values
  const filters: SearchFilters = kept.length > 0 ? { ...others, [key]: kept } : others
  return { ...state, filters, page: 1 }
}

/** Adds the value to the group, or removes it if it was there. */
export function toggleFilter(state: SearchState, key: FilterKey, code: string): SearchState {
  const current = state.filters[key] ?? []
  const values = current.includes(code)
    ? current.filter((value) => value !== code)
    : [...current, code]
  return setFilterValues(state, key, values)
}

/** Clears every filter and goes back to the first page. */
export function resetFilters(state: SearchState): SearchState {
  return { ...state, filters: {}, page: 1 }
}

/** Clears the search text and goes back to the first page; the filters stay. */
export function clearQuery(state: SearchState): SearchState {
  // Relevance only exists with search text.
  const sort = state.sort === 'relevance' ? defaultSort('') : state.sort
  return { ...state, q: '', sort, page: 1 }
}

/** Changes the sort and goes back to the first page. */
export function changeSort(state: SearchState, sort: SearchSort): SearchState {
  return { ...state, sort, page: 1 }
}

/** The API's values plus the selected ones, even at zero (so they can be removed). */
export function filterOptions(facets: FacetCount[], selected: string[]): FacetCount[] {
  const missing = selected.filter((code) => !facets.some((facet) => facet.code === code))
  return missing.length === 0 ? facets : [...facets, ...missing.map((code) => ({ code, count: 0 }))]
}

type Translate = (key: string) => string
type HasTranslation = (key: string) => boolean

/** The code's translation if it exists, otherwise the code itself. */
export function translatedCode(
  translate: Translate,
  hasTranslation: HasTranslation,
  prefix: string,
  code: string,
): string {
  const key = `${prefix}.${code}`
  return hasTranslation(key) ? translate(key) : code
}

/** Translation key prefix of the values of each filter group. */
const FILTER_VALUE_PREFIX: Record<FilterKey, string> = {
  type: 'workType',
  status: 'workStatus',
  format: 'genre',
  genre: 'genre',
  originalLanguage: 'language',
}

/** Label of a filter value; a language without a translation is shown in capitals. */
export function filterValueLabel(
  translate: Translate,
  hasTranslation: HasTranslation,
  key: FilterKey,
  code: string,
): string {
  const label = translatedCode(translate, hasTranslation, FILTER_VALUE_PREFIX[key], code)
  return key === 'originalLanguage' && label === code ? code.toUpperCase() : label
}

/** The values a filter group offers, each with its label. */
export function labelledOptions(
  translate: Translate,
  hasTranslation: HasTranslation,
  key: FilterKey,
  facets: FacetCount[],
  selected: string[],
): (FacetCount & { label: string; disabled: boolean })[] {
  // A full group takes no other value: one chosen then would not be applied.
  const isFull = selected.length >= MAX_FILTER_VALUES
  return filterOptions(facets, selected).map((facet) => ({
    ...facet,
    label: filterValueLabel(translate, hasTranslation, key, facet.code),
    disabled: isFull && !selected.includes(facet.code),
  }))
}

/** True when a group is long enough to be searched: the genres only. */
export function isSearchableFilter(key: FilterKey, optionCount: number): boolean {
  return key === 'genre' && optionCount >= SEARCHABLE_GENRES_FROM
}

/** An entry of the pagination bar: a page number or a gap ("…"). */
export type PageItem = number | 'gap'

/** First, last and neighbours of the current page, with gaps between. */
export function pageItems(current: number, totalPages: number): PageItem[] {
  const wanted = new Set([1, totalPages, current - 1, current, current + 1])
  const pages = [...wanted].filter((page) => page >= 1 && page <= totalPages).sort((a, b) => a - b)
  const items: PageItem[] = []
  for (const page of pages) {
    const previous = items.at(-1)
    if (typeof previous === 'number' && page - previous > 1) items.push('gap')
    items.push(page)
  }
  return items
}

/** Number of pages for a total, at least one. */
export function totalPages(total: number, pageSize: number = PAGE_SIZE): number {
  return Math.max(1, Math.ceil(total / pageSize))
}
