<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  const dot = lngLat => ({type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: lngLat}});
  const START = [-74.0065, 40.7085];
  let position = $state(START);
  let map;

  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: START, zoom: 14},
    attribution: {compact: true},
    data: {dot: dot(START)},
    layers: [{id: 'dot', type: 'circle', source: 'dot', paint: {'circle-radius': 10, 'circle-color': '#d6453d', 'circle-stroke-width': 3, 'circle-stroke-color': '#fff'}}],
    // The user can drag the features of this layer. A press on the dot does not pan the map.
    interactiveLayers: [{layer: 'dot', draggable: true}],
    // The map does not move the dot: the application writes the new position into `data`.
    onFeatureDrag: event => {
      position = event.lngLat;
      map?.patch({data: {dot: dot(event.lngLat)}});
    },
  };
</script>

<div use:mapJr={{description, ready: m => { map = m; }}} style="height: 500px"></div>
<p>Drag the dot. It is at {position[0].toFixed(5)}, {position[1].toFixed(5)}</p>
