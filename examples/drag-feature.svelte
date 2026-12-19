<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  const dot = lngLat => ({type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: lngLat}});
  const START = [-74.0065, 40.7085];
  let position = $state(START);
  let dragging = false;

  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: START, zoom: 14},
    attribution: {compact: true},
    data: {dot: dot(START)},
    layers: [{id: 'dot', type: 'circle', source: 'dot', paint: {'circle-radius': 10, 'circle-color': '#d6453d', 'circle-stroke-width': 3, 'circle-stroke-color': '#fff'}}],
    interactiveLayers: ['dot'],
  };

  const ready = map => {
    // A press on the dot takes the gesture: with preventDefault(), the map does not pan. The map waits for `features` before it starts a drag.
    for (const type of ['mousedown', 'touchstart']) map.listen(type, event => {
      if (!event.features.length) return;
      event.preventDefault();
      dragging = true;
    });
    for (const type of ['mousemove', 'touchmove']) map.listen(type, event => {
      if (!dragging) return;
      position = event.lngLat;
      map.patch({data: {dot: dot(START)}});
    });
    for (const type of ['mouseup', 'touchend', 'touchcancel']) map.listen(type, () => { dragging = false; });
  };
</script>

<div use:mapJr={{description, ready}} style="height: 500px"></div>
<p>Drag the dot. It is at {position[0].toFixed(5)}, {position[1].toFixed(5)}</p>
