<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {navigation, terrain} from '@map-jr/map-jr-gl/controls';

  let map = null;
  let relief = $state.raw({source: 'terrarium', exaggeration: 1.5});
  let unit = $state('m');
  let meters = $state(null);
  const height = $derived(Math.round(unit === 'm' ? meters : meters * 3.28084));

  const controls = [
    navigation(),
    terrain({source: 'terrarium', exaggeration: 1.5, onTerrainChange: value => relief = value}),
  ];
  const description = $derived({
    style: 'https://styles.map-jr.org/1/elevation.json',
    initialView: {center: [7.6586, 45.9763], zoom: 12.4, pitch: 60, bearing: 25},
    terrain: relief,
    globalState: {'elevation-unit': unit},
    controls,
    attribution: {compact: true},
    onClick: async event => { meters = await map.queryElevation(event.lngLat); },
  });
</script>

<div use:mapJr={{description, ready: instance => map = instance}} style="height: 500px"></div>
<button onclick={() => unit = unit === 'm' ? 'ft' : 'm'}>{unit === 'm' ? 'Show feet' : 'Show meters'}</button>
<p>{meters === null ? 'Click the map to read a height.' : `Height: ${height} ${unit}`}</p>
