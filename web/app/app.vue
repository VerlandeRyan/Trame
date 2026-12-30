<!-- Application root: the active layout around the current page. -->
<script setup lang="ts">
import titleFont from '@fontsource/big-shoulders-display/files/big-shoulders-display-latin-700-normal.woff2?url'
import textFont from '@fontsource-variable/sofia-sans/files/sofia-sans-latin-wght-normal.woff2?url'

useThemeAttribute()

// Asked for with the page, not once the style sheet is read: the fallback font would show first.
useHead({
  link: [titleFont, textFont].map((href) => ({
    rel: 'preload' as const,
    as: 'font' as const,
    type: 'font/woff2',
    href,
    crossorigin: 'anonymous' as const,
  })),
})
</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>
