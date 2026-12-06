// The Nuxt application of test/nuxt.mjs. The module is the one under test; the script installs the packed package.
// MAP_JR_CACHE turns on the cache of the server render (#3393): `on` with the LRU that the module mounts, `broken` with a
// store whose server cannot be reached.
const cache = process.env.MAP_JR_CACHE;
export default defineNuxtConfig({
  modules: ['@map-jr/map-jr-gl/nuxt'],
  ...(cache === 'on' && {mapJr: {cache: true}}),
  ...(cache === 'broken' && {mapJr: {cache: {base: 'broken'}}, nitro: {storage: {broken: {driver: 'http', base: 'http://127.0.0.1:9/'}}}}),
  compatibilityDate: '2025-01-01',
  devtools: {enabled: false},
  telemetry: false,
});
