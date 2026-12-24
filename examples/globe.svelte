<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {defaultPin} from '@map-jr/map-jr-gl';
  import {globe, navigation} from '@map-jr/map-jr-gl/controls';

  const cities = [
    {name: 'New York', center: [-74.0, 40.7]},
    {name: 'Nairobi', center: [36.8, -1.3]},
    {name: 'Tokyo', center: [139.7, 35.7]},
  ];
  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [10, 30], zoom: 1.5},
    projection: {type: 'globe'},
    sky: {'space-color': '#010b19', 'star-intensity': 0.6},
    controls: [navigation(), globe()],
    attribution: {compact: true},
  };

  let map = null;
  function ready(instance) {
    map = instance;
    for (const city of cities) map.overlay(defaultPin(), {lngLat: city.center, anchor: 'bottom'});
  }
</script>

<div {@attach mapJr({description, ready})} style="height: 500px"></div>
{#each cities as city}
  <button onclick={() => map.moveTo({center: city.center, duration: 2000})}>{city.name}</button>
{/each}
