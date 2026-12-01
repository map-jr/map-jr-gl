<!--
  The section about the styles of https://styles.map-jr.org/1/ (the repository map-jr/map-jr-styles). The text follows the
  README of that repository. The figure draws the shield templates of shields/shapes.mjs (components/home/HomeShield.vue) for a route
  number that the visitor sets, in the colors of five networks of shields/shields.mjs. Build/styles.ts reads both from the
  checkout of that repository (`site.shields`), so the figure follows each release. The labels of the figure use the font
  stack of the elevation styles, so they show the font of the visitor's system.
-->
<script setup lang="ts">
import type {Shields} from '~~/build/styles';
const maxRoute = 99999;
const route = ref(80);
const step = (by: number) => { route.value = Math.min(maxRoute, Math.max(1, (Number(route.value) || 0) + by)); };
const shown = computed(() => String(Math.min(maxRoute, Math.max(1, Math.round(Number(route.value)) || 1))));
// The shapes and the networks of the figure, from the checkout of map-jr-styles (build/styles.ts).
const {site} = useAppConfig();
const figure = (site as {shields?: Shields}).shields;
const shields = (figure?.looks ?? []).map(look => ({...look, shape: figure!.shapes[look.shape]!}));
// The largest number of characters that a shape has a template for: a longer number gets the largest template.
const limits = [...new Set(shields.map(shield => shield.shape.sizes.at(-1)!))].sort((a, b) => a - b);
const code = `createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation.json',
  colorScheme: 'auto',
  globalState: {language: 'de', 'elevation-unit': 'm'},
});`;
const systemFont = 'system-ui, "Segoe UI", Roboto, sans-serif';

const items = [
    {icon: 'i-lucide-type', title: 'Fonts of the system', text: 'The three elevation styles have no <code>glyphs</code>. The labels use the font of the system (SF Pro, Segoe UI, Roboto), and the map requests no font files.'},
    {icon: 'i-lucide-sun-moon', title: 'Light and dark in one style', text: 'Each elevation style has a light and a dark branch. The map chooses the branch from <code>colorScheme</code>, and loads no second style.'},
    {icon: 'i-lucide-languages', title: 'The language of the names', text: 'The global state <code>language</code> takes a language code of the tiles, such as <code>de</code> or <code>ja</code>. Without it, a name in a script other than Latin also shows its Latin form.'},
    {icon: 'i-lucide-shield', title: 'Road shields', text: 'A shield has one SVG template for each number of characters, and the number is set in the middle, so a shield does not stretch. 700 road networks and 120 variants of them have the colors of their signs, from the definitions of OSM Americana. For 229 of them the style loads the artwork of OSM Americana as an image by URL when a road in view has the network, and draws the plate until the artwork has loaded. The artwork needs Map Jr. GL 0.12.0 or later.'},
    {icon: 'i-lucide-shapes', title: 'Icons inside the style', text: 'The icons are SVG templates in the style, and a layer gives them their colors. A POI icon is a badge: a white glyph on a disc in the color of its category. The map requests no sprite.'},
    {icon: 'i-lucide-server', title: 'A small first view', text: 'Each layer says what the server renderer keeps of it for the first view. With tiles two zooms lower, that SVG is 4 to 12 KB with gzip in most of the views that were measured.'},
];
</script>

<template>
  <div class="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
    <div>
      <div class="home-card">
        <div class="home-figure min-h-0!">
          <div class="flex items-center justify-between gap-3">
            <label for="home-route" class="label-text text-muted">Route number</label>
            <div class="flex items-stretch">
              <UButton icon="i-lucide-minus" color="neutral" variant="outline" size="sm" aria-label="One lower" class="rounded-none" data-home-route-down @click="step(-1)" />
              <input id="home-route" v-model.number="route" type="number" min="1" :max="maxRoute" inputmode="numeric" class="home-route w-20 border-y border-accented bg-default px-2 py-1 text-center font-mono text-sm text-highlighted focus:outline-2 focus:outline-primary" data-home-route>
              <UButton icon="i-lucide-plus" color="neutral" variant="outline" size="sm" aria-label="One higher" class="rounded-none" data-home-route-up @click="step(1)" />
            </div>
          </div>
          <div class="mt-5 flex flex-wrap items-end justify-between gap-x-2 gap-y-4" data-home-shields>
            <figure v-for="shield in shields" :key="shield.network" class="flex flex-col items-center gap-2">
              <HomeShield :shape="shield.shape" :text="shown" :background="shield.background" :border="shield.border" :color="shield.color" :text-color="shield.text" :text-size="figure!.textSize" :font-family="systemFont" />
              <figcaption class="figure-text text-muted">{{ shield.name }}</figcaption>
            </figure>
          </div>
          <p class="mt-4 figure-text text-muted">Each shape has a template for each number of characters, up to {{ limits.join(' or ') }} depending on the shape. A longer number gets the largest template and is wider than the shield.</p>
        </div>
        <div class="border-b border-accented bg-(--site-sheet) px-5 py-4">
          <span class="label-text text-muted">A label in the font of your system</span>
          <p class="mt-2 text-2xl text-highlighted" :style="{fontFamily: systemFont, fontWeight: 600}">Vierwaldstättersee</p>
          <p class="text-base text-toned italic" :style="{fontFamily: systemFont}">Lake Lucerne · 434 m</p>
        </div>
        <div class="px-5 py-4">
          <HomeCode :code="code" />
        </div>
      </div>
      <p class="mt-4 text-sm text-muted">Change the style, the colors and the language on <a href="#top" class="underline">the map at the top of this page</a>.</p>
    </div>

    <div>
      <p class="max-w-2xl text-lg text-pretty text-toned">The styles at <code class="font-mono text-[0.9em]">styles.map-jr.org</code> are made for the library. Elevation is a terrain map in full color, and it has two more forms. The five styles of OpenFreeMap are there too. Each style is one JSON file.</p>
      <ul class="home-list mt-6 grid grid-cols-1 gap-x-8 sm:grid-cols-2">
        <li v-for="item in items" :key="item.title" class="flex gap-3 border-t border-default py-4">
          <UIcon :name="item.icon" class="mt-0.5 size-5 shrink-0 text-primary" />
          <div class="min-w-0">
            <h3 class="font-sans! text-base font-medium text-highlighted">{{ item.title }}</h3>
            <!-- eslint-disable-next-line vue/no-v-html -- the text of this file, not input -->
            <p class="mt-1 text-sm text-pretty text-toned" v-html="item.text" />
          </div>
        </li>
      </ul>
      <p class="mt-4 max-w-2xl text-sm text-pretty text-muted">The three elevation styles also have a version for MapLibre GL JS 5.16 or later, with a sprite and glyph files. The package <code class="font-mono">@map-jr/styles</code> on npm has the same files.</p>
      <div class="mt-5 flex flex-wrap gap-3">
        <UButton to="/styles" trailing-icon="i-lucide-arrow-right">See every style</UButton>
        <UButton to="https://github.com/map-jr/map-jr-styles" target="_blank" color="neutral" variant="outline" icon="i-simple-icons-github">map-jr-styles</UButton>
      </div>
    </div>
  </div>
</template>

<style>
/* The buttons beside the field step the number, so the arrows of the browser are not shown. */
.home-route { appearance: textfield; }
.home-route::-webkit-inner-spin-button, .home-route::-webkit-outer-spin-button { appearance: none; margin: 0; }
</style>
