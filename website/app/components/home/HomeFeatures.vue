<!--
  The features of the home page as a grid of cards, each with one sentence and a link. Each sentence follows the page that its
  link names. The whole card is the link (UPageCard with `to`). Below the width sm the card has 16 px at the sides, so
  that the longest title is one line in the web font and in its fallback face (the check of the web fonts, #3864).
-->
<script setup lang="ts">
const items = [
    {icon: 'i-lucide-map-pin', title: 'Tens of thousands of markers', to: '/examples/many-markers', text: 'One layer draws 50,000 markers from one SVG image. Each marker takes its color and its text from your data.'},
    {icon: 'i-lucide-activity', title: 'Points that move', to: '/guide/animation', text: 'Show a bus or a delivery that glides from one position to the next, with a trail behind it. The camera can follow the point. The MapLibre compat entry does not have this feature.'},
    {icon: 'i-lucide-search', title: 'Queries', to: '/guide/clicks-and-queries', text: 'Find the features and the height of the ground at a position. Your code can also read map data in Node.js, without a map.'},
    {icon: 'i-lucide-mountain-snow', title: '3D terrain and contour lines', to: '/guide/terrain', text: 'Show mountains in 3D, shade the hills and draw contour lines, all from the same elevation data.'},
    {icon: 'i-lucide-globe', title: 'A globe with stars', to: '/guide/globe', text: 'Show the world as a globe with stars around it. As the user zooms in to a city, the globe changes into a flat map.'},
    {icon: 'i-lucide-server', title: 'The first view from your server', to: '/guide/server-rendering', text: 'Your server can put an image of the map into the page, so the user sees the map while the page loads. The server can also create images for emails and link previews.'},
    {icon: 'i-lucide-earth', title: 'World maps with true sizes', to: '/examples/equal-earth', text: 'The Equal Earth projection shows every country at its true relative size, so it suits maps that compare countries.'},
    {icon: 'i-lucide-package', title: 'All the tiles in one file', to: '/examples/pmtiles', text: 'Upload one PMTiles file to a file host and use its URL as the source. You do not need a tile server.'},
    {icon: 'i-lucide-languages', title: 'Labels in many scripts', to: '/guide/images-and-fonts#choose-the-font-of-a-label', text: 'Labels in Arabic, Hebrew and Indic scripts use the fonts of the browser and need no plugin. You can also choose a web font.'},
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
