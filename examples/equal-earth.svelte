<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {navigation} from '@map-jr/map-jr-gl/controls';

  const projections = ['mercator', 'globe', 'equal-earth', 'equirectangular'];
  let projection = $state('equal-earth');

  const description = $derived({
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    projection: {type: projection},
    initialView: {center: [10, 0], zoom: 1},
    controls: [navigation()],
    attribution: {compact: true},
  });
</script>

<div {@attach mapJr({description})} style="height: 500px"></div>
<select bind:value={projection} aria-label="Projection">
  {#each projections as name}
    <option>{name}</option>
  {/each}
</select>
