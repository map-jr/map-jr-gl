<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {navigation} from '@map-jr/map-jr-gl/controls';

  // The light shades the sides of the 3D buildings. Its position is
  // [distance, azimuth, polar angle], and a polar angle near 90 puts the sun
  // near the horizon.
  const times = {
    day: {
      sky: {'sky-color': '#5ea4f0', 'horizon-color': '#d8ecff', 'sky-horizon-blend': 0.6},
      light: {anchor: 'map', position: [1.15, 210, 30], color: '#ffffff', intensity: 0.5},
    },
    dusk: {
      sky: {'sky-color': '#2b2d5c', 'horizon-color': '#f59a5b', 'sky-horizon-blend': 0.8},
      light: {anchor: 'map', position: [1.15, 270, 80], color: '#ffb47a', intensity: 0.35},
    },
    // At night the sky-color is transparent, so the space-color and the stars
    // of star-intensity show through the sky above the horizon.
    night: {
      sky: {'sky-color': 'rgba(0, 0, 0, 0)', 'horizon-color': '#26335c', 'sky-horizon-blend': 0.5, 'space-color': '#070b1c', 'star-intensity': 0.8},
      light: {anchor: 'map', position: [1.15, 30, 50], color: '#9fb2e6', intensity: 0.15},
    },
  };
  let time = $state('day');

  // A new object when `time` changes, so the action passes it to the map.
  // `sky` and `light` take the place of the sky and the light of the style.
  const description = $derived({
    style: 'https://styles.map-jr.org/1/openfreemap-liberty.json',
    ...times[time],
    initialView: {center: [-74.013, 40.706], zoom: 15.5, pitch: 75, bearing: 30},
    maxPitch: 85,
    controls: [navigation()],
    attribution: {compact: true},
  });
</script>

<div use:mapJr={{description}} style="height: 500px"></div>
<select bind:value={time} aria-label="Time of day">
  {#each Object.keys(times) as name}
    <option>{name}</option>
  {/each}
</select>
