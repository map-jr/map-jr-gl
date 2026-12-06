// The Nuxt application of test/nuxt.mjs. The module is the one under test; the script installs the packed package.
export default defineNuxtConfig({
  // (@nuxt/fonts comes first: the module adds the families of image.fonts to it whatever the order, #3396.)
  modules: ['@nuxt/fonts', '@map-jr/map-jr-gl/nuxt'],
  // The images of <MapJrImage> draw the labels in "Noto Sans" (the page /image-fonts).
  mapJr: {image: {fonts: ['Noto Sans']}},
  // Only the provider `local`, with the font files that test/nuxt.mjs copies from @fontsource/noto-sans to public/fonts: no font from the internet.
  fonts: {provider: 'local', providers: {google: false, googleicons: false, bunny: false, fontshare: false, fontsource: false, adobe: false, npm: false}},
  compatibilityDate: '2025-01-01',
  devtools: {enabled: false},
  telemetry: false,
  // The origin of the style and the tile of the page /image (NUXT_PUBLIC_FIXTURE).
  runtimeConfig: {public: {fixture: ''}},
  // The run of `nuxt generate` in the check prerenders the pages /image and /image-fonts, and the pages add their images.
  nitro: {prerender: {routes: process.env.FIXTURE_GENERATE ? ['/image', '/image-fonts'] : []}},
});
