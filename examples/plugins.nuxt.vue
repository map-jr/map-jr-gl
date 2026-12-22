<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules: ['@map-jr/map-jr-gl/nuxt'].
// The map fills its parent element, so give the parent a height.
import {plugin} from '@map-jr/map-jr-gl/maplibre-compat';
import {MapboxOverlay} from '@deck.gl/mapbox';
import {ArcLayer} from '@deck.gl/layers';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const office = [-74.0105, 40.7075];
const trips = [
  {from: [-73.9857, 40.7484], riders: 9},
  {from: [-73.9897, 40.6925], riders: 6},
  {from: [-74.0324, 40.7196], riders: 4},
  {from: [-73.957, 40.7143], riders: 3},
];

const overlay = new MapboxOverlay({
  layers: [
    new ArcLayer({
      id: 'trips',
      data: trips,
      getSourcePosition: trip => trip.from,
      getTargetPosition: office,
      getSourceColor: [47, 127, 209],
      getTargetColor: [214, 69, 61],
      getWidth: trip => trip.riders,
    }),
  ],
});
const plugins = [plugin(overlay)];
</script>

<template>
  <MapJr
    :map-style="style"
    :initial-view="{center: [-74, 40.715], zoom: 11.8, pitch: 50}"
    :attribution="{compact: true}"
    :plugins="plugins"
  />
</template>
