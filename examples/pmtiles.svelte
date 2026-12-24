<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  let map;
  let names = $state('');
  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-98, 39], zoom: 3.2},
    attribution: {compact: true},
    sources: {admin: {type: 'vector', url: 'https://styles.map-jr.org/data/natural-earth-5.1.2.pmtiles'}},
    layers: [
      {id: 'states', type: 'line', source: 'admin', 'source-layer': 'states', minzoom: 3,
        paint: {'line-color': '#7c66dc', 'line-width': 0.6}},
      {id: 'countries', type: 'line', source: 'admin', 'source-layer': 'countries',
        paint: {'line-color': '#5746af', 'line-width': 2}},
    ],
    onClick: async event => {
      const features = await map.querySource('admin', event.lngLat);
      names = features.map(f => f.properties.name).join(', ');
    },
  };
</script>

<div {@attach mapJr({description, ready: instance => { map = instance; }})} style="height: 500px"></div>
<p>{names || 'Click the map to see the country and the state.'}</p>
