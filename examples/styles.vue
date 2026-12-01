<script setup>
// The map fills its parent element, so give the parent a height.
import {ref, shallowRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {navigation, styles} from '@map-jr/map-jr-gl/controls';

const elevation = 'https://styles.map-jr.org/1/elevation.json';
// `colorSchemes` gives an entry a light and a dark picture. `terrain: null` and `relief: false` turn off the terrain,
// the hillshade and the labels of peaks of the style, so that the map loads no elevation tiles.
const entries = [
  {label: 'Elevation', style: elevation, colorSchemes: true},
  {label: 'Elevation flat', style: elevation, terrain: null, globalState: {relief: false}, colorSchemes: true},
];

// The component passes `map-style`, `terrain` and `global-state` again at each change of another prop. `onStyleChange` keeps the
// chosen entry, and v-model writes the chosen scheme into `scheme`, so that the map keeps both.
const entry = shallowRef(entries[0]);
const scheme = ref('auto');
const controls = [styles({entries, onStyleChange: chosen => { entry.value = chosen; }}), navigation()];
</script>

<template>
  <MapJr :map-style="entry.style" :terrain="entry.terrain" :global-state="entry.globalState" v-model:color-scheme="scheme"
    :initial-view="{center: [7.6586, 45.9763], zoom: 11.8, pitch: 72, bearing: 30}" :controls="controls"
    :attribution="{compact: true}" />
  <p>{{ entry.label }}, {{ scheme }}</p>
</template>
