<!--
  What a reader gives up with the library, in one list. The items follow "What is not available" and "Custom layers" of
  docs/reference/maplibre-differences.md, docs/guide/browser-support.md and "What the server renderer does not draw" of
  docs/reference/server.md. The figures are those of docs/status.json (`site.home`): the render tests and the frame rate of a
  moving map in the last run of the workflow Browsers.
-->
<script setup lang="ts">
const {site} = useAppConfig();
const home = site.home;
const share = (start: string) => {
    const row = home.checks.find(candidate => candidate.area.startsWith(start));
    return row ? `${row.passing.toLocaleString('en')} of ${row.total.toLocaleString('en')}` : '';
};
const ratio = (value: number) => value.toLocaleString('en', {maximumFractionDigits: 2});
</script>

<template>
  <div class="home-limit">
    <ul>
      <li>It does not do all that MapLibre GL JS does. It draws {{ share('MapLibre render tests, the same or near') }} render tests of MapLibre GL JS the same or nearly the same, and it does not validate a style.</li>
      <li>A custom layer, such as deck.gl in its interleaved mode, needs the compat entry and <code>renderer: 'main'</code>.</li>
      <li>The frame rate of a moving map was {{ ratio(home.speed.movingRatio[0]!) }} to {{ ratio(home.speed.movingRatio[1]!) }} times that of MapLibre GL JS on {{ home.speed.date }}, and lower in {{ home.speed.movingLower }} of {{ home.speed.rows }} browsers.</li>
      <li>The server renderer does not draw <code>heatmap</code> and <code>color-relief</code> layers, walls and roofs of <code>fill-extrusion</code> layers, or the projection <code>equal-earth</code>.</li>
      <li>A browser needs WebGL2, and the version {{ site.version }} can change the API before 1.0.</li>
    </ul>
    <UButton to="/reference/maplibre-differences" variant="link" trailing-icon="i-lucide-arrow-right" class="px-0">Every difference from MapLibre GL JS</UButton>
  </div>
</template>

<style>
.home-limit { display: flex; flex-direction: column; align-items: flex-start; gap: 0.75rem; padding: 1.25rem 1.5rem; border: 1px dashed var(--ui-border-inverted); background: var(--ui-bg); }
.home-limit ul { list-style: disc; padding-inline-start: 1.125rem; display: grid; gap: 0.5rem; }
.home-limit li { font-size: 0.9375rem; line-height: 1.55; color: var(--ui-text-toned); text-wrap: pretty; }
.home-limit li::marker { color: var(--ui-text-dimmed); }
.home-limit code { font-family: var(--font-mono); font-size: 0.875em; color: var(--site-code-fg); overflow-wrap: anywhere; }
</style>
