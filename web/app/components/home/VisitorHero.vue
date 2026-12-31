<script setup lang="ts">
/**
 * Top of the visitor home: a wall of covers dissolving into the page through halftone dots, and
 * over it a plate with what Trame is, the search and the way to create a reading list.
 */
import { fillWall } from '~/utils/home'

/** Covers on the wall: enough for its four rows on the widest screens. */
const WALL_SIZE = 64

const props = defineProps<{ coverUrls: string[] }>()

const { t } = useI18n()
const signInOpen = useSignInModal()

const headingId = `${useId()}-heading`
const wall = computed(() => fillWall(props.coverUrls, WALL_SIZE))
</script>

<template>
  <div class="visitor-hero">
    <!-- Decoration: the works are all reachable from the rows below. -->
    <div v-if="wall.length" class="visitor-hero__wall" aria-hidden="true">
      <div class="visitor-hero__grid">
        <img v-for="(url, index) in wall" :key="index" :src="url" alt="" loading="lazy" />
      </div>
    </div>
    <section class="visitor-hero__plate" :aria-labelledby="headingId">
      <h1 :id="headingId" class="visitor-hero__title" data-testid="home-title">
        {{ t('home.title') }}
      </h1>
      <p class="visitor-hero__intro" data-testid="home-intro">{{ t('home.intro') }}</p>
      <LayoutSearchBox
        variant="hero"
        :placeholder="t('home.visitorSearchPlaceholder')"
        class="visitor-hero__search"
      />
      <UiButton
        class="visitor-hero__create"
        data-testid="home-create-list"
        @click="signInOpen = true"
      >
        {{ t('home.createList') }}
      </UiButton>
    </section>
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

.visitor-hero__wall {
  position: relative;
  height: 290px;
  overflow: hidden;
  background: var(--wall);

  // Halftone dots of the page's colour, growing towards the bottom.
  &::after {
    @include screentone(var(--bg), 6px, 0deg, 80%, $fade-start: 30%, $dot: 2.1px);
  }

  // The wall ends in the page itself.
  &::before {
    content: '';
    position: absolute;
    z-index: 1;
    inset: auto 0 0;
    height: 38%;
    background: linear-gradient(180deg, transparent, var(--bg) 85%);
  }

  @media (min-width: 1024px) {
    height: 400px;
  }
}

.visitor-hero__grid {
  position: absolute;
  top: -110px;
  left: -60px;
  display: grid;
  grid-template-columns: repeat(9, 100px);
  gap: 10px;
  transform: rotate(-9deg);

  img {
    @include cover-frame($shadowed: false);

    width: 100%;
    object-fit: cover;
  }

  @media (min-width: 1024px) {
    top: -170px;
    left: -80px;
    grid-template-columns: repeat(16, 140px);
    gap: 14px;
  }
}

.visitor-hero__plate {
  position: relative;
  z-index: 2;
  display: grid;
  gap: 14px;
  margin: var(--main-pad-top) var(--gutter) 0;
  padding: 22px 20px;
  border-radius: 22px;
  background: var(--surface);
  box-shadow:
    var(--outline),
    0 30px 60px -36px rgb(var(--shadow-ink) / 60%);

  @media (min-width: 1024px) {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    max-width: 720px;
    padding: 30px 32px;
  }
}

// The plate overlaps the bottom of the wall.
.visitor-hero__wall + .visitor-hero__plate {
  margin-top: -90px;

  @media (min-width: 1024px) {
    margin-top: -190px;
    margin-left: var(--gutter);
  }
}

.visitor-hero__title {
  font-size: 2.5rem;
  line-height: 1;
  text-wrap: balance;

  @media (min-width: 1024px) {
    grid-column: 1 / -1;
    font-size: 3.6rem;
  }
}

.visitor-hero__intro {
  max-width: 60ch;
  color: var(--ink-2);

  @media (min-width: 1024px) {
    grid-column: 1 / -1;
    font-size: 1.05rem;
  }
}

// Smaller text than the member's search, which spans the whole page.
.visitor-hero__plate .visitor-hero__search :deep(.search-box__input) {
  font-size: 1rem;
}

// Two classes: above `.btn`, whose padding is narrower.
.visitor-hero__plate .visitor-hero__create {
  min-height: 50px;

  @media (min-width: 1024px) {
    padding: 0 var(--space-6);
  }
}
</style>
