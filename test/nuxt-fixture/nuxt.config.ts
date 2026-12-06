// The Nuxt application of test/nuxt.mjs. The module is the one under test; the script installs the packed package.
// MAP_JR_CACHE turns on the cache of the server render (#3393): `on` with the LRU that the module mounts, `broken` with a
// store whose server cannot be reached.
// MAP_JR_PRELOAD=1 turns on the preload links for the tiles of the first view (#3394).
const cache = process.env.MAP_JR_CACHE, preload = process.env.MAP_JR_PRELOAD === '1';
export default defineNuxtConfig({
  modules: ['@map-jr/map-jr-gl/nuxt'],
  ...(cache === 'on' && {mapJr: {cache: true, preload}}),
  ...(!cache && preload && {mapJr: {preload}}),
  ...(cache === 'broken' && {mapJr: {cache: {base: 'broken'}}}),
  compatibilityDate: '2025-01-01',
  devtools: {enabled: false},
  telemetry: false,
  // The origin of the style and the tile of the page /image (NUXT_PUBLIC_FIXTURE).
  runtimeConfig: {public: {fixture: ''}},
  // The run of `nuxt generate` in the check prerenders the page /image, and the page adds its images.
  nitro: {prerender: {routes: process.env.FIXTURE_GENERATE ? ['/image'] : []}, ...(cache === 'broken' && {storage: {broken: {driver: 'http', base: 'http://127.0.0.1:9/'}}})},
});
