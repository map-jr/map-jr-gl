<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  const dot = lngLat => ({type: 'Feature', id: 1, properties: {}, geometry: {type: 'Point', coordinates: lngLat}});
  const START = [-74.0065, 40.7085];
  let position = $state(START);
  let dragging = $state(false);
  let map;

  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: START, zoom: 14},
    attribution: {compact: true},
    data: {dot: dot(START)},
    layers: [{id: 'dot', type: 'circle', source: 'dot', paint: {'circle-radius': 10, 'circle-color': '#d6453d', 'circle-stroke-width': 3, 'circle-stroke-color': '#fff'}}],
    interactiveLayers: [{layer: 'dot', draggable: true}],
    // The map reports the drag, and this code moves the dot.
    onFeatureDrag: event => {
      position = event.lngLat;
      dragging = event.phase !== 'end';
      map?.patch({data: {dot: dot(event.lngLat)}});
    },
  };
</script>

<div {@attach mapJr({description, ready: m => { map = m; }})} style="height: 500px"></div>
<p>{dragging ? 'Moving:' : 'Drag the dot. It is at'} {position[0].toFixed(5)}, {position[1].toFixed(5)}</p>
