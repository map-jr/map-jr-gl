<!--
  The features of the home page as a grid of cards, each with one sentence and a link. Each sentence follows the page that its
  link names.
-->
<script setup lang="ts">
const items = [
    {icon: 'i-lucide-map-pin', title: '100,000 SVG markers in one layer', to: '/guide/markers-and-popups', text: 'A symbol layer draws a marker for each point from one SVG template, and each point fills the template from its data.'},
    {icon: 'i-lucide-server', title: 'The first view from the server', to: '/guide/server-rendering', text: 'The server renderer draws a view as SVG in Node.js and in Cloudflare Workers, and the map replaces it when it has loaded.'},
    {icon: 'i-lucide-palette', title: 'Styles made for the library', to: '/styles', text: 'The styles of <code>styles.map-jr.org</code> use the fonts of the system and have light and dark colors, road shields and icons in one file.'},
    {icon: 'i-lucide-mountain-snow', title: 'Terrain and contour lines', to: '/guide/terrain', text: '3D terrain, hillshade, contour lines and <code>queryElevation</code> read the same elevation source.'},
    {icon: 'i-lucide-globe', title: 'The globe', to: '/guide/globe', text: 'The projection <code>globe</code> draws the world as a sphere, with terrain and <code>fill-extrusion</code> layers on it.'},
    {icon: 'i-lucide-package', title: 'PMTiles', to: '/recipes/pmtiles', text: 'A source URL that starts with <code>pmtiles://</code> reads a PMTiles file, and the page needs no plugin.'},
    {icon: 'i-lucide-sun-moon', title: 'Color scheme', to: '/guide/color-scheme', text: 'With <code>colorScheme: \'auto\'</code>, the map, its controls and its popups follow the light or dark setting of the system.'},
    {icon: 'i-lucide-languages', title: 'Text in every script', to: '/reference/maplibre-differences', text: 'The fonts of the browser draw the characters that the glyph files of a style do not have, and text that a browser must shape, such as Arabic.'},
];
</script>

<template>
  <ul class="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
    <li v-for="item in items" :key="item.title" class="home-card home-feature">
      <UIcon :name="item.icon" class="size-5 shrink-0 text-primary" />
      <NuxtLink :to="item.to" class="home-feature-title">{{ item.title }}</NuxtLink>
      <!-- eslint-disable-next-line vue/no-v-html -- the text of this file, not input -->
      <p v-html="item.text" />
    </li>
  </ul>
</template>

<style>
.home-feature { position: relative; gap: 0.5rem; padding: 1.125rem 1.25rem 1.25rem; }
.home-feature:hover { border-color: var(--ui-border-inverted); }
.home-feature-title { font-weight: 600; color: var(--ui-text-highlighted); }
/* The whole card is the link. */
.home-feature-title::after { content: ''; position: absolute; inset: 0; }
.home-feature-title:focus-visible { outline: none; }
.home-feature:has(.home-feature-title:focus-visible) { outline: 2px solid var(--ui-primary); outline-offset: 2px; }
.home-feature p { font-size: 0.9375rem; line-height: 1.55; color: var(--ui-text-toned); text-wrap: pretty; }
</style>
