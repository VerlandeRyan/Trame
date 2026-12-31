<script setup lang="ts">
/**
 * Titled row of the home page whose items scroll sideways: a swipe on touch screens, two arrows on
 * wide screens, each greyed out when there is nothing left on its side.
 */
import type { SectionLink } from '~/utils/home'

defineProps<{
  title: string
  link?: SectionLink
  /** Kind of items: it sets their width. */
  kind?: 'covers' | 'resume'
}>()

/** Part of the visible width one press of an arrow scrolls. */
const SCROLL_RATIO = 0.8

const { t } = useI18n()
const headingId = `${useId()}-heading`
const list = ref<HTMLElement | null>(null)
/** `null` until the browser has measured the row. */
const isAtStart = ref<boolean | null>(null)
const isAtEnd = ref(false)

/** Whether the row is scrolled to its start, to its end, or both when the items all fit. */
function measure() {
  const element = list.value
  if (!element) return
  // A scrolled position may stop a fraction of a pixel short of the end.
  isAtStart.value = element.scrollLeft < 1
  isAtEnd.value = element.scrollWidth - element.clientWidth - element.scrollLeft < 1
}

/** Scrolls towards the previous (-1) or next (1) items. */
function scroll(step: 1 | -1) {
  const element = list.value
  element?.scrollBy({ left: step * element.clientWidth * SCROLL_RATIO })
}

onMounted(() => {
  measure()
  window.addEventListener('resize', measure)
})
onUpdated(measure)
onBeforeUnmount(() => window.removeEventListener('resize', measure))
</script>

<template>
  <section class="home-row" :aria-labelledby="headingId">
    <HomeSectionHead
      :title="title"
      :heading-id="headingId"
      :link="link"
      :arrows="
        isAtStart === null
          ? undefined
          : {
              previous: t('home.row.previous', { section: title }),
              next: t('home.row.next', { section: title }),
              isAtStart,
              isAtEnd,
            }
      "
      :are-arrows-pending="isAtStart === null"
      @previous="scroll(-1)"
      @next="scroll(1)"
    />
    <ul
      ref="list"
      class="home-row__list"
      :class="{ 'home-row__list--resume': kind === 'resume' }"
      @scroll.passive="measure"
    >
      <slot />
    </ul>
  </section>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

.home-row {
  min-width: 0;
}

// The list bleeds to the screen's edge under 1024 px; its padding leaves room for the shadows and
// focus outlines that scrolling would otherwise clip.
.home-row__list {
  @include home-row-tracks;

  margin: 0 calc(-1 * var(--gutter)) 0 -5px;
  padding: 4px var(--gutter) var(--space-2) 5px;
  overflow-x: auto;
  scroll-padding-left: 5px;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;

  @media (prefers-reduced-motion: no-preference) {
    scroll-behavior: smooth;
  }

  @media (min-width: 1024px) {
    margin-right: -5px;
    padding-right: 5px;
  }

  > :deep(li) {
    min-width: 0;
    scroll-snap-align: start;
  }
}

.home-row__list--resume {
  @include home-resume-tracks;
}
</style>
