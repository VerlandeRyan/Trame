<script setup lang="ts">
/**
 * Work card of a row or a grid: cover, title, format, then author. A rated work shows its average
 * on the cover, a popular one its rank and additions; `canAdd` puts a « + » on the cover, to add
 * the work to the reading list. `dense`: smaller text and « + », for a grid. `showLanguage`: for
 * a work not in the interface's language, its code before the title and the original title under it.
 */
import { formatRatingAverage, type Popularity } from '~/utils/home'
import { translatedCode, type WorkSummary } from '~/utils/search'
import { authorLine, coverUrl, workSlug } from '~/utils/work'

const props = withDefaults(
  defineProps<{
    work: WorkSummary & { ratingAverage?: number }
    canAdd?: boolean
    /** Place and additions, for a work of the popular row. */
    popularity?: Popularity
    dense?: boolean
    showLanguage?: boolean
  }>(),
  { canAdd: false, popularity: undefined, dense: false, showLanguage: false },
)
defineEmits<{ add: [] }>()

const { t, te, locale } = useI18n()
const localePath = useLocalePath()

const path = computed(() => localePath(`/work/${workSlug(props.work.id, props.work.title)}`))
const heading = ref<HTMLElement | null>(null)
useFocusTitleOnRemoval(() => !props.canAdd, heading)
const formats = computed(() =>
  props.work.formats.map((code) => translatedCode(t, te, 'genre', code)).join(', '),
)
const authors = computed(() => authorLine(props.work.authors, t('work.collective')))
// A work without a translated title keeps its own: it is not written twice.
const showsOriginalTitle = computed(
  () =>
    props.showLanguage &&
    props.work.originalLanguage !== locale.value &&
    props.work.originalTitle !== props.work.title,
)
/** "9,1/10", or `null` for a work without a rating. */
const score = computed(() =>
  props.work.ratingAverage === undefined
    ? null
    : `${formatRatingAverage(props.work.ratingAverage, locale.value)}/10`,
)
</script>

<template>
  <article class="work-card" :class="{ 'work-card--dense': dense }">
    <div class="work-card__visual">
      <!-- The title below is the link for keyboard and screen readers. -->
      <NuxtLink :to="path" tabindex="-1" aria-hidden="true">
        <WorkCover :url="coverUrl(work.coverPath)" />
      </NuxtLink>
      <span v-if="popularity" class="work-card__rank" aria-hidden="true">
        {{ popularity.rank }}
      </span>
      <p v-if="score" class="work-card__score">
        <Icon name="tabler:star-filled" size="13" aria-hidden="true" />
        <span class="sr-only">{{ t('work.rating.average', { average: score }) }}</span>
        <span aria-hidden="true">{{ score }}</span>
      </p>
      <button
        v-if="canAdd"
        type="button"
        class="work-card__add"
        :aria-label="t('search.addTo', { title: work.title })"
        data-testid="work-card-add"
        @click="$emit('add')"
      >
        <Icon name="tabler:plus" size="20" aria-hidden="true" />
      </button>
    </div>
    <h3 ref="heading" class="work-card__title">
      <NuxtLink :to="path" class="work-card__link" :title="work.title">
        <WorkLanguageTag v-if="showLanguage" :language="work.originalLanguage" />
        {{ work.title }}
      </NuxtLink>
    </h3>
    <p v-if="showsOriginalTitle" class="work-card__line work-card__original">
      {{ work.originalLanguage.toUpperCase() }} :
      <span :lang="work.originalLanguage">{{ work.originalTitle }}</span>
    </p>
    <p v-if="formats" class="work-card__line">{{ formats }}</p>
    <p v-if="authors" class="work-card__line">{{ authors }}</p>
    <p
      v-if="popularity"
      class="work-card__additions"
      :class="{ 'work-card__additions--recent': popularity.isRecent }"
    >
      {{
        t(
          popularity.isRecent ? 'work.popularity.month' : 'work.popularity.total',
          popularity.additions,
        )
      }}
    </p>
  </article>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

.work-card {
  min-width: 0;
}

.work-card__visual {
  position: relative;

  a {
    display: block;
  }

  // The cover grows under the pointer (on the cover or its « + ») and the keyboard focus.
  @media (prefers-reduced-motion: no-preference) {
    &:has(:focus-visible) {
      --cover-zoom: 1.07;
    }

    @include on-hover {
      --cover-zoom: 1.07;
    }
  }
}

// Badge and button on a cover: white at 95 % in both themes, so they read on any image.
.work-card__score,
.work-card__add {
  position: absolute;
  background: color-mix(in srgb, var(--frame) 95%, transparent);
  color: var(--on-frame);
}

// Neither badge takes a press: the cover under them opens the work.
.work-card__score,
.work-card__rank {
  pointer-events: none;
}

.work-card__score {
  top: 8px;
  right: 8px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: var(--radius-tag);
  font-size: 0.78rem;
  font-weight: 750;

  .iconify {
    color: var(--star);
  }
}

// Yellow in both themes, with a dark text: the same badge as « À la une ».
.work-card__rank {
  position: absolute;
  bottom: 8px;
  left: 8px;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border-radius: var(--radius-tag);
  background: var(--badge);
  color: var(--on-badge);
  font-size: 0.9rem;
  font-weight: 750;
}

.work-card__add {
  // 44 px with a finger. Before `position`, which the mixin sets to `relative`.
  @include finger-reach(2px);

  position: absolute;
  right: 8px;
  bottom: 8px;
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border: 0;
  border-radius: var(--radius-choice);
  box-shadow: 0 2px 8px rgb(var(--shadow-ink) / 25%);
  cursor: pointer;

  @include hover-background(color-mix(in srgb, var(--on-frame) 14%, var(--frame)));
}

// One line each, so a row of cards never misaligns.
.work-card__title,
.work-card__line {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.work-card__title {
  margin-top: 10px;
  font-size: 0.9375rem;
  font-weight: 650;
  line-height: 1.25;
}

.work-card__link {
  color: var(--ink);
  text-decoration: none;

  @include on-hover {
    text-decoration: underline;
  }
}

.work-card__line,
.work-card__additions {
  margin-top: 1px;
  color: var(--ink-2);
  font-size: 0.84rem;
}

.work-card__original span {
  font-style: italic;
}

// Stands out from the two lines above: bolder, in the text's full ink, a little apart.
.work-card__additions {
  margin-top: var(--space-1);
  color: var(--ink);
  font-weight: 800;
}

.work-card__additions--recent {
  color: var(--pulse);
}

// In a grid of three columns on a phone: smaller text, and a 32 px « + » (44 px with a finger).
.work-card--dense {
  .work-card__add {
    right: 6px;
    bottom: 6px;
    width: 32px;
    height: 32px;

    // Only drawn with a finger (`finger-reach`).
    &::after {
      inset: -6px;
    }
  }

  .work-card__title {
    margin-top: var(--space-2);
    font-size: 0.9rem;
  }

  .work-card__line {
    font-size: 0.78rem;
  }
}
</style>
