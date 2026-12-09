<!--
  The section of the home page about the styles of https://styles.map-jr.org/1/ (the repository map-jr/map-jr-styles): a
  picture of the style elevation-zero in the light and the dark scheme, and three points. The pictures
  are SVG files of the server renderer of one view with road shields, which scripts/style-previews.mjs writes into
  public/home/. The images have `loading="lazy"`, so the browser fetches them when the section comes near the window
  (about 24 KB with gzip each).
  Below the width sm (640 px) the section shows one picture and a segmented control over it that switches the picture
  between light and dark (#3866). The picture of the other scheme has display: none there, so the browser does not
  fetch it until it is chosen. The control takes the classes home-choices and home-choice of HomeDemo.vue.
-->
<script setup lang="ts">
const styles = [
    {name: 'elevation-zero', label: 'Elevation Zero'},
];
const schemes = ['light', 'dark'] as const;
// The scheme of the one picture below the width sm. At sm and wider both pictures show and the control is hidden.
const shown = ref<typeof schemes[number]>('light');
// The shields: shields/networks.json of map-jr/map-jr-styles lists 780 networks of 76 countries and territories (2026-12-08).
const points: {icon: string; title: string; to?: string; link?: string; text: string; more?: {to: string; link: string}}[] = [
    {icon: 'i-lucide-sun-moon', title: 'Light and dark in one style', to: '/guide/color-scheme', link: 'Color scheme',
        text: 'Each style has a light and a dark branch. With the automatic color scheme, the map, its controls and its popups follow the setting of the system, and the map loads no second style.'},
    {icon: 'i-lucide-shield', title: 'Road shields of more than 70 countries',
        text: 'The styles draw the road shields of 780 networks in more than 70 countries and territories on six continents, with no setup. Each shield has the shape and the colors of the real sign, from the shield definitions of OSM Americana, and an SVG template for each number of characters, so it does not stretch.'},
    {icon: 'i-lucide-server', title: 'A small first view', to: '/guide/server-rendering', link: 'Server rendering',
        text: 'Each layer says in its metadata what the server renderer keeps of it for the first view. The server renderer draws that view as SVG into the page.', more: {to: '/ssr', link: 'Tune the first view'}},
];
</script>

<template>
  <div class="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14">
    <div>
      <div class="home-card p-3">
        <div class="relative grid grid-cols-1 gap-2 sm:grid-cols-2" data-home-style-previews>
          <!-- The class home-choices sets display outside the layers of Tailwind, so sm:hidden goes on a wrapper. -->
          <div class="absolute top-2 right-2 z-10 sm:hidden" data-home-style-toggle>
            <div class="home-choices shadow-sm" role="group" aria-label="Color scheme of the picture">
              <button v-for="scheme in schemes" :key="scheme" type="button" class="home-choice capitalize" :aria-pressed="shown === scheme" :data-choice="scheme" @click="shown = scheme">{{ scheme }}</button>
            </div>
          </div>
          <template v-for="style in styles" :key="style.name">
            <figure v-for="scheme in schemes" :key="`${style.name}-${scheme}`" class="min-w-0" :class="{'max-sm:hidden': shown !== scheme}" :data-scheme="scheme">
              <img :src="`/home/style-${style.name}-${scheme}.svg`" :alt="`The style ${style.label}, ${scheme}`" width="360" height="240" loading="lazy" decoding="async" class="block aspect-[3/2] w-full border border-accented bg-(--site-sheet) object-cover">
              <figcaption class="mt-1 truncate figure-text text-muted">{{ style.label }}, {{ scheme }}</figcaption>
            </figure>
          </template>
        </div>
      </div>
      <p class="mt-3 text-sm text-muted">Pictures of the server renderer, Los Angeles at zoom 11.6. Try each style on <a href="#top" class="underline">the map at the top of this page</a>.</p>
    </div>

    <div>
      <ul class="grid gap-6">
        <li v-for="point in points" :key="point.title" class="flex gap-3">
          <UIcon :name="point.icon" class="mt-1 size-5 shrink-0 text-primary" />
          <div class="min-w-0">
            <h3 class="font-sans! text-base font-semibold text-highlighted">{{ point.title }}</h3>
            <!-- eslint-disable-next-line vue/no-v-html -- the text of this file, not input -->
            <p class="mt-1 text-sm text-pretty text-toned home-styles-text" v-html="point.text" />
            <p class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
              <NuxtLink v-if="point.to" :to="point.to" class="text-sm font-medium text-primary hover:underline">{{ point.link }} →</NuxtLink>
              <NuxtLink v-if="point.more" :to="point.more.to" class="text-sm font-medium text-primary hover:underline" data-home-tune>{{ point.more.link }} →</NuxtLink>
            </p>
          </div>
        </li>
      </ul>
    </div>
  </div>
</template>

<style>
.home-styles-text code { font-family: var(--font-mono); font-size: 0.8125rem; color: var(--site-code-fg); overflow-wrap: anywhere; }
</style>
