<script>
  // The labels follow the root font size of the page: 20 pixels draw them 1.25 times as large as the style's 16. A
  // line of text below the map has that font size and names the factor.
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  let scale = $state(1);
  let readout;
  $effect(() => {
    // The line changes its size when the root font size changes. The observer also runs once at the start.
    const observer = new ResizeObserver(() => {
      scale = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
    });
    observer.observe(readout);
    return () => observer.disconnect();
  });
  // A new description updates the map, so it passes the new factor.
  const description = $derived({
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [-73.9855, 40.758], zoom: 15},
    scaleFactor: scale,
  });
</script>

<div use:mapJr={{description}} style="height: 500px"></div>
<!-- `1rem` is the root font size, which follows the browser's default font size unless the page's CSS sets it. -->
<p bind:this={readout} style="font-size: 1rem">Label scale: {scale}</p>
