<!--
  The features of the home page as a grid of cards, each with one sentence and a link. Each sentence follows the page that its
  link names. The whole card is the link (UPageCard with `to`). Below the width sm the card has 16 px at the sides, so
  that the longest title is one line in the web font and in its fallback face (the check of the web fonts, #3864).
-->
<script setup lang="ts">
const items = [
    {icon: 'i-lucide-map-pin', title: '100,000 SVG markers in one layer', to: '/guide/markers-and-popups', text: 'A symbol layer draws a marker for each point from one SVG template, and each point fills the template from its data.'},
    {icon: 'i-lucide-server', title: 'The first view from the server', to: '/ssr', text: 'The server renderer draws a view as SVG in Node.js and in Cloudflare Workers, and the map replaces it when it has loaded.'},
    {icon: 'i-lucide-mountain-snow', title: 'Terrain and contour lines', to: '/guide/terrain', text: '3D terrain, hillshade, contour lines and <code>queryElevation</code> read the same elevation source.'},
    {icon: 'i-lucide-globe', title: 'The globe', to: '/guide/globe', text: 'The projection <code>globe</code> draws the world as a sphere, with terrain and <code>fill-extrusion</code> layers on it.'},
    {icon: 'i-lucide-activity', title: 'A dot that moves and pulses', to: '/guide/animation', text: 'The fields <code>animations</code>, <code>live</code> and <code>follow</code> animate paint values, glide a point to its next position and keep the map on it. The compat entry has none of them.'},
    {icon: 'i-lucide-package', title: 'PMTiles', to: '/examples/pmtiles', text: 'A source URL that ends in <code>.pmtiles</code> reads a PMTiles file, and the page needs no plugin.'},
    {icon: 'i-lucide-languages', title: 'Text in every script', to: '/guide/images-and-fonts#choose-the-font-of-a-label', text: 'The fonts of the browser draw the characters that the glyph files of a style do not have, and text that a browser must shape, such as Arabic.'},
];
</script>

<template>
  <UPageGrid class="gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
    <UPageCard
      v-for="item in items" :key="item.title" :to="item.to" :icon="item.icon" :title="item.title" variant="ghost" :as="{title: 'h3'}"
      :ui="{root: 'home-card rounded-none hover:border-inverted', container: 'gap-y-2 px-4 pt-4.5 pb-5 sm:px-5 sm:pt-4.5 sm:pb-5', leading: 'mb-0', body: 'flex flex-col gap-2', title: 'home-heading text-lg text-wrap', description: 'home-text text-toned'}"
    >
      <template #description>
        <!-- eslint-disable-next-line vue/no-v-html -- the text of this file, not input -->
        <span v-html="item.text" />
      </template>
    </UPageCard>
  </UPageGrid>
</template>
