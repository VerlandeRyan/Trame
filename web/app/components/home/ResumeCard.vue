<script setup lang="ts">
/**
 * Card of a work in progress: cover, title, author, what has been read (with the total when it is
 * known), a progress bar and the +1.
 */
import { incrementUnit } from '~/utils/home'
import { unitProgress, type ListedEntry } from '~/utils/reading-list'
import { counterKey } from '~/utils/units'
import { authorLine, coverUrl, workSlug } from '~/utils/work'

const props = defineProps<{ item: ListedEntry }>()
defineEmits<{ addOne: [] }>()

const { t } = useI18n()
const localePath = useLocalePath()

const path = computed(() =>
  localePath(`/work/${workSlug(props.item.work.id, props.item.work.title)}`),
)
const authors = computed(() => authorLine(props.item.work.authors, t('work.collective')))
/** The counter the +1 moves: chapters, or volumes for a work followed by volumes only. */
const unit = computed(() => incrementUnit(props.item.entry))
const progress = computed(() => unitProgress(props.item, unit.value))
/** Word after the number: "chapters", or "chapters out of 48". */
const unitLabel = computed(() => {
  const { read, total } = progress.value
  if (total === null) return t(counterKey(unit.value, 'count'), read)
  return t(counterKey(unit.value, 'countOfTotal'), { total }, read)
})
/** Share already read, when the total is known. */
const percentDone = computed(() => {
  const { read, total } = progress.value
  return total ? Math.min(100, Math.round((read / total) * 100)) : null
})
const addOneLabel = computed(() =>
  t(
    unit.value === 'chapters'
      ? 'home.continueReading.addChapter'
      : 'home.continueReading.addVolume',
    { title: props.item.work.title },
  ),
)
</script>

<template>
  <article class="resume-card">
    <NuxtLink :to="path" class="resume-card__cover" tabindex="-1" aria-hidden="true">
      <WorkCover :url="coverUrl(item.work.coverPath)" class="resume-card__image" />
    </NuxtLink>
    <div class="resume-card__body">
      <h3 class="resume-card__title">
        <NuxtLink :to="path" class="resume-card__link">{{ item.work.title }}</NuxtLink>
      </h3>
      <p v-if="authors" class="resume-card__author">{{ authors }}</p>
      <p class="resume-card__count" data-testid="continue-reading-progress">
        {{ progress.read }} <small>{{ unitLabel }}</small>
      </p>
    </div>
    <div class="resume-card__foot">
      <div
        class="resume-card__bar"
        :class="{ 'resume-card__bar--open': percentDone === null }"
        :style="percentDone === null ? undefined : { '--done': `${percentDone}%` }"
        aria-hidden="true"
      >
        <span />
      </div>
      <UiButton
        class="resume-card__add-one"
        :aria-label="addOneLabel"
        data-testid="continue-reading-add-one"
        @click="$emit('addOne')"
      >
        {{ t('home.continueReading.addOne') }}
      </UiButton>
    </div>
  </article>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

.resume-card {
  @include resume-card-box;
  @include card-screentone;

  height: 100%;
}

.resume-card__cover {
  align-self: start;
}

// Flat inside its card (two classes: above `.cover`).
.resume-card__cover .resume-card__image {
  box-shadow: none;
}

.resume-card__body {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  min-width: 0;
}

.resume-card__title {
  display: -webkit-box;
  overflow: hidden;
  font-family: var(--font-display);
  font-size: 1.5rem;
  letter-spacing: 0.005em;
  line-height: 1;
  overflow-wrap: anywhere;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
}

.resume-card__link {
  color: var(--ink);
  text-decoration: none;

  @include on-hover {
    text-decoration: underline;
  }
}

.resume-card__author {
  overflow: hidden;
  color: var(--ink-3);
  font-size: 0.8rem;
  text-overflow: ellipsis;
  white-space: nowrap;
}

// Flex: the space written between the number and its word, as wide as the big figures, gives way
// to the gap (it stays in the text read aloud).
.resume-card__count {
  display: flex;
  gap: 4px;
  align-items: baseline;
  margin-top: auto;
  font-family: var(--font-display);
  font-size: 2.1rem;
  font-variant-numeric: tabular-nums;
  font-weight: var(--weight-title);
  line-height: 1;

  small {
    color: var(--ink-3);
    font-family: var(--font-sans);
    font-size: 0.82rem;
    font-variant-numeric: normal;
    font-weight: 500;
  }
}

.resume-card__foot {
  display: grid;
  grid-column: 1 / -1;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: var(--space-3);
  align-items: center;
}

.resume-card__bar {
  display: flex;
  height: 6px;
  overflow: hidden;
  border-radius: 3px;
  // Darker than `--sunk`: the rest to read has to show over the card's screentone.
  background: color-mix(in srgb, var(--control) 45%, var(--surface));

  span {
    width: var(--done);
    border-radius: inherit;
    background: var(--status-reading);
  }
}

// Total unknown: two thirds filled, then dots fading out.
.resume-card__bar--open {
  gap: 3px;
  background: none;

  span {
    flex: 0 0 66%;
  }

  &::after {
    content: '';
    flex: 1;
    background: radial-gradient(circle, var(--status-reading) 0 1.5px, transparent 1.9px) 0 50% /
      6px 6px repeat-x;
    -webkit-mask-image: linear-gradient(90deg, #000000, transparent);
    mask-image: linear-gradient(90deg, #000000, transparent);
    opacity: 0.75;
  }
}

// A pill, rounder and bolder than the other buttons (two classes: above `.btn`).
.resume-card__foot .resume-card__add-one {
  min-width: 52px;
  padding: 0 6px;
  border-radius: 22px;
  font-size: 0.95rem;
  font-weight: 800;
}
</style>
