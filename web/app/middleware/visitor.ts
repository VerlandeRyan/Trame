/** Visitor-only pages: a signed-in member goes home. */
export default defineNuxtRouteMiddleware(() => {
  if (useAuth().state.value.status !== 'authenticated') return
  return navigateTo(useLocalePath()('/'))
})
