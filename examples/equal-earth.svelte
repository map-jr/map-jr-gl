<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {navigation} from '@map-jr/map-jr-gl/controls';

  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    // Equal Earth turns into Mercator between zoom 4 and 8.
    projection: {type: 'equal-earth'},
    initialView: {center: [10, 30], zoom: 1},
    controls: [navigation()],
    attribution: {compact: true},
  };
  let projection = $state('equal-earth');

  const ready = map => map.listen('projectiontransition', e => projection = e.newProjection);
</script>

<div use:mapJr={{description, ready}} style="height: 500px"></div>
<p>Projection: {projection}</p>
