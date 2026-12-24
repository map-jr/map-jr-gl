<!--
  The block of framework code of the home page: the same map in each form of the package (the adapters for Vue, React and
  Svelte, the element <map-jr> and the main API in plain JavaScript), as tabs.
-->
<script setup lang="ts">
// Adapters: the same map in each form.
const style = 'https://styles.map-jr.org/1/elevation.json';
const forms = [
    {id: 'vue', label: 'Vue', code: `<script setup>
import {ref} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const view = ref({center: [-122.33, 37.77], zoom: 10});
<\/script>

<template>
  <div style="height: 400px">
    <MapJr
      v-model:view="view"
      map-style="${style}"
      color-scheme="auto"
    />
  </div>
  <p>Zoom {{ view.zoom.toFixed(1) }}</p>
</template>`},
    {id: 'react', label: 'React', code: `import {MapJr, useMapState} from '@map-jr/map-jr-gl/react';

function Zoom() {
  const zoom = useMapState(state => state.view.zoom);
  return <p>Zoom {zoom?.toFixed(1)}</p>;
}

export function CityMap() {
  return (
    <div style={{height: 400}}>
      <MapJr
        mapStyle="${style}"
        initialView={{center: [-122.33, 37.77], zoom: 10}}
        colorScheme="auto"
      >
        <Zoom />
      </MapJr>
    </div>
  );
}`},
    {id: 'svelte', label: 'Svelte', code: `<script>
  import {mapJr, mapState} from '@map-jr/map-jr-gl/svelte';

  let map = $state(null);
  const description = {
    style: '${style}',
    initialView: {center: [-122.33, 37.77], zoom: 10},
    colorScheme: 'auto',
  };
  const live = $derived(map && mapState(map));
<\/script>

<div
  {@attach mapJr({description, ready: instance => (map = instance)})}
  style="height: 400px"
></div>
{#if live}<p>Zoom {$live.view.zoom.toFixed(1)}</p>{/if}`},
    {id: 'element', label: '<map-jr>', code: `<map-jr
  map-style="${style}"
  center="-122.33,37.77"
  zoom="10"
  style="height: 400px"
></map-jr>

<script type="module">
  import '@map-jr/map-jr-gl/element';
<\/script>`},
    {id: 'js', label: 'JavaScript', code: `import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: '${style}',
  initialView: {center: [-122.33, 37.77], zoom: 10},
  colorScheme: 'auto',
});

// Changes only the fields that you pass.
map.patch({colorScheme: 'dark'});

// Runs each time the zoom changes.
map.state.subscribe(
  state => state.view.zoom,
  zoom => console.log(zoom),
);`},
];
const items = forms.map(item => ({label: item.label, value: item.id, code: item.code}));
const form = ref('vue');
</script>

<template>
  <div class="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
    <div>
      <h2 id="home-frameworks" class="home-title">Use Map Jr. GL with your framework</h2>
      <p class="mt-4 home-lead">You describe everything that the map shows, such as its style, its data and its controls. When your data changes, pass the new value, and the map updates to match.</p>
      <p class="mt-3 home-lead">There is a component for Vue and for React, a module for Nuxt and an attachment for Svelte. Any other page can use the HTML element <code class="font-mono text-[0.9em]">&lt;map-jr&gt;</code>.</p>
      <UButton to="/guide/getting-started" variant="link" trailing-icon="i-lucide-arrow-right" class="mt-4 px-0">Quick start</UButton>
    </div>
    <div class="home-card">
      <UTabs
        v-model="form" :items="items" variant="link" :unmount-on-hide="false" aria-label="Form of the code"
        :ui="{root: 'gap-0', list: 'overflow-x-auto border-accented bg-(--site-sheet) p-0', indicator: 'h-0.5 -bottom-px', trigger: 'rounded-none px-3 py-2 text-[0.8125rem] hover:data-[state=inactive]:not-disabled:text-highlighted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary', content: 'focus-visible:outline-none'}"
      >
        <template #content="{item}">
          <HomeCode :code="item.code" tabindex="0" class="h-80 overflow-auto! bg-(--site-pre-bg) p-4" />
        </template>
      </UTabs>
    </div>
  </div>
</template>
