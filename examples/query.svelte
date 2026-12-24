<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  let map;
  let clicks = 0;
  let answer = $state('Click the map to list what is there.');

  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-74.0065, 40.7085], zoom: 16.2},
    cursor: 'crosshair',
    onClick: async event => {
      const click = ++clicks;
      const features = await map.queryFeatures(event.point, {radius: 8});
      if (click !== clicks) return; // a newer click is waiting for its answer
      const list = features.map(f => `${f.sourceLayer} ${f.properties.name ?? ''}`.trim()).join(', ');
      answer = `${features.length} features within 8 pixels: ${list}`;
    },
  };
</script>

<div {@attach mapJr({description, ready: instance => (map = instance)})} style="height: 500px"></div>
<p>{answer}</p>
