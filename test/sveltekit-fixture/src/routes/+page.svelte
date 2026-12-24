<script>
  // The attachment `mapJr` runs only in the browser, so the server render has the empty element.
  // The style has one layer and no request, so that the page does not need a network. The point of `data`
  // needs a part of the worker, which the bundler must copy and the worker must find (#5089).
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  let loaded = $state(false), dots = $state(0);
  const description = {
    style: {version: 8, sources: {}, layers: [{id: 'bg', type: 'background', paint: {'background-color': '#2f7fd1'}}]},
    initialView: {center: [0, 0], zoom: 2},
    data: {dots: {type: 'Feature', properties: {}, geometry: {type: 'Point', coordinates: [0, 0]}}},
    layers: [{id: 'dots', type: 'circle', source: 'dots', paint: {'circle-radius': 20}}],
  };
  const ready = map => {
    map.state.subscribe(s => s.loaded, v => { if (v) loaded = true; });
    map.listen('idle', async () => { dots = (await map.queryFeatures({layers: ['dots']})).length; });
  };
</script>

<div id="frame" style="width: 400px; height: 300px" {@attach mapJr({description, ready})}></div>
<p id="state">{loaded ? 'loaded' : 'waiting'}</p>
<p id="dots">{dots}</p>
