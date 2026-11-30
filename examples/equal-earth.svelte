<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {navigation} from '@map-jr/map-jr-gl/controls';

  const projections = ['mercator', 'globe', 'equal-earth', 'equirectangular'];
  let projection = $state('equal-earth');

  // A new object when `projection` changes, so the action passes it to the
  // map. Equal Earth and equirectangular turn into Mercator between zoom 4
  // and 8, and the globe between zoom 11 and 12.
  const description = $derived({
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    projection: {type: projection},
    initialView: {center: [10, 30], zoom: 1},
    controls: [navigation()],
    attribution: {compact: true},
  });
</script>

<div use:mapJr={{description}} style="height: 500px"></div>
<select bind:value={projection} aria-label="Projection">
  {#each projections as name}
    <option>{name}</option>
  {/each}
</select>
