<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules: ['@map-jr/map-jr-gl/nuxt'].

const relief = ref({source: 'terrarium', exaggeration: 1.5});
const unit = ref('m');
const meters = ref(null);
const map = useTemplateRef('map');

const controls = [
  navigationControl(),
  terrainControl({source: 'terrarium', exaggeration: 1.5, onTerrainChange: value => (relief.value = value)}),
];
const height = computed(() => Math.round(unit.value === 'm' ? meters.value : meters.value * 3.28084));

async function readHeight(event) {
  meters.value = await map.value.queryElevation(event.lngLat);
}
</script>

<template>
  <div style="height: 500px">
    <MapJr
      ref="map"
      map-style="https://styles.map-jr.org/1/elevation.json"
      :initial-view="{center: [7.6586, 45.9763], zoom: 12.4, pitch: 60, bearing: 25}"
      :terrain="relief"
      :global-state="{'elevation-unit': unit}"
      :controls="controls"
      :attribution="{compact: true}"
      @click="readHeight"
    />
  </div>
  <button @click="unit = unit === 'm' ? 'ft' : 'm'">{{ unit === 'm' ? 'Show feet' : 'Show meters' }}</button>
  <p v-if="meters === null">Click the map to read a height.</p>
  <p v-else>Height: {{ height }} {{ unit }}</p>
</template>
