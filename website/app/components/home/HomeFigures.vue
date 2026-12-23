<!--
  The three figures of the home page against MapLibre GL JS: the download, the time to idle, and the render tests.
  Every number comes from docs/status.json through the app config (`site.home`, nuxt.config.ts): the sizes that `pnpm status`
  computes from the built files, the last run of the workflow Browsers, and the render tests of MapLibre GL JS. The page measures nothing itself.
-->
<script setup lang="ts">
const {site} = useAppConfig();
const home = site.home;
const kb = (bytes: number) => (bytes / 1024).toLocaleString('en', {minimumFractionDigits: 1, maximumFractionDigits: 1});
// How many times faster Map Jr. GL is than MapLibre GL JS, from the ratio of the two times, to one decimal.
const faster = (ratio: number) => (1 / ratio).toFixed(1) + '×';
// How many times smaller the download of an entry is than that of MapLibre GL JS, to one decimal.
const smaller = (entry: 'main' | 'compat') => (home.sizes.maplibre.total / home.sizes[entry].total).toFixed(1) + '×';
const check = (start: string) => home.checks.find(candidate => candidate.area.startsWith(start));
const renderTests = check('MapLibre render tests, the same or near');
// The share of the tests that pass, to one decimal.
const shareOf = (row?: {passing: number; total: number}) => row ? (row.passing / row.total * 100).toFixed(1) + '%' : '';
// The figure is in the font of the system, which the labels of the elevation styles use.
const card = {root: 'home-card rounded-none', container: 'gap-y-2 px-5 pt-5 pb-3 sm:px-5 sm:pt-5 sm:pb-3', leading: 'mb-0', body: 'flex flex-col gap-2', title: 'home-heading text-lg text-wrap', description: 'home-text text-toned', footer: 'pt-1'};
const number = 'home-figure-number font-sans text-3xl/tight font-semibold text-primary tabular-nums';
</script>

<template>
  <div class="grid grid-cols-1 gap-5 md:grid-cols-3">
    <UPageCard variant="ghost" :as="{title: 'h3'}" :ui="card" data-figure="size">
      <template #leading><p :class="number" data-home-smaller>{{ smaller('main') }} smaller</p></template>
      <template #title>Download size</template>
      <template #description>A map downloads <span data-home-size>{{ kb(home.sizes.main.total) }}</span> KB of code, compressed with gzip. MapLibre GL JS {{ site.maplibre.version }} downloads {{ kb(home.sizes.maplibre.total) }} KB. The MapLibre compat entry of Map Jr. GL downloads {{ kb(home.sizes.compat.total) }} KB.</template>
      <template #footer><UButton to="/reference/size-and-speed" variant="link" trailing-icon="i-lucide-arrow-right" class="px-0">Size and speed</UButton></template>
    </UPageCard>

    <UPageCard variant="ghost" :as="{title: 'h3'}" :ui="card" data-figure="speed">
      <template #leading><p :class="number">{{ faster(home.speed.loadRatio[1]!) }} to {{ faster(home.speed.loadRatio[0]!) }} faster</p></template>
      <template #title>Time to show the complete map</template>
      <template #description>The rest of your page stays responsive while the map loads and moves. The figures are from Chromium, Firefox and WebKit on macOS, Linux and Windows.</template>
      <template #footer><UButton to="/reference/size-and-speed#speed-in-browsers" variant="link" trailing-icon="i-lucide-arrow-right" class="px-0">Speed in browsers</UButton></template>
    </UPageCard>

    <UPageCard variant="ghost" :as="{title: 'h3'}" :ui="card" data-figure="render-tests">
      <template #leading><p :class="number" data-home-render-tests>{{ shareOf(renderTests) }}</p></template>
      <template #title>Render tests that look the same or nearly the same</template>
      <template #description>MapLibre GL JS has {{ renderTests?.total.toLocaleString('en') }} tests of how it draws a style. Map Jr. GL draws {{ renderTests?.passing.toLocaleString('en') }} of them the same or nearly the same.</template>
      <template #footer><UButton to="/migrate/maplibre-differences" variant="link" trailing-icon="i-lucide-arrow-right" class="px-0">Differences from MapLibre GL JS</UButton></template>
    </UPageCard>
  </div>
</template>
