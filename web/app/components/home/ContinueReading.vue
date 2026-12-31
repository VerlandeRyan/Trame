<script setup lang="ts">
/**
 * "Keep reading" row of the signed-in home: the works in progress, with a +1 that counts a chapter (or
 * a volume for a work followed by volumes); finishing the work asks for confirmation.
 */
import type { ListedEntry } from '~/utils/reading-list'

const props = withDefaults(defineProps<{ entries: ListedEntry[]; isLoading?: boolean }>(), {
  isLoading: false,
})

const { t } = useI18n()
const localePath = useLocalePath()

const { items, readingPrompt, addOneToProgress } = useContinueReading(() => props.entries)

const listLink = computed(() => ({
  to: localePath('/list'),
  label: t('home.continueReading.seeList'),
  testId: 'home-continue-reading-list-link',
}))
</script>

<template>
  <div class="continue-reading">
    <!-- `v-show`: the row disappears when the last work is finished, without losing the confirmation. -->
    <HomeRow
      v-show="items.length"
      :title="t('home.continueReading.title')"
      :link="listLink"
      kind="resume"
      :aria-busy="isLoading"
      data-testid="home-continue-reading"
    >
      <!-- Reloading: one placeholder card per work, in the same box as a real card. -->
      <template v-if="isLoading">
        <li
          v-for="item in items"
          :key="item.work.id"
          class="continue-reading__skeleton"
          aria-hidden="true"
        >
          <UiSkeleton shape="cover" />
          <div>
            <UiSkeleton class="continue-reading__skeleton-title" />
            <UiSkeleton class="continue-reading__skeleton-author" />
          </div>
          <UiSkeleton shape="button" class="continue-reading__skeleton-foot" />
        </li>
      </template>
      <template v-else>
        <li v-for="item in items" :key="item.work.id" data-testid="continue-reading-work">
          <HomeResumeCard :item="item" @add-one="addOneToProgress(item)" />
        </li>
      </template>
    </HomeRow>

    <UiConfirm
      v-model="readingPrompt.isOpen.value"
      :title="readingPrompt.title.value"
      :text="readingPrompt.text.value"
      :confirm-label="readingPrompt.confirmLabel.value"
      :cancel-label="readingPrompt.cancelLabel.value"
      :close-label="t('action.close')"
      @confirm="readingPrompt.confirm"
      @cancel="readingPrompt.decline"
    />
  </div>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

// No box of its own: a hidden row leaves no gap in the page.
.continue-reading {
  display: contents;
}

// Same box as `HomeResumeCard`, without its screentone.
.continue-reading__skeleton {
  @include resume-card-box;
}

.continue-reading__skeleton-title {
  width: 90%;
  height: 1.5rem;
}

.continue-reading__skeleton-author {
  width: 55%;
  height: 0.8rem;
  margin-top: var(--space-2);
}

.continue-reading__skeleton-foot {
  grid-column: 1 / -1;
  height: var(--touch);
}
</style>
