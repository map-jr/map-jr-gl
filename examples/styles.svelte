<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';
  import {navigation, styles} from '@map-jr/map-jr-gl/controls';

  const elevation = 'https://styles.map-jr.org/1/elevation.json';
  const entries = [
    {label: 'Elevation', style: elevation, colorSchemes: true},
    {label: 'Elevation flat', style: elevation, terrain: null, globalState: {relief: false}, colorSchemes: true},
  ];

  let entry = $state.raw(entries[0]);
  let scheme = $state('auto');
  const controls = [styles({entries, onStyleChange: chosen => entry = chosen}), navigation()];
  const description = $derived({
    style: entry.style,
    terrain: entry.terrain,
    globalState: entry.globalState,
    colorScheme: scheme,
    onColorSchemeChange: value => scheme = value,
    initialView: {center: [7.6586, 45.9763], zoom: 11.8, pitch: 72, bearing: 30},
    controls,
    attribution: {compact: true},
  });
</script>

<div {@attach mapJr({description})} style="height: 500px"></div>
<p>{entry.label}, {scheme}</p>
