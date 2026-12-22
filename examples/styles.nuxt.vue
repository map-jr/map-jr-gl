<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules: ['@map-jr/map-jr-gl/nuxt'].

const elevation = 'https://styles.map-jr.org/1/elevation.json';
const entries = [
  {label: 'Elevation', style: elevation, colorSchemes: true},
  {label: 'Elevation flat', style: elevation, terrain: null, globalState: {relief: false}, colorSchemes: true},
];

const entry = shallowRef(entries[0]);
const scheme = ref('auto');
const controls = [stylesControl({entries, onStyleChange: chosen => { entry.value = chosen; }}), navigationControl()];
</script>

<template>
  <div style="height: 400px">
    <MapJr :map-style="entry.style" :terrain="entry.terrain" :global-state="entry.globalState" v-model:color-scheme="scheme"
      :initial-view="{center: [7.6586, 45.9763], zoom: 11.8, pitch: 72, bearing: 30}" :controls="controls"
      :attribution="{compact: true}" />
  </div>
  <p>{{ entry.label }}, {{ scheme }}</p>
</template>
