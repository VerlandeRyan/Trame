<script setup lang="ts">
import { circularIndex, swipeDirection, type FeaturedWork } from '~/utils/home'
import { translatedCode } from '~/utils/search'
import { authorLine, coverUrl, workSlug } from '~/utils/work'

/** How far and how tilted the new cover swings in. */
const SLIDE_SHIFT_PX = 40
const SLIDE_TILT_DEG = 9

/**
 * Home carousel of featured works, one at a time. It turns on its own: the line of the current work
 * fills up, then the next one shows. A hover on the card, a keyboard focus or the pause button
 * holds it, it waits while out of sight, and it stays still when reduced motion is asked for.
 */
const props = defineProps<{ works: FeaturedWork[] }>()
const { t, te } = useI18n()
const localePath = useLocalePath()
const headingId = `${useId()}-heading`

const position = ref(0)
// 1: towards the next one. The new cover swings in from that side.
const direction = ref<1 | -1>(1)
// Falls back to the first work if the list shrinks between two loads.
const work = computed(() => props.works[position.value] ?? props.works[0])
const hasSeveral = computed(() => props.works.length > 1)
const swing = computed(() => ({
  '--slide-shift': `${direction.value * SLIDE_SHIFT_PX}px`,
  '--slide-tilt': `${direction.value * SLIDE_TILT_DEG}deg`,
}))
const isPaused = ref(false)
// Not before the page is active: a fill running in the server's HTML could end unheard.
const isMounted = ref(false)
const isPlaying = computed(() => isMounted.value && hasSeveral.value && !isPaused.value)

const section = ref<HTMLElement | null>(null)
const isOnScreen = ref(true)
let observer: IntersectionObserver | undefined

onMounted(() => {
  isMounted.value = true
  observer = new IntersectionObserver((entries) => {
    isOnScreen.value = entries.at(-1)?.isIntersecting ?? true
  })
  if (section.value) observer.observe(section.value)
})
onBeforeUnmount(() => observer?.disconnect())

/** Shows the next or previous work, wrapping around. */
function showAdjacentWork(step: 1 | -1) {
  direction.value = step
  position.value = circularIndex(position.value, step, props.works.length)
}

/** Shows the work at the index, swinging in from the matching side. */
function showWorkAt(index: number) {
  if (index === position.value) return
  direction.value = index > position.value ? 1 : -1
  position.value = index
}

/** The line at the index is full: turns to the next work, unless it is no longer the current one. */
function showNextAfter(index: number) {
  if (index === position.value) showAdjacentWork(1)
}

// Finger or stylus only: the mouse has the arrows and the lines.
let swipeStart: { x: number; y: number } | null = null

/** Remembers where a touch swipe starts. */
function startSwipe(event: PointerEvent) {
  swipeStart = event.pointerType === 'mouse' ? null : { x: event.clientX, y: event.clientY }
}

/** Moves to the next or previous work if the swipe is long and horizontal enough. */
function endSwipe(event: PointerEvent) {
  if (!swipeStart) return
  const step = swipeDirection(event.clientX - swipeStart.x, event.clientY - swipeStart.y)
  swipeStart = null
  if (step !== 0 && hasSeveral.value) showAdjacentWork(step)
}

/** "Author · Type · Formats · Status" line of the displayed work. */
const descriptionLine = computed(() => {
  const current = work.value
  if (!current) return ''
  const formats = current.formats.map((code) => translatedCode(t, te, 'genre', code))
  return [
    authorLine(current.authors, t('work.collective')),
    t(`workType.${current.type}`),
    ...formats,
    t(`workStatus.${current.status}`),
  ]
    .filter(Boolean)
    .join(' · ')
})
</script>

<template>
  <section
    v-if="work"
    ref="section"
    class="featured"
    :class="{ 'featured--playing': isPlaying, 'featured--offscreen': !isOnScreen }"
    aria-roledescription="carousel"
    :aria-labelledby="headingId"
    :style="swing"
    data-testid="home-featured"
  >
    <HomeSectionHead
      :title="t('home.featured.title')"
      :heading-id="headingId"
      :arrows="
        hasSeveral
          ? {
              previous: t('home.featured.previous'),
              next: t('home.featured.next'),
              testId: 'featured',
            }
          : undefined
      "
      @previous="showAdjacentWork(-1)"
      @next="showAdjacentWork(1)"
    />

    <!-- Before the card for the keyboard (pause first), drawn under it (`order`). -->
    <div v-if="hasSeveral" class="featured__indicator">
      <button
        type="button"
        class="featured__pause"
        :aria-label="t(isPaused ? 'home.featured.play' : 'home.featured.pause')"
        data-testid="featured-pause"
        @click="isPaused = !isPaused"
      >
        <Icon
          :name="isPaused ? 'tabler:player-play' : 'tabler:player-pause'"
          size="18"
          aria-hidden="true"
        />
      </button>
      <div class="featured__dots">
        <button
          v-for="(_, index) in works"
          :key="index"
          type="button"
          class="featured__dot"
          :class="{ 'featured__dot--active': index === position }"
          :aria-label="t('home.featured.choose', { index: index + 1 })"
          :aria-current="index === position"
          data-testid="featured-dot"
          @click="showWorkAt(index)"
          @animationend="showNextAfter(index)"
        />
      </div>
    </div>

    <div
      class="featured__stage"
      data-testid="featured-stage"
      @pointerdown="startSwipe"
      @pointerup="endSwipe"
      @pointercancel="swipeStart = null"
    >
      <Transition name="featured-slide" mode="out-in">
        <UiPanel
          :key="work.id"
          class="featured__slide"
          role="group"
          aria-roledescription="slide"
          :aria-label="t('home.featured.slide', { current: position + 1, total: works.length })"
          data-testid="featured-slide"
        >
          <WorkCover :url="coverUrl(work.coverPath)" class="featured__cover" />
          <div class="featured__body">
            <div class="featured__head">
              <span class="featured__badge">{{
                t(work.isPopular ? 'home.featured.badge' : 'home.featured.badgeDiscover')
              }}</span>
              <h3 class="featured__work" data-testid="featured-title">{{ work.title }}</h3>
              <p class="featured__meta">{{ descriptionLine }}</p>
            </div>
            <p v-if="work.synopsis" class="featured__synopsis">{{ work.synopsis }}</p>
            <p v-if="work.isPopular" class="featured__readers" data-testid="featured-readers">
              {{
                t(
                  'home.featured.readers',
                  { count: work.recentAdditions },
                  { plural: work.recentAdditions },
                )
              }}
            </p>
            <UiButton
              variant="secondary"
              :to="localePath(`/work/${workSlug(work.id, work.title)}`)"
              class="featured__open"
              data-testid="featured-open"
            >
              {{ t('home.featured.open') }}
            </UiButton>
          </div>
        </UiPanel>
      </Transition>
    </div>
  </section>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

.featured {
  display: flex;
  flex-direction: column;
}

// `pan-y`: vertical scrolling stays with the browser. `overflow-x: clip` stops the sliding
// card from widening the page; the margin makes room for the card's shadow.
.featured__stage {
  margin-right: -4px;
  padding-right: 4px;
  overflow-x: clip;
  touch-action: pan-y;
}

// Desktop: cover left of the text. Mobile: the badge and title sit beside the cover, the rest
// (`display: contents` on the body) takes the full width below.
.featured__slide {
  @include card-screentone;

  display: grid;
  grid-template-columns: 108px minmax(0, 1fr);
  gap: 14px var(--space-4);
  padding: 14px;

  @media (min-width: 1024px) {
    grid-template-columns: 180px minmax(0, 1fr);
    gap: var(--space-6);
    padding: 18px;
  }
}

.featured__cover {
  align-self: start;
}

.featured__body {
  display: contents;

  // Desktop: a column beside the cover.
  @media (min-width: 1024px) {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--space-3);
    min-width: 0;
  }

  > :not(.featured__head) {
    @media (max-width: 1023px) {
      grid-column: 1 / -1;
    }
  }
}

.featured__head {
  min-width: 0;
}

.featured__readers {
  color: var(--pulse);
  font-size: 0.84rem;
  font-weight: 650;
}

// Block (not inline): no line spacing above, so the top of the badge touches the top of the cover.
.featured__badge {
  display: block;
  width: fit-content;
  padding: 1px 8px;
  border-radius: var(--radius-tag);
  background: var(--badge);
  color: var(--on-badge);
  font-size: 0.75rem;
  font-weight: 750;
}

.featured__work {
  margin-top: var(--space-2);
  font-family: var(--font-display);
  font-size: 1.5rem;
  letter-spacing: 0.005em;
  line-height: 1;
}

.featured__meta {
  margin-top: var(--space-1);
  color: var(--ink-2);
  font-size: 0.84rem;
}

// Cascade: the old card fades out, the cover swings in from the side asked for
// (`--slide-shift`, `--slide-tilt`), then the text rises line by line.
@media (prefers-reduced-motion: no-preference) {
  // The card's own animation lasts as long as the whole cascade: Vue reads the transition's end
  // from it.
  .featured-slide-enter-active {
    animation: featured-card-in 0.7s ease both;

    .featured__cover {
      animation: featured-swing-in 0.6s cubic-bezier(0.2, 0.9, 0.3, 1.25) both;
    }

    .featured__badge,
    .featured__work,
    .featured__meta,
    .featured__synopsis,
    .featured__readers,
    .featured__open {
      animation: featured-rise 0.45s cubic-bezier(0.2, 0.8, 0.2, 1) both;
    }

    .featured__work {
      animation-delay: 0.07s;
    }

    .featured__meta {
      animation-delay: 0.13s;
    }

    .featured__synopsis {
      animation-delay: 0.19s;
    }

    .featured__readers {
      animation-delay: 0.22s;
    }

    .featured__open {
      animation-delay: 0.25s;
    }
  }

  .featured-slide-leave-active {
    animation: featured-fade-in 0.2s ease reverse both;
  }
}

@keyframes featured-fade-in {
  from {
    opacity: 0;
  }
}

// Fades in over its first 0.2 s.
@keyframes featured-card-in {
  0% {
    opacity: 0;
  }

  28%,
  100% {
    opacity: 1;
  }
}

@keyframes featured-swing-in {
  from {
    opacity: 0;
    transform: translateX(var(--slide-shift)) rotate(var(--slide-tilt)) scale(0.9);
  }
}

@keyframes featured-rise {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
}

// Reserved height on mobile: the page does not jump from one work to the next (on desktop the
// cover sets the height).
.featured__synopsis {
  display: -webkit-box;
  min-height: 4.5em;
  overflow: hidden;
  line-height: 1.5;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 3;
  line-clamp: 3;

  @media (min-width: 1024px) {
    min-height: 0;
    max-width: 70ch;
  }
}

.featured__open {
  justify-self: start;

  // At the foot of the card, level with the bottom of the cover.
  @media (min-width: 1024px) {
    margin-top: auto;
  }
}

.featured__indicator {
  order: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  // The lines sit in the middle of taller buttons: the empty part under them is taken back, so
  // the next section is as close as after a row.
  margin: 3px 0 -4px;

  @media (pointer: coarse) {
    margin: -5px 0 -12px;
  }
}

.featured__dots {
  display: flex;
  flex: 0 1 220px;
  gap: 4px;
}

// One line per work, drawn by `::before` in the middle of a taller button: 28 px with a mouse, 44 px
// with a finger.
.featured__dot {
  position: relative;
  flex: 1;
  min-width: 0;
  height: 28px;
  padding: 0;
  border: 0;
  background: none;
  cursor: pointer;

  @media (pointer: coarse) {
    height: 44px;
  }

  &::before,
  &::after {
    position: absolute;
    top: 50%;
    left: 0;
    height: 4px;
    margin-top: -2px;
    border-radius: 2px;
  }

  &::before {
    width: 100%;
    background: var(--line);
    content: '';
  }

  // Never on the already selected line.
  &:not(.featured__dot--active) {
    @include on-hover {
      &::before {
        background: var(--control);
      }
    }

    &:active::before {
      background: var(--control);
    }
  }
}

// The current line is full, or filling up while the carousel turns.
.featured__dot--active {
  cursor: default;

  &::after {
    width: 100%;
    background: var(--color-blue);
    content: '';
    transform-origin: left;
  }
}

// 6 s per work; the end of the filling turns to the next one (`animationend`).
@media (prefers-reduced-motion: no-preference) {
  .featured--playing .featured__dot--active::after {
    animation: featured-fill 6s linear forwards;
  }

  // The pause button says itself what it does: its focus holds nothing.
  .featured:has(:focus-visible:not(.featured__pause)) .featured__dot--active::after,
  .featured--offscreen .featured__dot--active::after {
    animation-play-state: paused;
  }

  @media (hover: hover) {
    // The card alone: a pointer resting on the title or beside it holds nothing.
    .featured:has(.featured__stage:hover) .featured__dot--active::after {
      animation-play-state: paused;
    }
  }
}

@keyframes featured-fill {
  from {
    transform: scaleX(0);
  }
}

.featured__pause {
  order: 1;
  display: grid;
  place-items: center;
  width: var(--touch);
  // As tall as the lines beside it: the space under the carousel is set on their height.
  height: 28px;
  padding: 0;
  border: 0;
  border-radius: var(--radius-control);
  background: none;
  color: var(--color-ink-soft);
  cursor: pointer;

  @include hover-background(var(--sunk));

  @media (pointer: coarse) {
    height: var(--touch);
  }

  // Nothing turns on its own: nothing to stop.
  @media (prefers-reduced-motion: reduce) {
    display: none;
  }
}
</style>
