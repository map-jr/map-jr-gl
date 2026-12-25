<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  const earthquakes = 'https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson';

  // The layer and the legend read the same list: each color starts at a magnitude.
  const steps = [
    {from: 0, color: '#f6c85f'},
    {from: 2, color: '#ee8a3c'},
    {from: 4, color: '#d6453d'},
    {from: 6, color: '#7a1733'},
  ];
  const layer = {
    id: 'earthquakes',
    type: 'circle',
    source: 'earthquakes',
    filter: ['>=', ['get', 'mag'], ['global-state', 'minimum']],
    paint: {
      'circle-color': ['step', ['get', 'mag'], steps[0].color, ...steps.slice(1).flatMap(step => [step.from, step.color])],
      'circle-radius': 5,
      'circle-stroke-color': '#fff',
      'circle-stroke-width': 1,
    },
  };

  let minimum = $state(0);
  const description = $derived({
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-103.6, 40.7], zoom: 3},
    attribution: {compact: true},
    data: {earthquakes},
    layers: [layer],
    globalState: {minimum},
  });
</script>

<div {@attach mapJr({description})} style="height: 500px"></div>
<label>Smallest magnitude <input type="range" min="0" max="7" step="0.5" bind:value={minimum} /></label>
<p>
  {#each steps as step}
    <span style:color={step.color}>&nbsp;●&nbsp;</span>from {step.from}
  {/each}
</p>
