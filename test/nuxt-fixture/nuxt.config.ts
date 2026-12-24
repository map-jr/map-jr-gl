// The Nuxt application of test/nuxt.mjs. The module is the one under test; the script installs the packed package.
// MAP_JR_CACHE turns on the cache of the server render (#3393): `on` with the LRU that the module mounts, `short` with
// entries that expire after a second (#5271), `broken` with a store whose server cannot be reached.
// MAP_JR_PRELOAD=1 turns on the preload links for the tiles of the first view (#3394).
// FIXTURE_ONLY=lazy-overlay builds the page /lazy-overlay alone (#4747): with the other pages, the build does not print the
// warning INEFFECTIVE_DYNAMIC_IMPORT that the check looks for, also without the fix.
const cache = process.env.MAP_JR_CACHE, preload = process.env.MAP_JR_PRELOAD === '1', only = process.env.FIXTURE_ONLY;
export default defineNuxtConfig({
  // (@nuxt/fonts comes first: the module adds the families of image.fonts to it whatever the order, #3396.)
  modules: ['@nuxt/fonts', '@map-jr/map-jr-gl/nuxt'],
  // The images of <MapJrImage> draw the labels in "Noto Sans" (the page /image-fonts).
  mapJr: {image: {fonts: ['Noto Sans']}, ...(cache === 'on' && {cache: true, preload}), ...(cache === 'short' && {cache: {maxAge: 1}}), ...(!cache && preload && {preload}), ...(cache === 'broken' && {cache: {base: 'broken'}})},
  // Only the provider `local`, with the font files that test/nuxt.mjs copies from @fontsource/noto-sans to public/fonts: no font from the internet.
  fonts: {provider: 'local', providers: {google: false, googleicons: false, bunny: false, fontshare: false, fontsource: false, adobe: false, npm: false}},
  hooks: {'pages:extend': pages => { if (only) pages.splice(0, pages.length, ...pages.filter(page => page.path === '/' + only)); }},
  compatibilityDate: '2025-01-01',
  devtools: {enabled: false},
  telemetry: false,
  // The origin of the style and the tile of the page /image (NUXT_PUBLIC_FIXTURE).
  runtimeConfig: {public: {fixture: ''}},
  // The run of `nuxt generate` in the check prerenders the pages /image and /image-fonts, and the pages add their images.
  nitro: {prerender: {routes: process.env.FIXTURE_GENERATE ? ['/image', '/image-fonts'] : []}, ...(cache === 'broken' && {storage: {broken: {driver: 'http', base: 'http://127.0.0.1:9/'}}})},
});
