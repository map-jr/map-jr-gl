<script setup>
import {ref, useTemplateRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';
import {navigation, terrain} from '@map-jr/map-jr-gl/controls';

const relief = ref({source: 'dem', exaggeration: 1.5});
const sources = {
  // The height of the ground at each position.
  dem: {
    type: 'raster-dem',
    tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
    encoding: 'terrarium',
    tileSize: 512,
    maxzoom: 12,
    attribution: '© Mapterhorn',
  },
  // A line every 100 meters, and a major line every 500 meters.
  contours: {type: 'contour', source: 'dem', thresholds: {11: [100, 500]}},
};
const layers = [
  {
    id: 'heights',
    type: 'color-relief',
    source: 'dem',
    before: 'water',
    paint: {
      'color-relief-color': [
        'interpolate', ['linear'], ['elevation'],
        1500, '#b9d3a0', 2300, '#ece3b8', 3000, '#d3bfa6', 3800, '#ffffff',
      ],
    },
  },
  {
    id: 'hills',
    type: 'hillshade',
    source: 'dem',
    before: 'water',
    paint: {'hillshade-exaggeration': 0.2},
  },
  {
    id: 'contour-lines',
    type: 'line',
    source: 'contours',
    'source-layer': 'contours',
    before: 'water',
    paint: {'line-color': '#8a6f55', 'line-width': ['match', ['get', 'level'], 1, 1.2, 0.4]},
  },
];
const controls = [
  navigation(),
  terrain({source: 'dem', exaggeration: 1.5, onTerrainChange: value => (relief.value = value)}),
];

const map = useTemplateRef('map');
const meters = ref(null);

async function readHeight(event) {
  meters.value = await map.value.queryElevation(event.lngLat);
}
</script>

<template>
  <div style="height: 500px">
    <MapJr
      ref="map"
      map-style="https://tiles.openfreemap.org/styles/positron"
      :initial-view="{center: [7.6586, 45.9763], zoom: 12.4, pitch: 60, bearing: 25}"
      :sources="sources"
      :terrain="relief"
      :layers="layers"
      :controls="controls"
      :attribution="{compact: true}"
      @click="readHeight"
    />
  </div>
  <p v-if="meters === null">Click the map to read the height of the ground.</p>
  <p v-else>Height: {{ Math.round(meters) }} m</p>
</template>
