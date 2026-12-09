<script setup>
// A page of a Nuxt app whose nuxt.config.ts has modules: ['@map-jr/map-jr-gl/nuxt'].
// The map fills its parent element, so give the parent a height.

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const boundaryFile = 'https://styles.map-jr.org/data/natural-earth-5.1.2.pmtiles';

// Additions to the style: a PMTiles file on a usual file host. The map reads the tiles that it needs with HTTP
// range requests.
const boundaries = {
  sources: {
    admin: {type: 'vector', url: 'pmtiles://' + boundaryFile},
  },
  layers: [
    {id: 'states', type: 'line', source: 'admin', 'source-layer': 'states', minzoom: 3,
      paint: {'line-color': '#7c66dc', 'line-width': 0.6, 'line-opacity': 0.6}},
    {id: 'countries', type: 'line', source: 'admin', 'source-layer': 'countries',
      paint: {'line-color': '#5746af', 'line-width': 2}},
  ],
};
// The legend is in a corner of the map. It takes no pointer events, so a click on it reaches the map.
const legend = 'position:absolute;top:8px;left:8px;z-index:1;pointer-events:none;display:flex;flex-direction:column;padding:7px 10px;border-radius:8px;background:#fffe;color:#222;font:12px/1.5 system-ui,sans-serif;box-shadow:0 1px 4px #0003';
const line = 'display:inline-block;width:22px;margin-right:7px;vertical-align:middle;border-top:';
const map = useTemplateRef('map'), names = ref('Click to list the country and the state or province');

async function ask(event) {
  const features = await map.value.querySource('admin', event.lngLat);
  names.value = features.map(f => f.properties.name).filter(Boolean).join(' · ') || 'Nothing here';
}
</script>

<template>
  <MapJr ref="map" :map-style="style" v-bind="boundaries" :initial-view="{center: [-98, 39], zoom: 3.2}" :attribution="{compact: true}" @click="ask">
    <div :style="legend">
      <b>From one PMTiles file</b>
      <div><span :style="line + '2px solid #5746af'"></span>Country borders</div>
      <div><span :style="line + '1px solid #7c66dc'"></span>States and provinces (from zoom 3)</div>
      <small>The base map below them is a usual tile source.</small>
    </div>
  </MapJr>
  <p>{{ names }}</p>
</template>
