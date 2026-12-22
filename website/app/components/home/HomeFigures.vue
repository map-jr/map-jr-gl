<!--
  The three figures of the home page against MapLibre GL JS: the download, the time to idle, and the render tests.
  Every number comes from docs/status.json through the app config (`site.home`, nuxt.config.ts): the sizes that `pnpm status`
  computes from the built files, the last run of the workflow Browsers, and the render tests and the expression tests of
  MapLibre GL JS. The page measures nothing itself.
-->
<script setup lang="ts">
const {site} = useAppConfig();
const home = site.home;
const kb = (bytes: number) => (bytes / 1024).toLocaleString('en', {minimumFractionDigits: 1, maximumFractionDigits: 1});
const percent = (share: number) => Math.round(share * 100) + '%';
// How many times smaller the download of an entry is than that of MapLibre GL JS, to one decimal.
const smaller = (entry: 'main' | 'compat') => (home.sizes.maplibre.total / home.sizes[entry].total).toFixed(1) + '×';
const check = (start: string) => home.checks.find(candidate => candidate.area.startsWith(start));
const renderTests = check('MapLibre render tests, the same or near');
const expressions = check('MapLibre expression tests');
// The share of the tests that pass, to one decimal.
const shareOf = (row?: {passing: number; total: number}) => row ? (row.passing / row.total * 100).toFixed(1) + '%' : '';
const share = (row?: {passing: number; total: number}) => row ? `${row.passing.toLocaleString('en')} of ${row.total.toLocaleString('en')}` : '';
// The figure is in the font of the system, which the labels of the elevation styles use.
const card = {root: 'home-card rounded-none', container: 'gap-y-2 px-5 pt-5 pb-3 sm:px-5 sm:pt-5 sm:pb-3', leading: 'mb-0', body: 'flex flex-col gap-2', title: 'home-heading text-lg text-wrap', description: 'home-text text-toned', footer: 'pt-1'};
const number = 'home-figure-number font-sans text-3xl/tight font-semibold text-primary tabular-nums';
</script>

<template>
  <div class="grid grid-cols-1 gap-5 md:grid-cols-3">
    <UPageCard variant="ghost" :as="{title: 'h3'}" :ui="card" data-figure="size">
      <template #leading><p :class="number" data-home-smaller>{{ smaller('main') }} smaller</p></template>
      <template #title>download than MapLibre GL JS</template>
      <template #description>A map with <code>@map-jr/map-jr-gl</code> downloads <span data-home-size>{{ kb(home.sizes.main.total) }}</span> KB (gzip), and one with <code>@map-jr/map-jr-gl/maplibre-compat</code> {{ kb(home.sizes.compat.total) }} KB ({{ smaller('compat') }} smaller). MapLibre GL JS {{ site.maplibre.version }} downloads {{ kb(home.sizes.maplibre.total) }} KB.</template>
      <template #footer><UButton to="/reference/size-and-speed" variant="link" trailing-icon="i-lucide-arrow-right" class="px-0">Size and speed</UButton></template>
    </UPageCard>

    <UPageCard variant="ghost" :as="{title: 'h3'}" :ui="card" data-figure="speed">
      <template #leading><p :class="number">{{ percent(home.speed.loadRatio[0]!) }} to {{ percent(home.speed.loadRatio[1]!) }}</p></template>
      <template #title>of the time of MapLibre GL JS to idle</template>
      <template #description>The map draws in a worker, so the page stays free while it loads and moves. The figure is from {{ home.speed.rows }} browsers on {{ home.speed.systems }} systems on {{ home.speed.date }}.</template>
      <template #footer><UButton to="/reference/size-and-speed#speed-in-browsers" variant="link" trailing-icon="i-lucide-arrow-right" class="px-0">Speed in browsers</UButton></template>
    </UPageCard>

    <UPageCard variant="ghost" :as="{title: 'h3'}" :ui="card" data-figure="render-tests">
      <template #leading><p :class="number" data-home-render-tests>{{ shareOf(renderTests) }}</p></template>
      <template #title>of the render tests of MapLibre GL JS drawn the same or nearly the same</template>
      <template #description>The map draws {{ share(renderTests) }} render tests the same or nearly the same, and it passes {{ shareOf(expressions) }} of the expression tests of MapLibre GL JS ({{ share(expressions) }}).</template>
      <template #footer><UButton to="/reference/maplibre-differences" variant="link" trailing-icon="i-lucide-arrow-right" class="px-0">Every difference from MapLibre GL JS</UButton></template>
    </UPageCard>
  </div>
</template>
