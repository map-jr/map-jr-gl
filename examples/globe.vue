<script setup>
import {useTemplateRef} from 'vue';
import {MapJr, MapOverlay} from '@map-jr/map-jr-gl/vue';
import {globe, navigation} from '@map-jr/map-jr-gl/controls';

const cities = [
  {name: 'New York', center: [-74.0, 40.7]},
  {name: 'Nairobi', center: [36.8, -1.3]},
  {name: 'Tokyo', center: [139.7, 35.7]},
];
const projection = {type: 'globe'};
const sky = {'space-color': '#010b19', 'star-intensity': 0.6};
const controls = [navigation(), globe()];
const map = useTemplateRef('map');
</script>

<template>
  <div style="height: 500px">
    <MapJr
      ref="map"
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [10, 30], zoom: 1.5}"
      :projection="projection"
      :sky="sky"
      :controls="controls"
      :attribution="{compact: true}"
    >
      <MapOverlay v-for="city in cities" :key="city.name" :lng-lat="city.center" anchor="bottom" />
    </MapJr>
  </div>
  <button v-for="city in cities" :key="city.name" @click="map.moveTo({center: city.center, duration: 2000})">
    {{ city.name }}
  </button>
</template>
