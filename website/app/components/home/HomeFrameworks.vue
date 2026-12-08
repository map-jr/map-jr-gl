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
  use:mapJr={{description, ready: instance => (map = instance)}}
  style="height: 400px"
></div>
{#if live}<p>Zoom {$live.view.zoom.toFixed(1)}</p>{/if}`},
    {id: 'element', label: '<map-jr>', code: `<script
  type="module"
  src="https://unpkg.com/@map-jr/map-jr-gl/dist/element.js"
><\/script>

<map-jr
  map-style="${style}"
  center="-122.33,37.77"
  zoom="10"
  style="height: 400px"
></map-jr>`},
    {id: 'js', label: 'JavaScript', code: `import {createMap} from '@map-jr/map-jr-gl';

const description = {
  style: '${style}',
  initialView: {center: [-122.33, 37.77], zoom: 10},
  colorScheme: 'auto',
};
const map = createMap('map', description);

// A change is the complete description again.
map.update({...description, colorScheme: 'dark'});

// The state of the map is a store.
map.state.subscribe(
  state => state.view.zoom,
  zoom => console.log(zoom),
);`},
];
const form = ref('vue');
const formCode = computed(() => forms.find(item => item.id === form.value)!.code);
</script>

<template>
  <div class="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-14">
    <div>
      <h2 id="home-frameworks" class="home-title">One description, in your framework</h2>
      <p class="mt-5 max-w-xl text-lg text-pretty text-toned">A map is one description, and the library applies what a new description changes. The state of the map is a store that your code watches. The package has components for Vue, Nuxt, React and Svelte, and the element <code class="font-mono text-[0.9em]">&lt;map-jr&gt;</code> for a page with no framework.</p>
      <UButton to="/guide/which-entry" variant="link" trailing-icon="i-lucide-arrow-right" class="mt-3 px-0">Which entry to use</UButton>
    </div>
    <div class="home-card">
      <div class="flex overflow-x-auto border-b border-accented bg-(--site-sheet)" role="tablist" aria-label="Form of the code">
        <button v-for="item in forms" :id="`home-form-${item.id}`" :key="item.id" type="button" role="tab" :aria-selected="form === item.id" aria-controls="home-form-code" class="home-tab shrink-0 px-3!" @click="form = item.id">{{ item.label }}</button>
      </div>
      <HomeCode id="home-form-code" :code="formCode" role="tabpanel" :aria-labelledby="`home-form-${form}`" tabindex="0" class="h-80 overflow-auto! bg-(--site-pre-bg) p-4" />
    </div>
  </div>
</template>
