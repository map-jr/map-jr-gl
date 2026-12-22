<!--
  The section of the home page on moving a page from MapLibre GL JS to the compat entry (#3863): the change of the imports
  as a diff, which deletes the import of the CSS file, and the button that copies the migration prompt (HomeCopyPrompt.vue).
  The text follows docs/migrate/from-maplibre.md and docs/reference/maplibre-compat.md.
-->
<script setup lang="ts">
// Inline code in the text of the section.
const code = 'font-mono text-[0.875em] wrap-anywhere text-(--site-code-fg)';
const importDiff = `- import {Map} from 'maplibre-gl';
- import 'maplibre-gl/dist/maplibre-gl.css';
+ import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

  const map = new Map({
    container: 'map',
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    center: [-74.0065, 40.7085],
    zoom: 13,
  });`;
</script>

<template>
  <section class="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14" aria-labelledby="home-compat" data-home-section="compat">
    <div>
      <h2 id="home-compat" class="home-title">Move from MapLibre GL JS</h2>
      <p class="mt-4 home-lead">The entry <code :class="code">@map-jr/map-jr-gl/maplibre-compat</code> uses the same API as MapLibre GL JS, so code and plugins that were written for that library keep their calls.</p>
      <p class="mt-3 home-lead">Queries return a promise, so each call of <code :class="code">queryRenderedFeatures</code> and <code :class="code">querySourceFeatures</code> needs <code :class="code">await</code>.</p>
      <div class="mt-6 flex flex-wrap gap-3">
        <UButton to="/migrate/from-maplibre" trailing-icon="i-lucide-arrow-right">Migration guide</UButton>
        <HomeCopyPrompt color="neutral" variant="outline" />
      </div>
    </div>
    <div class="home-card self-start">
      <HomeCode class="m-0 bg-(--site-sheet) px-5 py-4.5" :code="importDiff" aria-label="The change of the imports" data-home-compat-diff />
    </div>
  </section>
</template>

