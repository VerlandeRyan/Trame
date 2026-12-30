<script setup lang="ts">
/** End of the home page: the invitation to suggest a work, inactive until suggestions exist. */
const { t } = useI18n()
const headingId = `${useId()}-heading`
</script>

<template>
  <section class="missing-work" :aria-labelledby="headingId" data-testid="home-missing">
    <span class="missing-work__mark" aria-hidden="true" />
    <div>
      <h2 :id="headingId" class="missing-work__title">{{ t('home.missing.title') }}</h2>
      <p class="missing-work__text">{{ t('home.missing.text') }}</p>
    </div>
    <div class="missing-work__action">
      <UiButton disabled class="missing-work__propose" data-testid="home-propose">
        {{ t('home.missing.propose') }}
      </UiButton>
    </div>
  </section>
</template>

<style scoped lang="scss">
@use '~/assets/styles/mixins' as *;

.missing-work {
  @include card-screentone;

  display: grid;
  gap: 14px;
  padding: 22px;
  border-radius: 22px;
  background: var(--accent-soft);

  @media (min-width: 1024px) {
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 26px;
    padding: 28px 32px;
  }
}

.missing-work__mark {
  width: 48px;
  height: 48px;
  background: var(--logo-mark) center / contain no-repeat;

  @media (min-width: 1024px) {
    width: 68px;
    height: 68px;
  }
}

.missing-work__title {
  font-size: 1.75rem;
  line-height: 1.05;
}

// The disabled button is see-through: the card's colour behind it hides the screentone.
.missing-work__action {
  display: grid;
  border-radius: var(--radius-control);
  background: var(--accent-soft);
}

.missing-work__text {
  max-width: 60ch;
  margin-top: 4px;
  color: var(--ink-2);
}
</style>
