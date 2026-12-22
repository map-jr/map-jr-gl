<script setup>
// The map fills its parent element, so give the parent a height.
import {ref, useTemplateRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const sources = {admin: {type: 'vector', url: 'https://styles.map-jr.org/data/natural-earth-5.1.2.pmtiles'}};
const layers = [
  {id: 'states', type: 'line', source: 'admin', 'source-layer': 'states', minzoom: 3,
    paint: {'line-color': '#7c66dc', 'line-width': 0.6}},
  {id: 'countries', type: 'line', source: 'admin', 'source-layer': 'countries',
    paint: {'line-color': '#5746af', 'line-width': 2}},
];

const map = useTemplateRef('map');
const names = ref('');

async function showNames(event) {
  const features = await map.value.querySource('admin', event.lngLat);
  names.value = features.map(f => f.properties.name).join(', ');
}
</script>

<template>
  <MapJr
    ref="map"
    :map-style="style"
    :initial-view="{center: [-98, 39], zoom: 3.2}"
    :sources="sources"
    :layers="layers"
    :attribution="{compact: true}"
    @click="showNames"
  />
  <p>{{ names || 'Click the map to see the country and the state.' }}</p>
</template>
