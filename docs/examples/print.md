# Print a map

The map prints with the rest of the page, so a button only needs to call `window.print()`. To use the map in a document
or an email, save it as an image.

<!-- example:print:start -->
**Map Jr**

```js [Map Jr]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {createMap} from '@map-jr/map-jr-gl';

const map = createMap('map', {
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  initialView: {center: [7.45, 46.948], zoom: 13},
});

async function save() {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(await map.toBlob());
  link.download = 'map.png';
  link.click();
}

const buttons = [
  ['Print', () => window.print()],
  ['Save as an image', save],
].map(([text, onClick]) => {
  const button = document.createElement('button');
  button.textContent = text;
  button.addEventListener('click', onClick);
  return button;
});
map.container.after(...buttons);

// Hides the buttons on the printed page.
const sheet = document.createElement('style');
sheet.textContent = '@media print { button { display: none; } }';
document.head.append(sheet);
```

**MapLibre**

```js [MapLibre]
// Needs <div id="map" style="height: 500px"></div> on the page.
import {Map} from '@map-jr/map-jr-gl/maplibre-compat';

const map = new Map({
  container: 'map',
  style: 'https://styles.map-jr.org/1/elevation-zero.json',
  center: [7.45, 46.948],
  zoom: 13,
});

async function save() {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(await map.toBlob());
  link.download = 'map.png';
  link.click();
}

const buttons = [
  ['Print', () => window.print()],
  ['Save as an image', save],
].map(([text, onClick]) => {
  const button = document.createElement('button');
  button.textContent = text;
  button.addEventListener('click', onClick);
  return button;
});
map.getContainer().after(...buttons);

// Hides the buttons on the printed page.
const sheet = document.createElement('style');
sheet.textContent = '@media print { button { display: none; } }';
document.head.append(sheet);
```

**Vue**

```vue [Vue]
<script setup>
import {useTemplateRef} from 'vue';
import {MapJr} from '@map-jr/map-jr-gl/vue';

const map = useTemplateRef('map');
const print = () => window.print();

async function save() {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(await map.value.toBlob());
  link.download = 'map.png';
  link.click();
}
</script>

<template>
  <div style="height: 500px">
    <MapJr
      ref="map"
      map-style="https://styles.map-jr.org/1/elevation-zero.json"
      :initial-view="{center: [7.45, 46.948], zoom: 13}"
    />
  </div>
  <button @click="print">Print</button>
  <button @click="save">Save as an image</button>
</template>

<style scoped>
@media print {
  button {
    display: none;
  }
}
</style>
```

**React**

```jsx [React]
import {useRef} from 'react';
import {MapJr} from '@map-jr/map-jr-gl/react';

export default function PrintMap() {
  const map = useRef(null);

  async function save() {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(await map.current.toBlob());
    link.download = 'map.png';
    link.click();
  }

  return (
    <>
      <div style={{height: 500}}>
        <MapJr
          ref={map}
          mapStyle="https://styles.map-jr.org/1/elevation-zero.json"
          initialView={{center: [7.45, 46.948], zoom: 13}}
        />
      </div>
      <button onClick={() => window.print()}>Print</button>
      <button onClick={save}>Save as an image</button>
      <style>{'@media print { button { display: none; } }'}</style>
    </>
  );
}
```

**Svelte**

```svelte [Svelte]
<script>
  import {mapJr} from '@map-jr/map-jr-gl/svelte';

  let map = null;
  const description = {
    style: 'https://styles.map-jr.org/1/elevation-zero.json',
    initialView: {center: [7.45, 46.948], zoom: 13},
  };

  async function save() {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(await map.toBlob());
    link.download = 'map.png';
    link.click();
  }
</script>

<div
  {@attach mapJr({description, ready: instance => (map = instance)})}
  style="height: 500px"
></div>
<button onclick={() => window.print()}>Print</button>
<button onclick={save}>Save as an image</button>

<style>
  @media print {
    button {
      display: none;
    }
  }
</style>
```

**`<map-jr>`**

```html [<map-jr>]
<!doctype html>
<meta charset="utf-8" />
<title>Print a map</title>
<style>
  @media print {
    button {
      display: none;
    }
  }
</style>
<map-jr
  id="map"
  map-style="https://styles.map-jr.org/1/elevation-zero.json"
  center="7.45,46.948"
  zoom="13"
  style="height: 500px"
></map-jr>
<button id="print-button">Print</button>
<button id="save-button">Save as an image</button>
<script type="module">
  import '@map-jr/map-jr-gl/element';

  const map = document.getElementById('map');

  async function save() {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(await map.map.toBlob());
    link.download = 'map.png';
    link.click();
  }

  document
    .getElementById('print-button')
    .addEventListener('click', () => window.print());
  document.getElementById('save-button').addEventListener('click', save);
</script>
```
<!-- example:print:end -->

The printed page contains the map with its markers, controls and attribution. When the map is wider than the paper, the
page shows the middle of the map.

The image from `toBlob` contains only the map. Show the attribution next to the image, because most data providers
require it. See [`toBlob`](../reference/map.md#toblob) to get the attribution as text, to save a JPEG,
or to make an image of a letter page at 300 dpi.

## Save the map as an SVG file

An SVG file stays sharp at every size, so it suits a poster or a large print. `renderToSVG` draws the map again at
the size of the paper, with the same center and zoom. A letter page is 816 × 1056 CSS pixels:

```js uses=map
import {renderToSVG} from '@map-jr/map-jr-gl/server';

async function saveSvg() {
  const {style, data, layers} = map.getResolvedDescription();
  const {center, zoom} = map.state.get().view;
  const {svg} = await renderToSVG({
    style,
    data,
    layers,
    center,
    zoom,
    width: 816,
    height: 1056,
    inlineImages: true,
  });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([svg], {type: 'image/svg+xml'}));
  link.download = 'map.svg';
  link.click();
}
```

The result also has the `attribution` to show next to the map. See
[`renderToSVG`](../reference/server.md#rendertosvg).

## See also

- [Create an image file for an email or a link preview](../guide/server-rendering.md#create-an-image-file-for-an-email-or-a-link-preview),
  to create the image on a server
