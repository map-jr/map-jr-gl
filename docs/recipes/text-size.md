# Make the labels follow the text size of the browser

This example draws the labels of the map as many times larger as the reader's default font size in the browser is
larger than 16 pixels, so that they grow when the reader sets a larger default font size. The page's own root font
size does not change them.

<!-- example:text-size:start -->
**Map Jr**

```js [Map Jr]
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. The labels follow the reader's default font size in the
// browser: 20 pixels draw them 1.25 times as large as the style's 16. The
// page's own root font size does not count. A line of text below the map has
// the default font size and names the factor.
import {createMap} from '@map-jr/map-jr-gl';

const container = document.getElementById('map');
// `medium` is the reader's default font size, which the page's CSS for `html`
// does not change. A monospace font would make it smaller, so the line names a
// family.
const readout = document.createElement('p');
readout.style.font = 'medium sans-serif';
container.after(readout);
const textScale = () => parseFloat(getComputedStyle(readout).fontSize) / 16;

const description = {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [-73.9855, 40.758], zoom: 15},
  scaleFactor: textScale(),
};
const map = createMap(container, description);

// The line changes its size when the reader changes the setting. The observer
// also runs once at the start.
new ResizeObserver(() => {
  const scaleFactor = textScale();
  readout.textContent = `Label scale: ${scaleFactor}`;
  map.update({...description, scaleFactor});
}).observe(readout);
```

**MapLibre**

```js [MapLibre]
// The module script of a page that has <div id="map" style="height:
// 500px"></div>. The labels follow the reader's default font size in the
// browser: 20 pixels draw them 1.25 times as large as the style's 16. The
// page's own root font size does not count. A line of text below the map has
// the default font size and names the factor.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const container = document.getElementById('map');
// `medium` is the reader's default font size, which the page's CSS for `html`
// does not change. A monospace font would make it smaller, so the line names a
// family.
const readout = document.createElement('p');
readout.style.font = 'medium sans-serif';
container.after(readout);
const textScale = () => parseFloat(getComputedStyle(readout).fontSize) / 16;

// The option `scaleFactor` and `setScaleFactor` exist in this library and in
// Mapbox GL JS, not in MapLibre GL JS.
const map = new Map({
  container,
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [-73.9855, 40.758],
  zoom: 15,
  scaleFactor: textScale(),
});

// The line changes its size when the reader changes the setting. The observer
// also runs once at the start.
new ResizeObserver(() => {
  const scaleFactor = textScale();
  readout.textContent = `Label scale: ${scaleFactor}`;
  map.setScaleFactor(scaleFactor);
}).observe(readout);
```

**Vue**

```vue [Vue]
<script setup>
// The map fills its parent element, so give the parent a height. The labels
// follow the reader's default font size in the browser: 20 pixels draw them
// 1.25 times as large as the style's 16. The page's own root font size does not
// count. A line of text below the map has the default font size and names the
// factor.
import {ref, onMounted, onBeforeUnmount} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const scale = ref(1);
const readout = ref(null);
let observer;
onMounted(() => {
  // The line changes its size when the reader changes the setting. The observer
  // also runs once at the start.
  observer = new ResizeObserver(() => {
    scale.value = parseFloat(getComputedStyle(readout.value).fontSize) / 16;
  });
  observer.observe(readout.value);
});
onBeforeUnmount(() => observer.disconnect());
</script>

<template>
  <MapJr
    :map-style="style"
    :initial-view="{center: [-73.9855, 40.758], zoom: 15}"
    :scale-factor="scale"
  />
  <!--
    `medium` is the reader's default font size, which the page's CSS for `html`
    does not change. A monospace font would make it smaller, so the line names a
    family.
  -->
  <p ref="readout" style="font: medium sans-serif">Label scale: {{ scale }}</p>
</template>
```

**React**

```jsx [React]
// The map fills its parent element, so give the parent a height. The labels
// follow the reader's default font size in the browser: 20 pixels draw them
// 1.25 times as large as the style's 16. The page's own root font size does not
// count. A line of text below the map has the default font size and names the
// factor.
import {useEffect, useRef, useState} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

const style = 'https://styles.map-jr.org/1/elevation-zero.json';
const view = {center: [-73.9855, 40.758], zoom: 15};

export default function TextSizeMap() {
  const [scale, setScale] = useState(1);
  const readout = useRef(null);
  useEffect(() => {
    // The line changes its size when the reader changes the setting. The
    // observer also runs once at the start.
    const observer = new ResizeObserver(() => {
      setScale(parseFloat(getComputedStyle(readout.current).fontSize) / 16);
    });
    observer.observe(readout.current);
    return () => observer.disconnect();
  }, []);
  return (
    <>
      <MapJr mapStyle={style} initialView={view} scaleFactor={scale} />
      {/* `medium` is the reader's default font size, which the page's CSS
          for `html` does not change. A monospace font would make it smaller,
          so the line names a family. */}
      <p ref={readout} style={{font: 'medium sans-serif'}}>
        Label scale: {scale}
      </p>
    </>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  // The labels follow the reader's default font size in the browser: 20 pixels
  // draw them 1.25 times as large as the style's 16. The page's own root font
  // size does not count. A line of text below the map has the default font size
  // and names the factor.
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  let scale = $state(1);
  let readout;
  $effect(() => {
    // The line changes its size when the reader changes the setting. The
    // observer also runs once at the start.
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
<!--
  `medium` is the reader's default font size, which the page's CSS for `html`
  does not change. A monospace font would make it smaller, so the line names a
  family.
-->
<p bind:this={readout} style="font: medium sans-serif">Label scale: {scale}</p>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Labels that follow the text size of the browser</title>
<!--
  The labels follow the reader's
  default font size in the
  browser, which the line of text
  below the map has.
-->
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="-73.9855,40.758"
  zoom="15"
  style="height: 500px"
></map-jr>
<p id="readout" style="font: medium sans-serif"></p>
<script type="module">
  import '@map-jr/map-jr-gl/element';

  const map = document.getElementById('map');
  const readout = document.getElementById('readout');
  // `medium` is the reader's
  // default font size, which the
  // page's CSS for `html` does
  // not change. A monospace font
  // would make it smaller, so the
  // line names a family. 20
  // pixels draw the labels 1.25
  // times as large as the style's
  // 16. The line changes its size
  // when the reader changes the
  // setting. The observer also
  // runs once at the start, which
  // sets the first factor.
  new ResizeObserver(() => {
    const scaleFactor = parseFloat(getComputedStyle(readout).fontSize) / 16;
    readout.textContent = `Label scale: ${scaleFactor}`;
    map.scaleFactor = scaleFactor;
  }).observe(readout);
</script>
```
<!-- example:text-size:end -->

## How it works

- The labels of the map are drawn in the canvas, so the font size of the page does not reach them.
  [`scaleFactor`](../reference/description.md#scalefactor) multiplies their size, and a change places them again
  without a reload of the style.
- The font size `medium` is the reader's setting of the default font size in the browser. The page's CSS for `html`
  (for example `html {font-size: 62.5%}`) does not change it, so the factor stays 1 on such a page. The factor is that
  size over 16 pixels. The line names the family `sans-serif`, because `medium` in a monospace font is smaller (13
  pixels in Chromium and Firefox).
- A `ResizeObserver` of the line runs when its font size changes. In Chromium, `medium` changes as soon as the reader
  changes the setting, also while the page is open.
- Page zoom (Ctrl and +) needs no code: it makes each CSS pixel larger, and the map and its labels grow with the page.
- In `@map-jr/map-jr-gl`, `scaleFactor: 'auto'` does the same without this code.
- A page that wants the map to follow its own root font size, for example its own control of the text size, reads
  `getComputedStyle(document.documentElement).fontSize` instead and observes an element whose size is in `rem`.

## Variations

The fragment uses `description` and `map` of the Map Jr form above.

### A setting of the page

A page that has its own setting "Larger labels" passes its value instead of the font size.

```js
const larger = document.querySelector('#larger-labels');
larger.addEventListener('change', () =>
  map.update({...description, scaleFactor: larger.checked ? 1.5 : 1}),
);
```

## See also

- [`scaleFactor`](../reference/description.md#scalefactor) of the description
- [Accessibility](../guide/accessibility.md)
