// The Nuxt application of test/nuxt.mjs. The module is the one under test; the script installs the packed package.
export default defineNuxtConfig({
  modules: ['@map-jr/map-jr-gl/nuxt'],
  compatibilityDate: '2025-01-01',
  devtools: {enabled: false},
  telemetry: false,
  // The origin of the style and the tile of the page /image (NUXT_PUBLIC_FIXTURE).
  runtimeConfig: {public: {fixture: ''}},
  // The run of `nuxt generate` in the check prerenders the page /image, and the page adds its images.
  nitro: {prerender: {routes: process.env.FIXTURE_GENERATE ? ['/image'] : []}},
});
