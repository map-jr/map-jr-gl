// The Nuxt application of test/nuxt.mjs. The module is the one under test; the script installs the packed package.
export default defineNuxtConfig({
  modules: ['@map-jr/map-jr-gl/nuxt'],
  compatibilityDate: '2025-01-01',
  devtools: {enabled: false},
  telemetry: false,
});
