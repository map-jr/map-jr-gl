<!--
  The section of the home page on moving a page from MapLibre GL JS to the compat entry (#3863): the change of the imports
  as a diff, which deletes the import of the CSS file, and three checks against MapLibre GL JS from docs/status.json through
  the app config (`site.home`, nuxt.config.ts). The text follows docs/migrate/from-maplibre.md and
  docs/reference/maplibre-compat.md.
-->
<script setup lang="ts">
const {site} = useAppConfig();
const home = site.home;

const importDiff = `- import {Map} from 'maplibre-gl';
- import 'maplibre-gl/dist/maplibre-gl.css';
+ import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

  const map = new Map({
    container: 'map',
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    center: [-74.0065, 40.7085],
    zoom: 13,
  });`;

// Three of the checks of docs/status.json, by the start of their names.
const check = (start: string, label: string) => {
    const row = home.checks.find(candidate => candidate.area.startsWith(start));
    return row ? [{label, ...row}] : [];
};
const checks = [
    ...check('Methods of the MapLibre `Map` class', 'Methods of Map'),
    ...check('MapLibre plugins, run in a browser', 'Plugins that were run'),
    ...check('Example pages of the MapLibre documentation', 'Example pages of the MapLibre docs'),
];
</script>

<template>
  <section class="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14" aria-labelledby="home-compat" data-home-section="compat">
    <div>
      <h2 id="home-compat" class="home-title">From MapLibre GL JS with a change of the imports</h2>
      <p class="mt-5 text-lg text-pretty text-toned">The entry <code class="home-compat-code">@map-jr/map-jr-gl/maplibre-compat</code> has the API of MapLibre GL JS, so code and plugins that were written for that library keep their calls. Change the import and delete the import of the CSS file: the map adds its own styles to the page and loads its own worker file.</p>
      <p class="mt-3 text-toned">Queries return a promise, so each call of <code class="home-compat-code">queryRenderedFeatures</code> and <code class="home-compat-code">querySourceFeatures</code> needs <code class="home-compat-code">await</code>.</p>
      <div class="mt-5 flex flex-wrap gap-3">
        <UButton to="/migrate/from-maplibre" trailing-icon="i-lucide-arrow-right">Migration guide</UButton>
        <UButton to="/reference/maplibre-compat" color="neutral" variant="outline">The compat entry</UButton>
      </div>
    </div>
    <div class="home-card">
      <HomeCode class="home-compat-diff" :code="importDiff" aria-label="The change of the imports" data-home-compat-diff />
      <div class="space-y-2.5 border-t border-accented px-5 py-4 figure-text">
        <div v-for="row in checks" :key="row.label">
          <div class="flex justify-between gap-3"><span class="text-muted">{{ row.label }}</span><span class="shrink-0 text-highlighted">{{ row.passing }} of {{ row.total }}</span></div>
          <div class="home-compat-bar mt-1"><div class="bg-primary" :style="{width: row.passing / row.total * 100 + '%'}" /></div>
        </div>
      </div>
    </div>
  </section>
</template>

<style>
.home-compat-code { font-family: var(--font-mono); font-size: 0.875em; color: var(--site-code-fg); overflow-wrap: anywhere; }
.home-compat-diff { margin: 0; padding: 1.125rem 1.25rem; background: var(--site-sheet); }
.home-compat-bar { height: 0.375rem; background: var(--ui-bg-accented); }
.home-compat-bar > div { height: 100%; }
</style>
