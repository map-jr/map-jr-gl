<!--
  The section of the home page about the styles of https://styles.map-jr.org/1/ (the repository map-jr/map-jr-styles): a
  picture of the style elevation-zero in the light and the dark scheme, and three points. The pictures
  are SVG files of the server renderer of one view with road shields, which scripts/style-previews.mjs writes into
  public/home/. The images have `loading="lazy"`, so the browser fetches them when the section comes near the window
  (about 24 KB with gzip each).
  Below the width sm (640 px) the section shows one picture and a segmented control over it that switches the picture
  between light and dark (#3866). The picture of the other scheme has display: none there, so the browser does not
  fetch it until it is chosen.
-->
<script setup lang="ts">
const styles = [
    {name: 'elevation-zero', label: 'Elevation Zero'},
];
const schemes = [{value: 'light', label: 'Light'}, {value: 'dark', label: 'Dark'}] as const;
// The scheme of the one picture below the width sm. At sm and wider both pictures show and the control is hidden.
const shown = ref<typeof schemes[number]['value']>('light');
// The shields: shields/networks.json of map-jr/map-jr-styles lists 780 networks of 76 countries and territories (2026-12-08).
const points: {icon: string; title: string; to?: string; link?: string; text: string; more?: {to: string; link: string}}[] = [
    {icon: 'i-lucide-sun-moon', title: 'Light and dark in one style', to: '/guide/color-scheme', link: 'Styles and dark mode',
        text: 'Each style has colors for light mode and for dark mode. The map, its controls and its popups can follow the setting of the user.'},
    {icon: 'i-lucide-shield', title: 'Road shields of more than 70 countries',
        text: 'Each road number is on a shield with the shape and the colors of the real sign. The styles use the shield definitions of OSM Americana.'},
    {icon: 'i-lucide-server', title: 'A small first view', to: '/guide/server-rendering', link: 'Render on the server',
        text: 'When your server draws the first view, the style leaves out small details, so the image adds little to the size of your page.', more: {to: '/ssr', link: 'Tune the first view'}},
];
</script>

<template>
  <div class="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14">
    <div>
      <div class="home-card p-3">
        <div class="relative grid grid-cols-1 gap-2 sm:grid-cols-2" data-home-style-previews>
          <div class="absolute top-2 right-2 z-10 sm:hidden" data-home-style-toggle>
            <SegmentedControl v-model="shown" :items="schemes" label="Color scheme of the image" />
          </div>
          <template v-for="style in styles" :key="style.name">
            <figure v-for="{value: scheme} in schemes" :key="`${style.name}-${scheme}`" class="min-w-0" :class="{'max-sm:hidden': shown !== scheme}" :data-scheme="scheme">
              <img :src="`/home/style-${style.name}-${scheme}.svg`" :alt="`The style ${style.label}, ${scheme}`" width="360" height="240" loading="lazy" decoding="async" class="block aspect-[3/2] w-full border border-accented bg-(--site-sheet) object-cover">
              <figcaption class="mt-1 truncate figure-text text-muted">{{ style.label }}, {{ scheme }}</figcaption>
            </figure>
          </template>
        </div>
      </div>
      <p class="mt-3 home-note">You can try each style on <a href="#top" class="underline">the map at the top of this page</a>.</p>
    </div>

    <div class="grid content-start gap-6">
      <UPageFeature v-for="point in points" :key="point.title" :icon="point.icon" :title="point.title" orientation="horizontal" :as="{title: 'h3'}" :ui="{title: 'home-heading text-lg text-wrap', description: 'mt-1.5 home-text text-toned'}">
        <template #description>
          <!-- eslint-disable-next-line vue/no-v-html -- the text of this file, not input -->
          <p v-html="point.text" />
          <div v-if="point.to || point.more" class="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
            <ULink v-if="point.to" :to="point.to" class="text-sm font-medium text-primary hover:underline">{{ point.link }} →</ULink>
            <ULink v-if="point.more" :to="point.more.to" class="text-sm font-medium text-primary hover:underline" data-home-tune>{{ point.more.link }} →</ULink>
          </div>
        </template>
      </UPageFeature>
    </div>
  </div>
</template>
