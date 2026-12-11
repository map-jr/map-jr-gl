<script>
  // The labels follow the reader's default font size in the browser: 20 pixels draw them 1.25 times as large as the
  // style's 16. The page's own root font size does not count. A line of text below the map has the default font size
  // and names the factor.
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  let scale = $state(1);
  let readout;
  $effect(() => {
    // The line changes its size when the reader changes the setting. The observer also runs once at the start.
    const observer = new ResizeObserver(() => {
      scale = parseFloat(getComputedStyle(readout).fontSize) / 16;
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
<!-- `medium` is the reader's default font size, which the page's CSS for `html` does not change. A monospace font
       would make it smaller, so the line names a family. -->
<p bind:this={readout} style="font: medium sans-serif">Label scale: {scale}</p>
