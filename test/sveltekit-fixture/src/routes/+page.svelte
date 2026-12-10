<script>
  // The action `mapJr` runs only in the browser, so the server render has the empty element.
  // The style has one layer and no request, so that the page does not need a network.
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  let loaded = $state(false);
  const description = {
    style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#2f7fd1'}}]},
    initialView: {center: [0, 0], zoom: 2},
  };
  const ready = map => map.state.subscribe(s => s.loaded, v => { if (v) loaded = true; });
</script>

<div id="frame" style="width: 400px; height: 300px" use:mapJr={{description, ready}}></div>
<p id="state">{loaded ? 'loaded' : 'waiting'}</p>
