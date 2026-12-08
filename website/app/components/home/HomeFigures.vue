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
</script>

<template>
  <div class="grid grid-cols-1 gap-5 md:grid-cols-3">
    <article class="home-card home-figure-card" data-figure="size">
      <p class="home-figure-number" data-home-smaller>{{ smaller('main') }} smaller</p>
      <h3>download than MapLibre GL JS</h3>
      <p>A map with <code>@map-jr/map-jr-gl</code> downloads <span data-home-size>{{ kb(home.sizes.main.total) }}</span> KB (gzip), and one with <code>@map-jr/map-jr-gl/maplibre-compat</code> {{ kb(home.sizes.compat.total) }} KB ({{ smaller('compat') }} smaller). MapLibre GL JS {{ site.maplibre.version }} downloads {{ kb(home.sizes.maplibre.total) }} KB.</p>
      <UButton to="/guide/size-and-speed" variant="link" trailing-icon="i-lucide-arrow-right" class="px-0">Size and speed</UButton>
    </article>

    <article class="home-card home-figure-card" data-figure="speed">
      <p class="home-figure-number">{{ percent(home.speed.loadRatio[0]!) }} to {{ percent(home.speed.loadRatio[1]!) }}</p>
      <h3>of the time of MapLibre GL JS to idle</h3>
      <p>The map draws in a worker, so the page stays free while it loads and moves. The figure is from {{ home.speed.rows }} browsers on {{ home.speed.systems }} systems on {{ home.speed.date }}.</p>
      <UButton to="/guide/size-and-speed#speed-in-browsers" variant="link" trailing-icon="i-lucide-arrow-right" class="px-0">Speed in browsers</UButton>
    </article>

    <article class="home-card home-figure-card" data-figure="render-tests">
      <p class="home-figure-number" data-home-render-tests>{{ shareOf(renderTests) }}</p>
      <h3>of the render tests of MapLibre GL JS drawn the same or nearly the same</h3>
      <p>The map draws {{ share(renderTests) }} render tests the same or nearly the same, and it passes {{ shareOf(expressions) }} of the expression tests of MapLibre GL JS ({{ share(expressions) }}).</p>
      <UButton to="/reference/maplibre-differences" variant="link" trailing-icon="i-lucide-arrow-right" class="px-0">Every difference from MapLibre GL JS</UButton>
    </article>
  </div>
</template>

<style>
.home-figure-card { align-items: flex-start; gap: 0.5rem; padding: 1.25rem 1.25rem 0.75rem; }
/* The font of the system, which the labels of the elevation styles use. */
.home-figure-number { font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; font-weight: 600; font-size: 2.75rem; line-height: 1.05; color: var(--ui-primary); font-variant-numeric: tabular-nums; }
.home-figure-card h3 { font-size: 1.25rem; line-height: 1.25; color: var(--ui-text-highlighted); }
.home-figure-card p:not(.home-figure-number) { flex: 1; font-size: 0.9375rem; line-height: 1.55; color: var(--ui-text-toned); text-wrap: pretty; }
</style>
